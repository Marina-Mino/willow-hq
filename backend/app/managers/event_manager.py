"""Event Manager: persists OfficeEvents to SQLite and broadcasts over WebSockets."""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Any
from uuid import uuid4

from fastapi import WebSocket

from app.db import Database, row_to_event
from app.models import OfficeEvent, OfficeEventType, utc_now_iso

logger = logging.getLogger(__name__)


class EventManager:
    """Central pub-sub hub persisting every office event and fanning out to /ws/office clients."""

    def __init__(self, db: Database) -> None:
        self.db = db
        self._clients: set[WebSocket] = set()
        self._clients_lock = asyncio.Lock()

    @property
    def client_count(self) -> int:
        return len(self._clients)

    async def register_client(self, websocket: WebSocket) -> int:
        async with self._clients_lock:
            self._clients.add(websocket)
            return len(self._clients)

    async def unregister_client(self, websocket: WebSocket) -> int:
        async with self._clients_lock:
            self._clients.discard(websocket)
            return len(self._clients)

    async def emit(
        self,
        event_type: OfficeEventType,
        summary: str,
        *,
        agent_id: str | None = None,
        task_id: str | None = None,
        is_simulated: bool = False,
        payload: dict[str, Any] | None = None,
        timestamp: str | None = None,
    ) -> OfficeEvent:
        """Persist an OfficeEvent to SQLite and broadcast it to all live WebSocket subscribers."""
        event = OfficeEvent(
            id=f"evt-{uuid4().hex[:12]}",
            type=event_type,
            timestamp=timestamp or utc_now_iso(),
            agent_id=agent_id,
            task_id=task_id,
            summary=summary,
            is_simulated=is_simulated,
            payload=payload,
        )

        payload_json = json.dumps(payload) if payload is not None else None
        async with self.db.transaction() as conn:
            await conn.execute(
                """
                INSERT INTO events (
                    id, type, timestamp, agent_id, task_id, summary, is_simulated, payload_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
                """,
                (
                    event.id,
                    event.type,
                    event.timestamp,
                    event.agent_id,
                    event.task_id,
                    event.summary,
                    1 if event.is_simulated else 0,
                    payload_json,
                ),
            )

        await self.broadcast_event(event)
        return event

    async def broadcast_event(self, event: OfficeEvent) -> None:
        """Broadcast an OfficeEvent envelope to all connected WebSocket clients."""
        async with self._clients_lock:
            clients = list(self._clients)

        if not clients:
            return

        message = {
            "kind": "event",
            "event": event.model_dump(mode="json", by_alias=True),
        }

        async def _send(ws: WebSocket) -> WebSocket | None:
            try:
                await ws.send_json(message)
                return None
            except Exception as exc:
                logger.debug("Removing disconnected WebSocket client during broadcast: %s", exc)
                return ws

        results = await asyncio.gather(*(_send(ws) for ws in clients), return_exceptions=False)
        dead = [ws for ws in results if ws is not None]
        if dead:
            async with self._clients_lock:
                for ws in dead:
                    self._clients.discard(ws)

    async def list_recent(
        self,
        *,
        limit: int = 50,
        agent_id: str | None = None,
        task_id: str | None = None,
        event_type: str | None = None,
    ) -> list[OfficeEvent]:
        clauses: list[str] = []
        params: list[Any] = []
        if agent_id is not None:
            clauses.append("agent_id = ?")
            params.append(agent_id)
        if task_id is not None:
            clauses.append("task_id = ?")
            params.append(task_id)
        if event_type is not None:
            clauses.append("type = ?")
            params.append(event_type)

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        bounded_limit = max(1, min(limit, 500))
        params.append(bounded_limit)

        rows = await self.db.fetch_all(
            f"""
            SELECT * FROM events
            {where}
            ORDER BY timestamp DESC, rowid DESC
            LIMIT ?;
            """,
            tuple(params),
        )
        return [row_to_event(row) for row in rows]
