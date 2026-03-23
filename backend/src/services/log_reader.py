"""Log file readers for .btlog (binary) and .db3 (SQLite) formats."""
import struct
import sqlite3
from pathlib import Path

STATUS_NAMES = {0: 'IDLE', 1: 'RUNNING', 2: 'SUCCESS', 3: 'FAILURE'}


def read_btlog(filepath: str) -> dict:
    """
    Read .btlog binary format:
    - 4 bytes: XML string size N (uint32)
    - N bytes: XML string
    - 8 bytes: first timestamp (microseconds, uint64)
    - Repeating 9 bytes: 6B timestamp(relative) + 2B uid + 1B status
    """
    with open(filepath, 'rb') as f:
        xml_size_bytes = f.read(4)
        if len(xml_size_bytes) < 4:
            raise ValueError("Invalid .btlog file: too short")

        xml_size = struct.unpack('<I', xml_size_bytes)[0]
        xml_str = f.read(xml_size).decode('utf-8')

        ts_bytes = f.read(8)
        if len(ts_bytes) < 8:
            return {'xml': xml_str, 'transitions': [], 'first_timestamp': 0}

        first_timestamp = struct.unpack('<Q', ts_bytes)[0]

        transitions = []
        while True:
            chunk = f.read(9)
            if len(chunk) < 9:
                break
            rel_ts = int.from_bytes(chunk[0:6], 'little')
            uid = struct.unpack('<H', chunk[6:8])[0]
            status = chunk[8]
            transitions.append({
                'timestamp': first_timestamp + rel_ts,
                'nodeUid': uid,
                'status': STATUS_NAMES.get(status, 'IDLE'),
            })

    return {
        'xml': xml_str,
        'transitions': transitions,
        'first_timestamp': first_timestamp,
    }


def read_db3(filepath: str) -> dict:
    """
    Read .db3 SQLite format with tables:
    - Definitions(session_id, date, xml_tree)
    - Nodes(session_id, fullpath, node_uid)
    - Transitions(timestamp, session_id, node_uid, duration, state, extra_data)
    """
    conn = sqlite3.connect(filepath)
    cursor = conn.cursor()

    # Get latest session definition
    cursor.execute("SELECT session_id, xml_tree FROM Definitions ORDER BY session_id DESC LIMIT 1")
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise ValueError("No session found in .db3 file")

    session_id, xml_str = row

    # Get node mappings
    cursor.execute("SELECT node_uid, fullpath FROM Nodes WHERE session_id = ?", (session_id,))
    node_map = {uid: path for uid, path in cursor.fetchall()}

    # Get transitions
    cursor.execute(
        "SELECT timestamp, node_uid, state, duration FROM Transitions WHERE session_id = ? ORDER BY timestamp",
        (session_id,),
    )
    transitions = []
    for ts, uid, state, duration in cursor.fetchall():
        transitions.append({
            'timestamp': ts,
            'nodeUid': uid,
            'status': STATUS_NAMES.get(state, 'IDLE'),
            'duration': duration,
        })

    conn.close()

    return {
        'xml': xml_str,
        'transitions': transitions,
        'nodeMap': node_map,
        'sessionId': session_id,
    }
