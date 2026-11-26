"""Health Monitor: detects stale agent heartbeats and transitions them offline truthfully."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
import logging

from app.db import Database, row_to_agent
from app.managers.event_manager import EventManager
from app.models import Agent, parse_iso_utc, utc_now_iso

logger = logging.getLogger(__name__)


class HealthMonitor:
    """Async background loop marking non-simulated agents offline when heartbeats go stale."""

    def __init__(
        self,
        db: Database,
        events: EventManager,
        *,
        heartbeat_timeout_sec: float = 45.0,
        check_interval_sec: float = 10.0,
    ) -> None:
        self.db = db
        self.events = events
        self.heartbeat_timeout_sec = heartbeat_timeout_sec
        self.check_interval_sec = check_interval_sec
        self._task: asyncio.Task[None] | None = None
        self._stop_event = asyncio.Event()

    async def start(self) -> None:
        if self._task is not None and not self._task.done():
            return
        self._stop_event.clear()
        self._task = asyncio.create_task(self._run_loop(), name="willow-health-monitor")

    async def stop(self) -> None:
        self._stop_event.set()
        if self._task is not None:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

    async def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            try:
                await self.check_stale_agents()
            except asyncio.CancelledError:
                raise
            except Exception:
                logger.exception("HealthMonitor sweep failed unexpectedly")

            try:
                await asyncio.wait_for(
                    self._stop_event.wait(), timeout=self.check_interval_sec
                )
            except asyncio.TimeoutError:
                continue

    async def check_stale_agents(self, now: datetime | None = None) -> list[Agent]:
        """Inspect connected real agents and mark any with expired heartbeats offline."""
        reference_now = now or datetime.now(timezone.utc)
        cutoff = reference_now - timedelta(seconds=self.heartbeat_timeout_sec)
        now_iso = utc_now_iso()

        disconnected_agents: list[Agent] = []

        async with self.db.transaction() as conn:
            async with conn.execute(
                """
                SELECT * FROM agents
                WHERE is_simulated = 0
                  AND connection_state = 'connected';
                """
            ) as cur:
                rows = await cur.fetchall()

            stale_ids: list[str] = []
            for row in rows:
                hb = row["last_heartbeat_at"]
                if not hb:
                    stale_ids.append(row["id"])
                    continue
                try:
                    hb_dt = parse_iso_utc(hb)
                except ValueError:
                    stale_ids.append(row["id"])
                    continue
                if hb_dt <= cutoff:
                    stale_ids.append(row["id"])

            for agent_id in stale_ids:
                await conn.execute(
                    """
                    UPDATE agents
                    SET status = 'offline',
                        connection_state = 'disconnected',
                        observable_activity = 'Connection timed out',
                        updated_at = ?
                    WHERE id = ?;
                    """,
                    (now_iso, agent_id),
                )
                async with conn.execute(
                    "SELECT * FROM agents WHERE id = ?;", (agent_id,)
                ) as cur:
                    updated_row = await cur.fetchone()
                if updated_row is not None:
                    disconnected_agents.append(row_to_agent(updated_row))

        for agent in disconnected_agents:
            await self.events.emit(
                "agent.disconnected",
                f"{agent.display_name} marked offline (no heartbeat for >{int(self.heartbeat_timeout_sec)}s).",
                agent_id=agent.id,
                task_id=agent.current_task_id,
                is_simulated=False,
                payload={
                    "agent": agent.model_dump(mode="json", by_alias=True),
                    "reason": "heartbeat_timeout",
                    "timeoutSec": self.heartbeat_timeout_sec,
                },
            )

        return disconnected_agents
