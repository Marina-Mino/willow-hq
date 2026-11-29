"""Task Manager: independent task lifecycle, priority queueing, atomic claiming, and output tracking."""

from __future__ import annotations

import json
from typing import Any
from uuid import uuid4

from app.db import Database, row_to_agent, row_to_task
from app.errors import ConflictError, NotFoundError
from app.managers.event_manager import EventManager
from app.models import (
    Agent,
    Task,
    TaskApprovalRequest,
    TaskClaimNextRequest,
    TaskClaimRequest,
    TaskCreateRequest,
    TaskUpdateRequest,
    utc_now_iso,
)

TERMINAL_TASK_STATUSES: frozenset[str] = frozenset({"completed", "failed", "cancelled"})


class TaskManager:
    """Manages independent task records and keeps assigned agent states cleanly synchronized."""

    def __init__(self, db: Database, events: EventManager) -> None:
        self.db = db
        self.events = events

    async def get_task(self, task_id: str) -> Task:
        row = await self.db.fetch_one("SELECT * FROM tasks WHERE id = ?;", (task_id,))
        if row is None:
            raise NotFoundError(f"Task '{task_id}' not found.", code="task_not_found")
        return row_to_task(row)

    async def list_tasks(
        self,
        *,
        status: str | None = None,
        assigned_agent_id: str | None = None,
        department_id: str | None = None,
        limit: int = 100,
    ) -> list[Task]:
        clauses: list[str] = []
        params: list[Any] = []

        if status is not None:
            clauses.append("status = ?")
            params.append(status)
        if assigned_agent_id is not None:
            clauses.append("assigned_agent_id = ?")
            params.append(assigned_agent_id)
        if department_id is not None:
            clauses.append("department_id = ?")
            params.append(department_id)

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        bounded_limit = max(1, min(limit, 500))
        params.append(bounded_limit)

        rows = await self.db.fetch_all(
            f"""
            SELECT * FROM tasks
            {where}
            ORDER BY
                CASE status
                    WHEN 'in_progress' THEN 0
                    WHEN 'queued' THEN 1
                    ELSE 2
                END ASC,
                CASE priority
                    WHEN 'urgent' THEN 0
                    WHEN 'high' THEN 1
                    WHEN 'normal' THEN 2
                    ELSE 3
                END ASC,
                created_at DESC
            LIMIT ?;
            """,
            tuple(params),
        )
        return [row_to_task(row) for row in rows]

    async def create_task(self, req: TaskCreateRequest) -> Task:
        now = utc_now_iso()
        task_id = f"task-{uuid4().hex[:10]}"
        required_caps = [c.strip() for c in req.required_capabilities if c.strip()]
        assigned_agent: Agent | None = None

        async with self.db.transaction() as conn:
            department_id = req.department_id
            if req.assigned_agent_id is not None:
                async with conn.execute(
                    "SELECT * FROM agents WHERE id = ?;", (req.assigned_agent_id,)
                ) as cur:
                    agent_row = await cur.fetchone()
                if agent_row is None:
                    raise NotFoundError(
                        f"Assigned agent '{req.assigned_agent_id}' not found.",
                        code="agent_not_found",
                    )
                assigned_agent = row_to_agent(agent_row)
                if department_id is None:
                    department_id = assigned_agent.department_id

            # Guardrail: Tasks targeting Hermes always require explicit CEO approval before execution!
            requires_approval = bool(
                req.requires_approval
                or (assigned_agent is not None and assigned_agent.runtime_type == "hermes")
            )
            approval_state = "pending" if requires_approval else "not_required"

            await conn.execute(
                """
                INSERT INTO tasks (
                    id, title, description, department_id, required_capabilities_json,
                    assigned_agent_id, status, priority, requires_approval, approval_state,
                    approved_at, approved_by, approval_note, created_at, started_at,
                    completed_at, updated_at, progress_percent, output_summary,
                    output_detail, error_message, is_simulated, metadata_json
                ) VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, NULL, NULL, NULL, ?, NULL, NULL, ?, 0, NULL, NULL, NULL, ?, ?);
                """,
                (
                    task_id,
                    req.title,
                    req.description,
                    department_id,
                    json.dumps(required_caps),
                    req.assigned_agent_id,
                    req.priority,
                    1 if requires_approval else 0,
                    approval_state,
                    now,
                    now,
                    1 if req.is_simulated else 0,
                    json.dumps(req.metadata),
                ),
            )
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                row = await cur.fetchone()
            assert row is not None
            task = row_to_task(row)

        task_payload = task.model_dump(mode="json", by_alias=True)
        approval_suffix = " (awaiting CEO approval)" if task.requires_approval else ""
        await self.events.emit(
            "task.created",
            f"Task queued: '{task.title}' (priority: {task.priority}){approval_suffix}.",
            agent_id=task.assigned_agent_id,
            task_id=task.id,
            is_simulated=task.is_simulated,
            payload={"task": task_payload},
        )

        if assigned_agent is not None:
            await self.events.emit(
                "task.assigned",
                f"Task '{task.title}' assigned to {assigned_agent.display_name}{approval_suffix}.",
                agent_id=assigned_agent.id,
                task_id=task.id,
                is_simulated=task.is_simulated,
                payload={"task": task_payload},
            )

        return task

    async def review_task_approval(self, task_id: str, req: TaskApprovalRequest) -> Task:
        """Explicit CEO approve/reject gate for controlled tasks (including Hermes execution)."""
        now = utc_now_iso()
        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Task '{task_id}' not found.", code="task_not_found")
            prev = row_to_task(row)

            if prev.status in TERMINAL_TASK_STATUSES:
                raise ConflictError(
                    f"Task '{task_id}' is already '{prev.status}' and cannot change approval state.",
                    code="invalid_task_transition",
                )
            if prev.status != "queued":
                raise ConflictError(
                    f"Task '{task_id}' is already in progress and does not need approval.",
                    code="invalid_task_transition",
                )

            if req.decision == "approve":
                next_approval = "approved"
                next_status = "queued"
                next_completed = prev.completed_at
            else:
                next_approval = "rejected"
                next_status = "cancelled"
                next_completed = now

            await conn.execute(
                """
                UPDATE tasks
                SET requires_approval = 1,
                    approval_state = ?,
                    approved_at = ?,
                    approved_by = ?,
                    approval_note = ?,
                    status = ?,
                    completed_at = ?,
                    updated_at = ?
                WHERE id = ?;
                """,
                (
                    next_approval,
                    now,
                    req.approved_by,
                    req.note,
                    next_status,
                    next_completed,
                    now,
                    task_id,
                ),
            )
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_task(updated_row)

        task_payload = updated.model_dump(mode="json", by_alias=True)
        verb = "approved" if req.decision == "approve" else "rejected"
        await self.events.emit(
            "task.approval_updated",
            f"{req.approved_by} {verb} task '{updated.title}'.",
            agent_id=updated.assigned_agent_id,
            task_id=updated.id,
            is_simulated=updated.is_simulated,
            payload={"task": task_payload, "decision": req.decision},
        )
        if req.decision == "reject":
            await self.events.emit(
                "task.cancelled",
                f"Task cancelled (approval rejected): '{updated.title}'.",
                agent_id=updated.assigned_agent_id,
                task_id=updated.id,
                is_simulated=updated.is_simulated,
                payload={"task": task_payload},
            )
        return updated

    async def retry_task(self, task_id: str) -> Task:
        """Safely requeue a failed or cancelled task (re-gating approval if required)."""
        now = utc_now_iso()
        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Task '{task_id}' not found.", code="task_not_found")
            prev = row_to_task(row)

            if prev.status not in {"failed", "cancelled"}:
                raise ConflictError(
                    f"Only failed or cancelled tasks can be retried (current status: '{prev.status}').",
                    code="task_not_retryable",
                )

            next_approval = "pending" if prev.requires_approval else "not_required"
            await conn.execute(
                """
                UPDATE tasks
                SET status = 'queued',
                    approval_state = ?,
                    approved_at = NULL,
                    approved_by = NULL,
                    approval_note = NULL,
                    started_at = NULL,
                    completed_at = NULL,
                    progress_percent = 0,
                    output_summary = NULL,
                    output_detail = NULL,
                    error_message = NULL,
                    updated_at = ?
                WHERE id = ?;
                """,
                (next_approval, now, task_id),
            )
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_task(updated_row)

        task_payload = updated.model_dump(mode="json", by_alias=True)
        approval_suffix = " (awaiting CEO approval)" if updated.requires_approval else ""
        await self.events.emit(
            "task.created",
            f"Task retried and re-queued: '{updated.title}'{approval_suffix}.",
            agent_id=updated.assigned_agent_id,
            task_id=updated.id,
            is_simulated=updated.is_simulated,
            payload={"task": task_payload, "retried": True},
        )
        return updated

    async def claim_task(self, task_id: str, req: TaskClaimRequest) -> Task:
        """Atomically claim a specific queued task for an agent and transition it to in_progress."""
        now = utc_now_iso()

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                task_row = await cur.fetchone()
            if task_row is None:
                raise NotFoundError(f"Task '{task_id}' not found.", code="task_not_found")
            task = row_to_task(task_row)

            if task.status != "queued":
                raise ConflictError(
                    f"Task '{task_id}' cannot be claimed because its status is '{task.status}'.",
                    code="task_not_claimable",
                )
            if task.requires_approval and task.approval_state != "approved":
                raise ConflictError(
                    f"Task '{task_id}' requires CEO approval before it can be claimed (current state: '{task.approval_state}').",
                    code="task_requires_approval",
                )
            if task.assigned_agent_id is not None and task.assigned_agent_id != req.agent_id:
                raise ConflictError(
                    f"Task '{task_id}' is assigned to '{task.assigned_agent_id}', not '{req.agent_id}'.",
                    code="task_assigned_elsewhere",
                )

            claimed_task, updated_agent, prev_agent_status = await self._claim_task_in_tx(
                conn,
                task=task,
                agent_id=req.agent_id,
                observable_activity=req.observable_activity,
                now=now,
            )

        await self._emit_claim_events(claimed_task, updated_agent, prev_agent_status)
        return claimed_task

    async def claim_next_task(self, req: TaskClaimNextRequest) -> Task | None:
        """Atomically claim the highest-priority queued task matching an agent's department & capabilities."""
        now = utc_now_iso()

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM agents WHERE id = ?;", (req.agent_id,)) as cur:
                agent_row = await cur.fetchone()
            if agent_row is None:
                raise NotFoundError(
                    f"Agent '{req.agent_id}' not found.", code="agent_not_found"
                )
            agent = row_to_agent(agent_row)

            if agent.status in {"paused", "offline"}:
                return None

            effective_dept = req.department_id or agent.department_id
            effective_caps = {
                c.strip().lower()
                for c in (req.capabilities if req.capabilities is not None else agent.capabilities)
                if c.strip()
            }

            async with conn.execute(
                """
                SELECT * FROM tasks
                WHERE status = 'queued'
                  AND (requires_approval = 0 OR approval_state = 'approved')
                  AND (assigned_agent_id = ? OR assigned_agent_id IS NULL)
                ORDER BY
                    CASE WHEN assigned_agent_id = ? THEN 0 ELSE 1 END ASC,
                    CASE priority
                        WHEN 'urgent' THEN 0
                        WHEN 'high' THEN 1
                        WHEN 'normal' THEN 2
                        ELSE 3
                    END ASC,
                    created_at ASC;
                """,
                (req.agent_id, req.agent_id),
            ) as cur:
                candidates = [row_to_task(r) for r in await cur.fetchall()]

            chosen: Task | None = None
            for candidate in candidates:
                # Extra safety: Hermes agents only claim tasks explicitly assigned to them AND approved!
                if agent.runtime_type == "hermes":
                    if (
                        candidate.assigned_agent_id != req.agent_id
                        or candidate.approval_state != "approved"
                    ):
                        continue
                    chosen = candidate
                    break
                if candidate.assigned_agent_id == req.agent_id:
                    chosen = candidate
                    break
                if candidate.department_id is not None and candidate.department_id != effective_dept:
                    continue
                required = {c.strip().lower() for c in candidate.required_capabilities if c.strip()}
                if required and not required.issubset(effective_caps):
                    continue
                chosen = candidate
                break

            if chosen is None:
                return None

            claimed_task, updated_agent, prev_agent_status = await self._claim_task_in_tx(
                conn,
                task=chosen,
                agent_id=req.agent_id,
                observable_activity=req.observable_activity,
                now=now,
            )

        await self._emit_claim_events(claimed_task, updated_agent, prev_agent_status)
        return claimed_task

    async def update_task(self, task_id: str, req: TaskUpdateRequest) -> Task:
        """Update task fields, progress, assignment, or terminal outcome with agent state sync."""
        now = utc_now_iso()
        synced_agent: Agent | None = None
        synced_agent_prev_status: str | None = None
        assigned_changed = False

        async with self.db.transaction() as conn:
            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                row = await cur.fetchone()
            if row is None:
                raise NotFoundError(f"Task '{task_id}' not found.", code="task_not_found")
            prev = row_to_task(row)

            next_status = req.status or prev.status
            if prev.status in TERMINAL_TASK_STATUSES and next_status != prev.status:
                raise ConflictError(
                    f"Task '{task_id}' is already in terminal status '{prev.status}' and cannot transition to '{next_status}'.",
                    code="invalid_task_transition",
                )

            next_assigned_id = (
                req.assigned_agent_id
                if req.update_assigned_agent or req.assigned_agent_id is not None
                else prev.assigned_agent_id
            )
            next_requires_approval = prev.requires_approval
            next_approval_state = prev.approval_state
            if next_assigned_id != prev.assigned_agent_id:
                assigned_changed = True
                if next_assigned_id is not None:
                    async with conn.execute(
                        "SELECT id, runtime_type FROM agents WHERE id = ?;", (next_assigned_id,)
                    ) as cur:
                        target_agent_row = await cur.fetchone()
                        if target_agent_row is None:
                            raise NotFoundError(
                                f"Agent '{next_assigned_id}' not found.",
                                code="agent_not_found",
                            )
                        if (
                            target_agent_row["runtime_type"] == "hermes"
                            and next_status == "queued"
                            and next_approval_state == "not_required"
                        ):
                            next_requires_approval = True
                            next_approval_state = "pending"

            next_started_at = prev.started_at
            next_completed_at = prev.completed_at
            next_progress = (
                req.progress_percent
                if req.progress_percent is not None
                else prev.progress_percent
            )

            if next_status == "in_progress" and next_started_at is None:
                next_started_at = now
                if next_progress is None:
                    next_progress = 0
            elif next_status == "completed":
                next_started_at = next_started_at or now
                next_completed_at = now
                next_progress = 100
            elif next_status in {"failed", "cancelled"}:
                next_completed_at = now

            next_title = req.title if req.title is not None else prev.title
            next_description = req.description if req.description is not None else prev.description
            next_priority = req.priority if req.priority is not None else prev.priority
            next_output_summary = (
                req.output_summary if req.output_summary is not None else prev.output_summary
            )
            next_output_detail = (
                req.output_detail if req.output_detail is not None else prev.output_detail
            )
            next_error = (
                req.error_message if req.error_message is not None else prev.error_message
            )
            next_metadata = (
                {**prev.metadata, **req.metadata} if req.metadata is not None else prev.metadata
            )

            await conn.execute(
                """
                UPDATE tasks
                SET title = ?,
                    description = ?,
                    assigned_agent_id = ?,
                    status = ?,
                    priority = ?,
                    requires_approval = ?,
                    approval_state = ?,
                    started_at = ?,
                    completed_at = ?,
                    updated_at = ?,
                    progress_percent = ?,
                    output_summary = ?,
                    output_detail = ?,
                    error_message = ?,
                    metadata_json = ?
                WHERE id = ?;
                """,
                (
                    next_title,
                    next_description,
                    next_assigned_id,
                    next_status,
                    next_priority,
                    1 if next_requires_approval else 0,
                    next_approval_state,
                    next_started_at,
                    next_completed_at,
                    now,
                    next_progress,
                    next_output_summary,
                    next_output_detail,
                    next_error,
                    json.dumps(next_metadata),
                    task_id,
                ),
            )

            async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task_id,)) as cur:
                updated_row = await cur.fetchone()
            assert updated_row is not None
            updated = row_to_task(updated_row)

            # Synchronize assigned agent's observable status & current_task_id
            if next_assigned_id is not None:
                async with conn.execute(
                    "SELECT * FROM agents WHERE id = ?;", (next_assigned_id,)
                ) as cur:
                    agent_row = await cur.fetchone()
                if agent_row is not None:
                    agent = row_to_agent(agent_row)
                    synced_agent_prev_status = agent.status

                    if next_status == "in_progress":
                        activity = (
                            req.observable_activity
                            or (
                                f"Working on: {updated.title} ({updated.progress_percent}%)"
                                if updated.progress_percent is not None
                                else f"Working on: {updated.title}"
                            )
                        )
                        next_conn = "simulated" if agent.is_simulated else "connected"
                        await conn.execute(
                            """
                            UPDATE agents
                            SET status = 'working',
                                current_task_id = ?,
                                observable_activity = ?,
                                connection_state = ?,
                                last_heartbeat_at = ?,
                                updated_at = ?
                            WHERE id = ?;
                            """,
                            (task_id, activity, next_conn, now, now, agent.id),
                        )
                    elif next_status == "completed" and agent.current_task_id == task_id:
                        await conn.execute(
                            """
                            UPDATE agents
                            SET status = 'idle',
                                current_task_id = NULL,
                                observable_activity = 'Idle',
                                last_heartbeat_at = ?,
                                updated_at = ?
                            WHERE id = ?;
                            """,
                            (now, now, agent.id),
                        )
                    elif next_status == "failed" and agent.current_task_id == task_id:
                        err_label = (updated.error_message or "Task failed")[:180]
                        await conn.execute(
                            """
                            UPDATE agents
                            SET status = 'error',
                                current_task_id = NULL,
                                observable_activity = ?,
                                last_heartbeat_at = ?,
                                updated_at = ?
                            WHERE id = ?;
                            """,
                            (err_label, now, now, agent.id),
                        )
                    elif next_status == "cancelled" and agent.current_task_id == task_id:
                        await conn.execute(
                            """
                            UPDATE agents
                            SET status = 'idle',
                                current_task_id = NULL,
                                observable_activity = 'Idle',
                                updated_at = ?
                            WHERE id = ?;
                            """,
                            (now, agent.id),
                        )

                    async with conn.execute(
                        "SELECT * FROM agents WHERE id = ?;", (agent.id,)
                    ) as cur:
                        refreshed_agent = await cur.fetchone()
                    if refreshed_agent is not None:
                        synced_agent = row_to_agent(refreshed_agent)

        task_payload = updated.model_dump(mode="json", by_alias=True)
        agent_payload = (
            synced_agent.model_dump(mode="json", by_alias=True) if synced_agent else None
        )

        if assigned_changed and updated.assigned_agent_id is not None:
            assignee_name = synced_agent.display_name if synced_agent else updated.assigned_agent_id
            await self.events.emit(
                "task.assigned",
                f"Task '{updated.title}' assigned to {assignee_name}.",
                agent_id=updated.assigned_agent_id,
                task_id=updated.id,
                is_simulated=updated.is_simulated,
                payload={"task": task_payload},
            )

        if prev.status != updated.status:
            if updated.status == "in_progress":
                await self.events.emit(
                    "task.started",
                    f"Task started: '{updated.title}'.",
                    agent_id=updated.assigned_agent_id,
                    task_id=updated.id,
                    is_simulated=updated.is_simulated,
                    payload={"task": task_payload, "agent": agent_payload},
                )
            elif updated.status == "completed":
                summary_suffix = (
                    f" — {updated.output_summary.rstrip('.')}" if updated.output_summary else ""
                )
                await self.events.emit(
                    "task.completed",
                    f"Task completed: '{updated.title}'{summary_suffix}.",
                    agent_id=updated.assigned_agent_id,
                    task_id=updated.id,
                    is_simulated=updated.is_simulated,
                    payload={"task": task_payload, "agent": agent_payload},
                )
            elif updated.status == "failed":
                err_suffix = f" ({updated.error_message})" if updated.error_message else ""
                await self.events.emit(
                    "task.failed",
                    f"Task failed: '{updated.title}'{err_suffix}.",
                    agent_id=updated.assigned_agent_id,
                    task_id=updated.id,
                    is_simulated=updated.is_simulated,
                    payload={"task": task_payload, "agent": agent_payload},
                )
            elif updated.status == "cancelled":
                await self.events.emit(
                    "task.cancelled",
                    f"Task cancelled: '{updated.title}'.",
                    agent_id=updated.assigned_agent_id,
                    task_id=updated.id,
                    is_simulated=updated.is_simulated,
                    payload={"task": task_payload, "agent": agent_payload},
                )
        elif (
            updated.status == "in_progress"
            and req.progress_percent is not None
            and req.progress_percent != prev.progress_percent
        ):
            await self.events.emit(
                "task.progress",
                f"Task '{updated.title}' progress: {updated.progress_percent}%.",
                agent_id=updated.assigned_agent_id,
                task_id=updated.id,
                is_simulated=updated.is_simulated,
                payload={"task": task_payload, "agent": agent_payload},
            )

        if (
            synced_agent is not None
            and synced_agent_prev_status is not None
            and synced_agent.status != synced_agent_prev_status
        ):
            await self.events.emit(
                "agent.status_changed",
                f"{synced_agent.display_name} status changed: {synced_agent_prev_status} -> {synced_agent.status}.",
                agent_id=synced_agent.id,
                task_id=synced_agent.current_task_id,
                is_simulated=synced_agent.is_simulated,
                payload={
                    "agent": agent_payload,
                    "previousStatus": synced_agent_prev_status,
                    "status": synced_agent.status,
                },
            )

        return updated

    async def _claim_task_in_tx(
        self,
        conn: Any,
        *,
        task: Task,
        agent_id: str,
        observable_activity: str | None,
        now: str,
    ) -> tuple[Task, Agent, str]:
        async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
            agent_row = await cur.fetchone()
        if agent_row is None:
            raise NotFoundError(f"Agent '{agent_id}' not found.", code="agent_not_found")
        prev_agent = row_to_agent(agent_row)

        await conn.execute(
            """
            UPDATE tasks
            SET assigned_agent_id = ?,
                status = 'in_progress',
                started_at = COALESCE(started_at, ?),
                progress_percent = COALESCE(progress_percent, 0),
                updated_at = ?
            WHERE id = ?;
            """,
            (agent_id, now, now, task.id),
        )

        activity = observable_activity or f"Working on: {task.title}"
        next_conn = "simulated" if prev_agent.is_simulated else "connected"
        await conn.execute(
            """
            UPDATE agents
            SET status = 'working',
                current_task_id = ?,
                observable_activity = ?,
                connection_state = ?,
                last_heartbeat_at = ?,
                updated_at = ?
            WHERE id = ?;
            """,
            (task.id, activity, next_conn, now, now, agent_id),
        )

        async with conn.execute("SELECT * FROM tasks WHERE id = ?;", (task.id,)) as cur:
            updated_task_row = await cur.fetchone()
        async with conn.execute("SELECT * FROM agents WHERE id = ?;", (agent_id,)) as cur:
            updated_agent_row = await cur.fetchone()

        assert updated_task_row is not None and updated_agent_row is not None
        return (
            row_to_task(updated_task_row),
            row_to_agent(updated_agent_row),
            prev_agent.status,
        )

    async def _emit_claim_events(
        self, task: Task, agent: Agent, prev_agent_status: str
    ) -> None:
        task_payload = task.model_dump(mode="json", by_alias=True)
        agent_payload = agent.model_dump(mode="json", by_alias=True)

        await self.events.emit(
            "task.started",
            f"{agent.display_name} claimed & started task: '{task.title}'.",
            agent_id=agent.id,
            task_id=task.id,
            is_simulated=task.is_simulated,
            payload={"task": task_payload, "agent": agent_payload},
        )
        if agent.status != prev_agent_status:
            await self.events.emit(
                "agent.status_changed",
                f"{agent.display_name} status changed: {prev_agent_status} -> {agent.status}.",
                agent_id=agent.id,
                task_id=task.id,
                is_simulated=agent.is_simulated,
                payload={
                    "agent": agent_payload,
                    "previousStatus": prev_agent_status,
                    "status": agent.status,
                },
            )
