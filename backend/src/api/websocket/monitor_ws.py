"""WebSocket endpoint for real-time BT monitoring."""
import asyncio
import json
from fastapi import WebSocket, WebSocketDisconnect

from services.zmq_bridge import zmq_bridge
from protocol.groot2_protocol import (
    make_hook_json, make_unlock_json,
    HookMode, HookPosition, decode_transitions,
)
from config import settings


async def monitor_ws_endpoint(websocket: WebSocket):
    await websocket.accept()

    try:
        # Wait for connect command
        init_msg = await websocket.receive_json()
        if init_msg.get("action") != "connect":
            await websocket.send_json({"error": "Expected connect action"})
            await websocket.close()
            return

        host = init_msg.get("host", settings.zmq_host)
        server_port = init_msg.get("serverPort", settings.zmq_server_port)
        pub_port = init_msg.get("publisherPort", settings.zmq_publisher_port)

        try:
            await zmq_bridge.connect(host, server_port, pub_port)
        except Exception as e:
            await websocket.send_json({"type": "error", "message": str(e)})
            await websocket.close()
            return

        # Get initial tree
        try:
            tree_xml = await zmq_bridge.get_full_tree()
            await websocket.send_json({"type": "tree", "xml": tree_xml})
        except Exception as e:
            await websocket.send_json({"type": "error", "message": f"Failed to get tree: {e}"})

        await websocket.send_json({"type": "connected"})

        # Start polling loops
        status_task = asyncio.create_task(_poll_status(websocket))
        bb_task = asyncio.create_task(_poll_blackboard(websocket))
        bp_task = asyncio.create_task(_poll_breakpoints(websocket))

        try:
            # Handle incoming commands from browser
            while True:
                msg = await websocket.receive_json()
                await _handle_command(websocket, msg)
        except WebSocketDisconnect:
            pass
        finally:
            status_task.cancel()
            bb_task.cancel()
            bp_task.cancel()
            await zmq_bridge.disconnect()

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
        await zmq_bridge.disconnect()


async def _poll_status(websocket: WebSocket):
    """Poll node statuses at regular intervals."""
    while True:
        try:
            statuses = await zmq_bridge.get_status()
            status_dict = {str(uid): s[0] for uid, s in statuses.items()}
            await websocket.send_json({"type": "status", "statuses": status_dict})
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(settings.status_poll_ms / 1000.0)


async def _poll_blackboard(websocket: WebSocket):
    """Poll blackboard at regular intervals."""
    while True:
        try:
            bb = await zmq_bridge.get_blackboard()
            await websocket.send_json({"type": "blackboard", "data": bb})
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(settings.blackboard_poll_ms / 1000.0)


async def _poll_breakpoints(websocket: WebSocket):
    """Poll for breakpoint notifications from PUB socket."""
    while True:
        try:
            msg = await zmq_bridge.poll_breakpoint_notification()
            if msg:
                await websocket.send_json({
                    "type": "breakpoint_reached",
                    "data": msg.decode('utf-8', errors='replace'),
                })
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(0.05)


async def _handle_command(websocket: WebSocket, msg: dict):
    """Handle commands from the browser."""
    action = msg.get("action")

    if action == "hook_insert":
        hook_json = make_hook_json(
            uid=msg["uid"],
            mode=HookMode[msg.get("mode", "BREAKPOINT")],
            position=HookPosition[msg.get("position", "PRE")],
            enabled=msg.get("enabled", True),
            once=msg.get("once", False),
            desired_status=msg.get("desiredStatus", "SUCCESS"),
        )
        await zmq_bridge.insert_hook(hook_json)
        await websocket.send_json({"type": "hook_inserted", "uid": msg["uid"]})

    elif action == "hook_remove":
        hook_json = json.dumps({"uid": msg["uid"]})
        await zmq_bridge.remove_hook(hook_json)
        await websocket.send_json({"type": "hook_removed", "uid": msg["uid"]})

    elif action == "breakpoint_unlock":
        unlock_json = make_unlock_json(
            uid=msg["uid"],
            position=HookPosition[msg.get("position", "PRE")],
            desired_status=msg.get("desiredStatus", "SUCCESS"),
            remove_when_done=msg.get("removeWhenDone", False),
        )
        await zmq_bridge.unlock_breakpoint(unlock_json)
        await websocket.send_json({"type": "breakpoint_unlocked", "uid": msg["uid"]})

    elif action == "remove_all_hooks":
        await zmq_bridge.remove_all_hooks()
        await websocket.send_json({"type": "all_hooks_removed"})

    elif action == "hooks_dump":
        dump = await zmq_bridge.get_hooks_dump()
        await websocket.send_json({"type": "hooks_dump", "data": json.loads(dump)})

    elif action == "toggle_recording":
        ts = await zmq_bridge.toggle_recording(msg.get("enable", True))
        await websocket.send_json({"type": "recording_toggled", "timestamp": ts})

    elif action == "get_transitions":
        raw = await zmq_bridge.get_transitions()
        transitions = decode_transitions(raw)
        await websocket.send_json({
            "type": "transitions",
            "data": [{"timestamp": t[0], "uid": t[1], "status": t[2]} for t in transitions],
        })

    elif action == "disconnect":
        await zmq_bridge.disconnect()
        await websocket.send_json({"type": "disconnected"})
