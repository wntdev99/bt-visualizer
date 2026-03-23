"""WebSocket endpoint for real-time BT monitoring.

Supports multiple transport backends (ZMQ, ROS2, Zenoh) via BTMonitorBackend ABC.
Each WebSocket session creates its own bridge instance.
"""
import asyncio
import json
from fastapi import WebSocket, WebSocketDisconnect

from services.bridge_factory import create_bridge, check_transport_availability
from services.bt_monitor_backend import BTMonitorBackend
from protocol.groot2_protocol import (
    make_hook_json, make_unlock_json,
    HookMode, HookPosition, decode_transitions,
)
from config import settings


async def monitor_ws_endpoint(websocket: WebSocket):
    await websocket.accept()
    bridge: BTMonitorBackend | None = None

    try:
        init_msg = await websocket.receive_json()
        if init_msg.get("action") != "connect":
            await websocket.send_json({"error": "Expected connect action"})
            await websocket.close()
            return

        transport = init_msg.get("transport", settings.transport)

        # Create transport-specific bridge
        try:
            bridge = create_bridge(transport)
        except (RuntimeError, ValueError) as e:
            await websocket.send_json({"type": "error", "message": str(e)})
            await websocket.close()
            return

        # Build connection kwargs based on transport
        connect_kwargs = _build_connect_kwargs(transport, init_msg)

        try:
            await bridge.connect(**connect_kwargs)
        except Exception as e:
            await websocket.send_json({"type": "error", "message": str(e)})
            await websocket.close()
            return

        # Get initial tree
        try:
            tree_xml = await bridge.get_full_tree()
            await websocket.send_json({"type": "tree", "xml": tree_xml})
        except Exception as e:
            await websocket.send_json({"type": "error", "message": f"Failed to get tree: {e}"})

        await websocket.send_json({
            "type": "connected",
            "transport": transport,
            "supportsHooks": bridge.supports_hooks,
            "supportsRecording": bridge.supports_recording,
        })

        # Start polling loops
        status_task = asyncio.create_task(_poll_status(websocket, bridge))
        bb_task = asyncio.create_task(_poll_blackboard(websocket, bridge))
        bp_task = asyncio.create_task(_poll_breakpoints(websocket, bridge))

        try:
            while True:
                msg = await websocket.receive_json()
                await _handle_command(websocket, bridge, msg)
        except WebSocketDisconnect:
            pass
        finally:
            status_task.cancel()
            bb_task.cancel()
            bp_task.cancel()
            await bridge.disconnect()

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
        if bridge:
            await bridge.disconnect()


def _build_connect_kwargs(transport: str, msg: dict) -> dict:
    """Extract transport-specific connection parameters from the init message."""
    if transport == "zmq":
        return {
            "host": msg.get("host", settings.zmq_host),
            "server_port": msg.get("serverPort", settings.zmq_server_port),
            "publisher_port": msg.get("publisherPort", settings.zmq_publisher_port),
        }
    elif transport == "ros2":
        return {
            "bt_log_topic": msg.get("btLogTopic", settings.ros2_bt_log_topic),
            "bt_status_topic": msg.get("btStatusTopic", settings.ros2_bt_status_topic),
            "bt_xml_path": msg.get("btXmlPath", settings.ros2_bt_xml_path),
        }
    elif transport == "zenoh":
        return {
            "locator": msg.get("locator", settings.zenoh_locator),
            "bt_log_key": msg.get("btLogKey", settings.zenoh_bt_log_key),
            "bt_status_key": msg.get("btStatusKey", settings.zenoh_bt_status_key),
        }
    return {}


async def _poll_status(websocket: WebSocket, bridge: BTMonitorBackend):
    while True:
        try:
            statuses = await bridge.get_status()
            status_dict = {str(uid): s[0] for uid, s in statuses.items()}
            await websocket.send_json({"type": "status", "statuses": status_dict})
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(settings.status_poll_ms / 1000.0)


async def _poll_blackboard(websocket: WebSocket, bridge: BTMonitorBackend):
    while True:
        try:
            bb = await bridge.get_blackboard()
            await websocket.send_json({"type": "blackboard", "data": bb})
        except asyncio.CancelledError:
            raise
        except Exception:
            pass
        await asyncio.sleep(settings.blackboard_poll_ms / 1000.0)


async def _poll_breakpoints(websocket: WebSocket, bridge: BTMonitorBackend):
    while True:
        try:
            msg = await bridge.poll_breakpoint_notification()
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


async def _handle_command(websocket: WebSocket, bridge: BTMonitorBackend, msg: dict):
    action = msg.get("action")

    if action == "hook_insert":
        if not bridge.supports_hooks:
            await websocket.send_json({"type": "error", "message": "Hooks not supported in this transport mode"})
            return
        hook_json = make_hook_json(
            uid=msg["uid"],
            mode=HookMode[msg.get("mode", "BREAKPOINT")],
            position=HookPosition[msg.get("position", "PRE")],
            enabled=msg.get("enabled", True),
            once=msg.get("once", False),
            desired_status=msg.get("desiredStatus", "SUCCESS"),
        )
        await bridge.insert_hook(hook_json)
        await websocket.send_json({"type": "hook_inserted", "uid": msg["uid"]})

    elif action == "hook_remove":
        hook_json = json.dumps({"uid": msg["uid"]})
        await bridge.remove_hook(hook_json)
        await websocket.send_json({"type": "hook_removed", "uid": msg["uid"]})

    elif action == "breakpoint_unlock":
        unlock_json = make_unlock_json(
            uid=msg["uid"],
            position=HookPosition[msg.get("position", "PRE")],
            desired_status=msg.get("desiredStatus", "SUCCESS"),
            remove_when_done=msg.get("removeWhenDone", False),
        )
        await bridge.unlock_breakpoint(unlock_json)
        await websocket.send_json({"type": "breakpoint_unlocked", "uid": msg["uid"]})

    elif action == "remove_all_hooks":
        await bridge.remove_all_hooks()
        await websocket.send_json({"type": "all_hooks_removed"})

    elif action == "hooks_dump":
        dump = await bridge.get_hooks_dump()
        await websocket.send_json({"type": "hooks_dump", "data": json.loads(dump)})

    elif action == "toggle_recording":
        if not bridge.supports_recording:
            await websocket.send_json({"type": "error", "message": "Recording not supported in this transport mode"})
            return
        ts = await bridge.toggle_recording(msg.get("enable", True))
        await websocket.send_json({"type": "recording_toggled", "timestamp": ts})

    elif action == "get_transitions":
        raw = await bridge.get_transitions()
        transitions = decode_transitions(raw)
        await websocket.send_json({
            "type": "transitions",
            "data": [{"timestamp": t[0], "uid": t[1], "status": t[2]} for t in transitions],
        })

    elif action == "get_transport_info":
        avail = check_transport_availability()
        await websocket.send_json({"type": "transport_info", "available": avail})

    elif action == "disconnect":
        await bridge.disconnect()
        await websocket.send_json({"type": "disconnected"})
