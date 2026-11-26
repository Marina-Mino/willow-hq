"""Real-time WebSocket stream at /ws/office with keepalive heartbeat."""

from __future__ import annotations

import asyncio
import json
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.models import utc_now_iso

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/office")
async def office_websocket(websocket: WebSocket) -> None:
    """Stream persisted OfficeEvent messages in real time to 3D frontend & ops monitors."""
    event_manager = websocket.app.state.event_manager
    settings = websocket.app.state.settings

    await websocket.accept()
    active_clients = await event_manager.register_client(websocket)
    try:
        await websocket.send_json(
            {
                "kind": "hello",
                "serverTime": utc_now_iso(),
                "activeClients": active_clients,
                "heartbeatTimeoutSec": settings.heartbeat_timeout_sec,
            }
        )

        while True:
            try:
                raw_text = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=settings.ws_keepalive_sec,
                )
            except asyncio.TimeoutError:
                await websocket.send_json(
                    {
                        "kind": "ping",
                        "serverTime": utc_now_iso(),
                    }
                )
                continue

            cleaned = raw_text.strip()
            if cleaned.lower() == "ping":
                await websocket.send_json({"kind": "pong", "serverTime": utc_now_iso()})
                continue

            try:
                msg = json.loads(cleaned)
            except json.JSONDecodeError:
                continue

            if isinstance(msg, dict) and msg.get("kind") == "ping":
                await websocket.send_json({"kind": "pong", "serverTime": utc_now_iso()})
    except WebSocketDisconnect:
        logger.debug("WebSocket client disconnected from /ws/office")
    except Exception as exc:
        logger.debug("WebSocket /ws/office closed due to error: %s", exc)
    finally:
        await event_manager.unregister_client(websocket)
