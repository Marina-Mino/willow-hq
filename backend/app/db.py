"""Async SQLite persistence layer for Willow Headquarters.

Tables:
- agents: Registered AI employees (identity, runtime, provider, capabilities, live status)
- workstation_assignments: Canonical Willow HQ workstations + live desk occupancy
- tasks: Independent work items with priority, lifecycle timestamps, progress & outputs
- events: Persistent real-time activity feed & audit trail
"""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
import json
from pathlib import Path
from typing import Any, AsyncIterator

import aiosqlite

from app.blueprint import WILLOW_WORKSTATION_SEEDS
from app.models import (
    Agent,
    OfficeEvent,
    OfficeStats,
    Task,
    Workstation,
)

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS agents (
    id                  TEXT PRIMARY KEY,
    display_name        TEXT NOT NULL,
    role                TEXT NOT NULL,
    description         TEXT NOT NULL DEFAULT '',
    department_id       TEXT NOT NULL,
    workstation_id      TEXT UNIQUE,
    runtime_type        TEXT NOT NULL DEFAULT 'python-worker',
    model_provider      TEXT,
    model_id            TEXT,
    capabilities_json   TEXT NOT NULL DEFAULT '[]',
    status              TEXT NOT NULL DEFAULT 'idle',
    observable_activity TEXT,
    current_task_id     TEXT,
    last_heartbeat_at   TEXT,
    connection_state    TEXT NOT NULL DEFAULT 'connected',
    is_simulated        INTEGER NOT NULL DEFAULT 0,
    metadata_json       TEXT NOT NULL DEFAULT '{}',
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_agents_department ON agents(department_id);
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_connection_state ON agents(connection_state);
CREATE INDEX IF NOT EXISTS idx_agents_runtime_type ON agents(runtime_type);

CREATE TABLE IF NOT EXISTS workstation_assignments (
    workstation_id      TEXT PRIMARY KEY,
    label               TEXT NOT NULL,
    floor               INTEGER NOT NULL,
    room_id             TEXT NOT NULL,
    department_id       TEXT NOT NULL,
    kind                TEXT NOT NULL DEFAULT 'standard',
    pos_x               REAL NOT NULL,
    pos_y               REAL NOT NULL,
    pos_z               REAL NOT NULL,
    rotation_y          REAL NOT NULL DEFAULT 0.0,
    auto_assignable     INTEGER NOT NULL DEFAULT 1,
    assigned_agent_id   TEXT UNIQUE,
    assigned_at         TEXT,
    FOREIGN KEY (assigned_agent_id) REFERENCES agents(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_ws_department ON workstation_assignments(department_id);
CREATE INDEX IF NOT EXISTS idx_ws_assigned_agent ON workstation_assignments(assigned_agent_id);

CREATE TABLE IF NOT EXISTS tasks (
    id                         TEXT PRIMARY KEY,
    title                      TEXT NOT NULL,
    description                TEXT NOT NULL DEFAULT '',
    department_id              TEXT,
    required_capabilities_json TEXT NOT NULL DEFAULT '[]',
    assigned_agent_id          TEXT,
    status                     TEXT NOT NULL DEFAULT 'queued',
    priority                   TEXT NOT NULL DEFAULT 'normal',
    requires_approval          INTEGER NOT NULL DEFAULT 0,
    approval_state             TEXT NOT NULL DEFAULT 'not_required',
    approved_at                TEXT,
    approved_by                TEXT,
    approval_note              TEXT,
    created_at                 TEXT NOT NULL,
    started_at                 TEXT,
    completed_at               TEXT,
    updated_at                 TEXT NOT NULL,
    progress_percent           INTEGER,
    output_summary             TEXT,
    output_detail              TEXT,
    error_message              TEXT,
    is_simulated               INTEGER NOT NULL DEFAULT 0,
    metadata_json              TEXT NOT NULL DEFAULT '{}',
    FOREIGN KEY (assigned_agent_id) REFERENCES agents(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_agent ON tasks(assigned_agent_id);
CREATE INDEX IF NOT EXISTS idx_tasks_department ON tasks(department_id);
CREATE INDEX IF NOT EXISTS idx_tasks_priority_created ON tasks(priority, created_at);

CREATE TABLE IF NOT EXISTS events (
    id              TEXT PRIMARY KEY,
    type            TEXT NOT NULL,
    timestamp       TEXT NOT NULL,
    agent_id        TEXT,
    task_id         TEXT,
    summary         TEXT NOT NULL,
    is_simulated    INTEGER NOT NULL DEFAULT 0,
    payload_json    TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_agent ON events(agent_id);
CREATE INDEX IF NOT EXISTS idx_events_task ON events(task_id);
"""


def _loads_json(raw: str | None, default: Any) -> Any:
    if not raw:
        return default
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return default


def row_to_agent(row: aiosqlite.Row) -> Agent:
    return Agent(
        id=row["id"],
        display_name=row["display_name"],
        role=row["role"],
        description=row["description"],
        department_id=row["department_id"],
        workstation_id=row["workstation_id"],
        runtime_type=row["runtime_type"],
        model_provider=row["model_provider"],
        model_id=row["model_id"],
        capabilities=_loads_json(row["capabilities_json"], []),
        status=row["status"],
        observable_activity=row["observable_activity"],
        current_task_id=row["current_task_id"],
        last_heartbeat_at=row["last_heartbeat_at"],
        connection_state=row["connection_state"],
        is_simulated=bool(row["is_simulated"]),
        metadata=_loads_json(row["metadata_json"], {}),
    )


def row_to_workstation(row: aiosqlite.Row) -> Workstation:
    return Workstation(
        id=row["workstation_id"],
        label=row["label"],
        floor=row["floor"],
        room_id=row["room_id"],
        department_id=row["department_id"],
        assigned_agent_id=row["assigned_agent_id"],
        position=(float(row["pos_x"]), float(row["pos_y"]), float(row["pos_z"])),
        rotation_y=float(row["rotation_y"]),
        kind=row["kind"],
        auto_assignable=bool(row["auto_assignable"]),
    )


def row_to_task(row: aiosqlite.Row) -> Task:
    keys = set(row.keys())
    return Task(
        id=row["id"],
        title=row["title"],
        description=row["description"],
        department_id=row["department_id"],
        required_capabilities=_loads_json(row["required_capabilities_json"], []),
        assigned_agent_id=row["assigned_agent_id"],
        status=row["status"],
        priority=row["priority"],
        requires_approval=bool(row["requires_approval"]) if "requires_approval" in keys else False,
        approval_state=row["approval_state"] if "approval_state" in keys and row["approval_state"] else "not_required",
        approved_at=row["approved_at"] if "approved_at" in keys else None,
        approved_by=row["approved_by"] if "approved_by" in keys else None,
        approval_note=row["approval_note"] if "approval_note" in keys else None,
        created_at=row["created_at"],
        started_at=row["started_at"],
        completed_at=row["completed_at"],
        progress_percent=row["progress_percent"],
        output_summary=row["output_summary"],
        output_detail=row["output_detail"],
        error_message=row["error_message"],
        is_simulated=bool(row["is_simulated"]),
        metadata=_loads_json(row["metadata_json"], {}),
    )


def row_to_event(row: aiosqlite.Row) -> OfficeEvent:
    return OfficeEvent(
        id=row["id"],
        type=row["type"],
        timestamp=row["timestamp"],
        agent_id=row["agent_id"],
        task_id=row["task_id"],
        summary=row["summary"],
        is_simulated=bool(row["is_simulated"]),
        payload=_loads_json(row["payload_json"], None),
    )


class Database:
    """Managed async SQLite connection with serialized atomic write transactions."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        self._conn: aiosqlite.Connection | None = None
        self._lock = asyncio.Lock()

    @property
    def connection(self) -> aiosqlite.Connection:
        if self._conn is None:
            raise RuntimeError("Database has not been initialized. Call connect() first.")
        return self._conn

    async def connect(self) -> None:
        if self._conn is not None:
            return

        if self.db_path != ":memory:" and not self.db_path.startswith("file:"):
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)

        conn = await aiosqlite.connect(self.db_path, isolation_level=None)
        conn.row_factory = aiosqlite.Row
        await conn.execute("PRAGMA foreign_keys = ON;")
        await conn.execute("PRAGMA busy_timeout = 5000;")
        if self.db_path != ":memory:":
            await conn.execute("PRAGMA journal_mode = WAL;")
        await conn.executescript(SCHEMA_SQL)
        self._conn = conn

        await self._migrate_schema()
        await self._seed_workstations()

    async def _migrate_schema(self) -> None:
        """Idempotently add Milestone 2.5 columns to pre-existing willow.db databases."""
        conn = self.connection
        async with conn.execute("PRAGMA table_info(tasks);") as cur:
            existing_cols = {row["name"] for row in await cur.fetchall()}

        migrations: list[tuple[str, str]] = [
            ("requires_approval", "INTEGER NOT NULL DEFAULT 0"),
            ("approval_state", "TEXT NOT NULL DEFAULT 'not_required'"),
            ("approved_at", "TEXT"),
            ("approved_by", "TEXT"),
            ("approval_note", "TEXT"),
        ]
        for col_name, col_def in migrations:
            if col_name not in existing_cols:
                await conn.execute(
                    f"ALTER TABLE tasks ADD COLUMN {col_name} {col_def};"
                )

    async def close(self) -> None:
        if self._conn is not None:
            await self._conn.close()
            self._conn = None

    @asynccontextmanager
    async def transaction(self) -> AsyncIterator[aiosqlite.Connection]:
        """Acquire the write lock and wrap statements in an atomic SQLite transaction."""
        async with self._lock:
            conn = self.connection
            await conn.execute("BEGIN IMMEDIATE;")
            try:
                yield conn
                await conn.execute("COMMIT;")
            except Exception:
                await conn.execute("ROLLBACK;")
                raise

    async def fetch_one(
        self, query: str, params: tuple[Any, ...] = ()
    ) -> aiosqlite.Row | None:
        async with self._lock:
            async with self.connection.execute(query, params) as cursor:
                return await cursor.fetchone()

    async def fetch_all(
        self, query: str, params: tuple[Any, ...] = ()
    ) -> list[aiosqlite.Row]:
        async with self._lock:
            async with self.connection.execute(query, params) as cursor:
                rows = await cursor.fetchall()
                return list(rows)

    async def ping(self) -> bool:
        try:
            row = await self.fetch_one("SELECT 1 AS ok;")
            return bool(row and row["ok"] == 1)
        except Exception:
            return False

    async def _seed_workstations(self) -> None:
        """Idempotently seed all 19 Willow HQ starter workstations from the 3D blueprint."""
        async with self.transaction() as conn:
            for ws in WILLOW_WORKSTATION_SEEDS:
                await conn.execute(
                    """
                    INSERT OR IGNORE INTO workstation_assignments (
                        workstation_id, label, floor, room_id, department_id,
                        kind, pos_x, pos_y, pos_z, rotation_y, auto_assignable
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        ws.id,
                        ws.label,
                        ws.floor,
                        ws.room_id,
                        ws.department_id,
                        ws.kind,
                        ws.position[0],
                        ws.position[1],
                        ws.position[2],
                        ws.rotation_y,
                        1 if ws.auto_assignable else 0,
                    ),
                )

    async def list_workstations(
        self,
        *,
        department_id: str | None = None,
        available_only: bool = False,
    ) -> list[Workstation]:
        clauses: list[str] = []
        params: list[Any] = []
        if department_id is not None:
            clauses.append("department_id = ?")
            params.append(department_id)
        if available_only:
            clauses.append("assigned_agent_id IS NULL AND auto_assignable = 1")

        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = await self.fetch_all(
            f"""
            SELECT * FROM workstation_assignments
            {where}
            ORDER BY rowid ASC;
            """,
            tuple(params),
        )
        return [row_to_workstation(row) for row in rows]

    async def get_stats(self) -> OfficeStats:
        agent_row = await self.fetch_one(
            """
            SELECT
                COUNT(*) AS total_agents,
                COALESCE(SUM(CASE WHEN connection_state = 'connected' THEN 1 ELSE 0 END), 0) AS connected_agents,
                COALESCE(SUM(CASE WHEN status = 'working' THEN 1 ELSE 0 END), 0) AS working_agents,
                COALESCE(SUM(CASE WHEN status = 'offline' OR connection_state = 'disconnected' THEN 1 ELSE 0 END), 0) AS offline_agents
            FROM agents;
            """
        )
        task_row = await self.fetch_one(
            """
            SELECT
                COALESCE(SUM(CASE WHEN status = 'queued' THEN 1 ELSE 0 END), 0) AS queued_tasks,
                COALESCE(SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END), 0) AS in_progress_tasks,
                COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS completed_tasks,
                COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0) AS failed_tasks
            FROM tasks;
            """
        )
        ws_row = await self.fetch_one(
            """
            SELECT
                COALESCE(SUM(CASE WHEN assigned_agent_id IS NOT NULL THEN 1 ELSE 0 END), 0) AS occupied_workstations,
                COALESCE(SUM(CASE WHEN floor = 1 AND auto_assignable = 1 AND assigned_agent_id IS NULL THEN 1 ELSE 0 END), 0) AS available_floor2_workstations
            FROM workstation_assignments;
            """
        )
        return OfficeStats(
            total_agents=int(agent_row["total_agents"]) if agent_row else 0,
            connected_agents=int(agent_row["connected_agents"]) if agent_row else 0,
            working_agents=int(agent_row["working_agents"]) if agent_row else 0,
            offline_agents=int(agent_row["offline_agents"]) if agent_row else 0,
            queued_tasks=int(task_row["queued_tasks"]) if task_row else 0,
            in_progress_tasks=int(task_row["in_progress_tasks"]) if task_row else 0,
            completed_tasks=int(task_row["completed_tasks"]) if task_row else 0,
            failed_tasks=int(task_row["failed_tasks"]) if task_row else 0,
            occupied_workstations=int(ws_row["occupied_workstations"]) if ws_row else 0,
            available_floor2_workstations=int(ws_row["available_floor2_workstations"]) if ws_row else 0,
        )
