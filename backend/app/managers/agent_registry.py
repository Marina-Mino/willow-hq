"""Agent Registry: manages registered AI employees, Floor 2 desks, status & heartbeats."""

from __future__ import annotations

import json
import re
from typing import Any
from uuid import uuid4

from app.blueprint import PROTECTED_WORKSTATION_IDS
from app.db import Database, row_to_agent
from app.errors import ConflictError, NotFoundError
from app.managers.event_manager import EventManager
from app.models import (
    Agent,
    AgentDisconnectRequest,
    AgentHeartbeatRequest,
    AgentRegisterRequest,
    AgentStatusUpdateRequest,
    AgentWorkstationAssignRequest,
    ConnectionState,
    utc_now_iso,
)


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return cleaned[:24] or "worker"


def _normalize_capabilities(items: list[str]) -> list[str]:
    seen: set[str] = set()
    normalized: list[str] = []
    for item in items:
        stripped = item.strip()
        if not stripped:
            continue
        key = stripped.lower()
        if key not in seen:
            seen.add(key)
            normalized.append(stripped)
    return normalized


class AgentRegistry:
    """Authoritative registry of real & simulated Willow HQ agents and desk assignments."""

    def __init__(self, db: Database, events: EventManager) -> None:
        self.db = db
        self.events = events

    async def get_agent(self, agent_id: str) -> Agent:
        row = await self.db.fetch_one("SELECT * FROM agents WHERE id = ?;", (agent_id,))
        if row is None:
            raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
        return row_to_agent(row)

    async def list_agents(
        self,
        *,
        department_id: str | None = None,
        status: str | None = None,
        runtime_type: str | None = None,
        connection_state: str | None = None,
        include_simulated: bool = True,
    ) -> list[Agent]:
        clauses: list[str] = []
        params: list[Any] = []

        if department_id is not None:
            clauses.append("department_id = ?")
            params.append(department_id)
        if status is not None:
            clauses.append("status = ?")
            params.append(status)
        if runtime_type is not None:
            clauses.append("runtime_type = ?")
            params.append(runtime_type)
        if connection_state is not None:
            clauses.append("connection_state = ?")
            params.append(connection_state)
        if not include_simulated:
            clauses.append("is_simulated = 0")

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = await self.db.fetch_all(
            f"""
            SELECT * FROM agents
            {where}
            ORDER BY is_simulated ASC, created_at ASC, id ASC;
            """,
            tuple(params),
        )
        return [row_to_agent(row) for row in rows]

    async def register_agent(self, req: AgentRegisterRequest) -> tuple[Agent, bool]:
        """Register a new agent or idempotently re-register an existing agent by ID.

        Automatically assigns an available Floor 2 starter desk in the agent's
        department when `auto_assign_workstation` is True and no explicit desk
        was requested.
        """
        now = utc_now_iso()
        agent_id = req.id or f"agent-{_slugify(req.display_name)}-{uuid4().hex[:6]}"
        capabilities = _normalize_capabilities(req.capabilities)
        connection_state: ConnectionState = (
            "simulated"
            if req.is_simulated
            else ("disconnected" if req.status == "offline" else "connected")
        )
        activity = req.observable_activity or (
            "Offline" if req.status == "offline" else req.status.replace("_", " ").title()
        )

        created = False
        reconnected = False

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                existing_row = await cur.fetchone()

            existing = row_to_agent(existing_row) if existing_row else None
            created = existing is None
            reconnected = (
                existing is not None
                and not req.is_simulated
                and (existing.connection_state == "disconnected" or existing.status == "offline")
                and connection_state == "connected"
            )

            # Determine target workstation atomically inside the transaction
            target_ws_id: str | None = None
            if req.workstation_id is not None:
                target_ws_id = await self._validate_workstation_for_agent(
                    conn, req.workstation_id, agent_id
                )
            elif (
                existing is not None
                and existing.workstation_id is not None
                and existing.department_id == req.department_id
            ):
                # Preserve existing desk on idempotent re-registration in same department
                target_ws_id = existing.workstation_id
            elif req.auto_assign_workstation:
                target_ws_id = await self._find_open_workstation(conn, req.department_id)

            # Release old workstation if changing or clearing assignment
            if existing is not None and existing.workstation_id and existing.workstation_id != target_ws_id:
                await conn.execute(
                    """
                    UPDATE workstation_assignments
                    SET assigned_agent_id = NULL, assigned_at = NULL
                    WHERE workstation_id = ? AND assigned_agent_id = ?;
                    """,
                    (existing.workstation_id, agent_id),
                )

            current_task_id = existing.current_task_id if existing is not None else None

            if existing is None:
                await conn.execute(
                    """
                    INSERT INTO agents (
                        id, display_name, role, description, department_id, workstation_id,
                        runtime_type, model_provider, model_id, capabilities_json,
                        status, observable_activity, current_task_id, last_heartbeat_at,
                        connection_state, is_simulated, metadata_json, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        agent_id,
                        req.display_name,
                        req.role,
                        req.description,
                        req.department_id,
                        target_ws_id,
                        req.runtime_type,
                        req.model_provider,
                        req.model_id,
                        json.dumps(capabilities),
                        req.status,
                        activity,
                        current_task_id,
                        now,
                        connection_state,
                        1 if req.is_simulated else 0,
                        json.dumps(req.metadata),
                        now,
                        now,
                    ),
                )
            else:
                merged_metadata = {**existing.metadata, **req.metadata}
                await conn.execute(
                    """
                    UPDATE agents
                    SET display_name = ?,
                        role = ?,
                        description = ?,
                        department_id = ?,
                        workstation_id = ?,
                        runtime_type = ?,
                        model_provider = ?,
                        model_id = ?,
                        capabilities_json = ?,
                        status = ?,
                        observable_activity = ?,
                        last_heartbeat_at = ?,
                        connection_state = ?,
                        is_simulated = ?,
                        metadata_json = ?,
                        updated_at = ?
                    WHERE id = ?;
                    """,
                    (
                        req.display_name,
                        req.role,
                        req.description,
                        req.department_id,
                        target_ws_id,
                        req.runtime_type,
                        req.model_provider,
                        req.model_id,
                        json.dumps(capabilities),
                        req.status,
                        activity,
                        now,
                        connection_state,
                        1 if req.is_simulated else 0,
                        json.dumps(merged_metadata),
                        now,
                        agent_id,
                    ),
                )

            if target_ws_id is not None:
                await conn.execute(
                    """
                    UPDATE workstation_assignments
                    SET assigned_agent_id = ?, assigned_at = ?
                    WHERE workstation_id = ?;
                    """,
                    (agent_id, now, target_ws_id),
                )

            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                saved_row = await cur.fetchone()
            assert saved_row is not None
            agent = row_to_agent(saved_row)

        agent_payload = agent.model_dump(mode="json", by_alias=True)
        ws_note = f" at {agent.workstation_id}" if agent.workstation_id else " (no desk assigned)"
        if reconnected:
            await self.events.emit(
                "agent.reconnected",
                f"{agent.display_name} reconnected in {agent.department_id}{ws_note}.",
                agent_id=agent.id,
                is_simulated=agent.is_simulated,
                payload={"agent": agent_payload},
            )
        else:
            verb = "registered" if created else "updated registration"
            await self.events.emit(
                "agent.registered",
                f"{agent.display_name} ({agent.runtime_type}) {verb} in {agent.department_id}{ws_note}.",
                agent_id=agent.id,
                is_simulated=agent.is_simulated,
                payload={"agent": agent_payload, "created": created},
            )

        return agent, created

    async def update_status(self, agent_id: str, req: AgentStatusUpdateRequest) -> Agent:
        now = utc_now_iso()

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
            prev = row_to_agent(row)

            was_disconnected = (
                not prev.is_simulated and prev.connection_state == "disconnected"
            )
            if prev.is_simulated:
                new_connection: ConnectionState = "simulated"
            elif req.status == "offline":
                new_connection = "disconnected"
            else:
                new_connection = "connected"

            reconnected = was_disconnected and new_connection == "connected"
            new_activity = (
                req.observable_activity
                if req.observable_activity is not None
                else prev.observable_activity
            )
            new_task_id = (
                req.current_task_id
                if req.update_current_task or req.current_task_id is not None
                else prev.current_task_id
            )
            new_metadata = (
                {**prev.metadata, **req.metadata} if req.metadata is not None else prev.metadata
            )

            await conn.execute(
                """
                UPDATE agents
                SET status = ?,
                    observable_activity = ?,
                    current_task_id = ?,
                    connection_state = ?,
                    last_heartbeat_at = ?,
                    metadata_json = ?,
                    updated_at = ?
                WHERE id = ?;
                """,
                (
                    req.status,
                    new_activity,
                    new_task_id,
                    new_connection,
                    now,
                    json.dumps(new_metadata),
                    now,
                    agent_id,
                ),
            )
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_agent(updated_row)

        agent_payload = updated.model_dump(mode="json", by_alias=True)
        if reconnected:
            await self.events.emit(
                "agent.reconnected",
                f"{updated.display_name} reconnected ({updated.status}).",
                agent_id=updated.id,
                task_id=updated.current_task_id,
                is_simulated=updated.is_simulated,
                payload={"agent": agent_payload},
            )

        activity_suffix = (
            f" — {updated.observable_activity}" if updated.observable_activity else ""
        )
        await self.events.emit(
            "agent.status_changed",
            f"{updated.display_name} status changed: {prev.status} -> {updated.status}{activity_suffix}.",
            agent_id=updated.id,
            task_id=updated.current_task_id,
            is_simulated=updated.is_simulated,
            payload={
                "agent": agent_payload,
                "previousStatus": prev.status,
                "status": updated.status,
            },
        )
        return updated

    async def record_heartbeat(
        self, agent_id: str, req: AgentHeartbeatRequest | None = None
    ) -> Agent:
        now = utc_now_iso()
        req = req or AgentHeartbeatRequest()

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
            prev = row_to_agent(row)

            was_disconnected = (
                not prev.is_simulated and prev.connection_state == "disconnected"
            )

            next_status = req.status if req.status is not None else prev.status
            if was_disconnected and req.status is None and prev.status == "offline":
                next_status = "working" if prev.current_task_id else "idle"

            if prev.is_simulated:
                next_connection: ConnectionState = "simulated"
            elif next_status == "offline":
                next_connection = "disconnected"
            else:
                next_connection = "connected"

            reconnected = was_disconnected and next_connection == "connected"

            if req.observable_activity is not None:
                next_activity = req.observable_activity
            elif reconnected and prev.observable_activity == "Connection timed out":
                next_activity = "Working" if next_status == "working" else "Idle"
            else:
                next_activity = prev.observable_activity

            next_task_id = (
                req.current_task_id
                if req.update_current_task or req.current_task_id is not None
                else prev.current_task_id
            )
            next_metadata = (
                {**prev.metadata, **req.metadata} if req.metadata is not None else prev.metadata
            )

            await conn.execute(
                """
                UPDATE agents
                SET status = ?,
                    observable_activity = ?,
                    current_task_id = ?,
                    connection_state = ?,
                    last_heartbeat_at = ?,
                    metadata_json = ?,
                    updated_at = ?
                WHERE id = ?;
                """,
                (
                    next_status,
                    next_activity,
                    next_task_id,
                    next_connection,
                    now,
                    json.dumps(next_metadata),
                    now,
                    agent_id,
                ),
            )
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_agent(updated_row)

        agent_payload = updated.model_dump(mode="json", by_alias=True)
        if reconnected:
            await self.events.emit(
                "agent.reconnected",
                f"{updated.display_name} reconnected via heartbeat ({updated.status}).",
                agent_id=updated.id,
                task_id=updated.current_task_id,
                is_simulated=updated.is_simulated,
                payload={"agent": agent_payload},
            )

        if prev.status != updated.status:
            await self.events.emit(
                "agent.status_changed",
                f"{updated.display_name} status changed: {prev.status} -> {updated.status}.",
                agent_id=updated.id,
                task_id=updated.current_task_id,
                is_simulated=updated.is_simulated,
                payload={
                    "agent": agent_payload,
                    "previousStatus": prev.status,
                    "status": updated.status,
                },
            )

        await self.events.emit(
            "agent.heartbeat",
            f"{updated.display_name} heartbeat received ({updated.status}).",
            agent_id=updated.id,
            task_id=updated.current_task_id,
            is_simulated=updated.is_simulated,
            payload={"agent": agent_payload},
            timestamp=now,
        )
        return updated

    async def assign_workstation(
        self, agent_id: str, req: AgentWorkstationAssignRequest
    ) -> Agent:
        now = utc_now_iso()

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
            prev = row_to_agent(row)

            target_ws_id: str | None = None
            target_dept = req.department_id or prev.department_id

            if req.workstation_id is not None:
                target_ws_id = await self._validate_workstation_for_agent(
                    conn, req.workstation_id, agent_id
                )
                async with conn.execute(
                    "SELECT department_id FROM workstation_assignments WHERE workstation_id = ?;",
                    (target_ws_id,),
                ) as cur:
                    ws_row = await cur.fetchone()
                if ws_row is not None and req.department_id is None:
                    target_dept = ws_row["department_id"]

            if prev.workstation_id and prev.workstation_id != target_ws_id:
                await conn.execute(
                    """
                    UPDATE workstation_assignments
                    SET assigned_agent_id = NULL, assigned_at = NULL
                    WHERE workstation_id = ? AND assigned_agent_id = ?;
                    """,
                    (prev.workstation_id, agent_id),
                )

            await conn.execute(
                """
                UPDATE agents
                SET workstation_id = ?, department_id = ?, updated_at = ?
                WHERE id = ?;
                """,
                (target_ws_id, target_dept, now, agent_id),
            )

            if target_ws_id is not None:
                await conn.execute(
                    """
                    UPDATE workstation_assignments
                    SET assigned_agent_id = ?, assigned_at = ?
                    WHERE workstation_id = ?;
                    """,
                    (agent_id, now, target_ws_id),
                )

            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_agent(updated_row)

        ws_label = updated.workstation_id or "unassigned"
        await self.events.emit(
            "agent.status_changed",
            f"{updated.display_name} desk updated -> {ws_label} ({updated.department_id}).",
            agent_id=updated.id,
            task_id=updated.current_task_id,
            is_simulated=updated.is_simulated,
            payload={
                "agent": updated.model_dump(mode="json", by_alias=True),
                "previousWorkstationId": prev.workstation_id,
                "workstationId": updated.workstation_id,
            },
        )
        return updated

    async def disconnect_agent(
        self, agent_id: str, req: AgentDisconnectRequest | None = None
    ) -> Agent:
        """Gracefully mark an agent offline/disconnected (e.g., on worker shutdown)."""
        now = utc_now_iso()
        reason = (req.reason if req and req.reason else "Graceful disconnect").strip()

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
            prev = row_to_agent(row)

            next_connection: ConnectionState = (
                "simulated" if prev.is_simulated else "disconnected"
            )
            await conn.execute(
                """
                UPDATE agents
                SET status = 'offline',
                    observable_activity = ?,
                    connection_state = ?,
                    updated_at = ?
                WHERE id = ?;
                """,
                (reason, next_connection, now, agent_id),
            )
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_agent(updated_row)

        await self.events.emit(
            "agent.disconnected",
            f"{updated.display_name} disconnected ({reason}).",
            agent_id=updated.id,
            task_id=updated.current_task_id,
            is_simulated=updated.is_simulated,
            payload={
                "agent": updated.model_dump(mode="json", by_alias=True),
                "reason": reason,
            },
        )
        return updated

    async def unregister_agent(self, agent_id: str) -> Agent:
        """Remove an agent from the registry and free its assigned workstation."""
        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
            agent = row_to_agent(row)

            await conn.execute(
                """
                UPDATE workstation_assignments
                SET assigned_agent_id = NULL, assigned_at = NULL
                WHERE assigned_agent_id = ?;
                """,
                (agent_id,),
            )
            await conn.execute("DELETE FROM agents WHERE id = ?;", (agent_id,))

        await self.events.emit(
            "agent.disconnected",
            f"{agent.display_name} unregistered and workstation released.",
            agent_id=agent.id,
            is_simulated=agent.is_simulated,
            payload={
                "agent": agent.model_dump(mode="json", by_alias=True),
                "unregistered": True,
            },
        )
        return agent

    async def _validate_workstation_for_agent(
        self, conn: Any, workstation_id: str, agent_id: str
    ) -> str:
        if workstation_id in PROTECTED_WORKSTATION_IDS:
            raise ConflictError(
                f"Workstation '{workstation_id}' is reserved for the Willow HQ CEO.",
                code="workstation_protected",
            )

        async with conn.execute(
            "SELECT workstation_id, assigned_agent_id FROM workstation_assignments WHERE workstation_id = ?;",
            (workstation_id,),
        ) as cur:
            ws_row = await cur.fetchone()

        if ws_row is None:
            raise NotFoundError(
                f"Workstation '{workstation_id}' does not exist in the Willow HQ blueprint.",
                code="workstation_not_found",
            )

        occupant = ws_row["assigned_agent_id"]
        if occupant is not None and occupant != agent_id:
            raise ConflictError(
                f"Workstation '{workstation_id}' is already occupied by agent '{occupant}'.",
                code="workstation_occupied",
            )
        return workstation_id

    async def _find_open_workstation(self, conn: Any, department_id: str) -> str | None:
        async with conn.execute(
            """
            SELECT workstation_id
            FROM workstation_assignments
            WHERE department_id = ?
              AND auto_assignable = 1
              AND assigned_agent_id IS NULL
            ORDER BY rowid ASC
            LIMIT 1;
            """,
            (department_id,),
        ) as cur:
            row = await cur.fetchone()
        return str(row["workstation_id"]) if row else None
