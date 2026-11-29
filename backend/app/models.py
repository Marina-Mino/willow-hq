"""Pydantic domain models with strict camelCase parity to frontend/src/agents/types.ts."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

# ---------------------------------------------------------------------------
# Standardized Literals — exact mirror of frontend/src/agents/types.ts
# ---------------------------------------------------------------------------

FloorNumber = Literal[0, 1, 2]

DepartmentId = Literal[
    "reception",
    "lobby",
    "cafeteria",
    "meeting",
    "garden",
    "lounge",
    "restrooms",
    "shared",
    "research",
    "development",
    "content",
    "marketing",
    "admin",
    "operations",
    "expansion",
    "executive",
    "executive_support",
]

FLOOR2_OPERATIONAL_DEPARTMENTS: frozenset[str] = frozenset(
    {
        "research",
        "development",
        "content",
        "marketing",
        "admin",
        "operations",
        "expansion",
    }
)

AgentStatus = Literal[
    "idle",
    "working",
    "waiting",
    "blocked",
    "paused",
    "error",
    "offline",
]

ConnectionState = Literal["connected", "disconnected", "simulated"]

RuntimeType = Literal["simulated", "hermes", "python-worker", "custom"]

TaskStatus = Literal["queued", "in_progress", "completed", "failed", "cancelled"]

TaskApprovalState = Literal["not_required", "pending", "approved", "rejected"]

TaskPriority = Literal["low", "normal", "high", "urgent"]

WorkstationKind = Literal[
    "standard",
    "dev",
    "editing",
    "operations",
    "executive",
    "assistant",
    "reception",
]

OfficeEventType = Literal[
    "agent.registered",
    "agent.status_changed",
    "agent.heartbeat",
    "agent.disconnected",
    "agent.reconnected",
    "task.created",
    "task.assigned",
    "task.approval_updated",
    "task.started",
    "task.progress",
    "task.completed",
    "task.failed",
    "task.cancelled",
]


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp string ending in 'Z'."""
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def parse_iso_utc(value: str) -> datetime:
    """Parse an ISO-8601 timestamp string into a timezone-aware UTC datetime."""
    normalized = value[:-1] + "+00:00" if value.endswith("Z") else value
    dt = datetime.fromisoformat(normalized)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class CamelModel(BaseModel):
    """Base model that serializes to camelCase JSON while accepting both camelCase and snake_case."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
        extra="forbid",
    )


# ---------------------------------------------------------------------------
# Core Read Models (1:1 parity with frontend/src/agents/types.ts)
# ---------------------------------------------------------------------------


class Department(CamelModel):
    id: DepartmentId
    name: str
    floor: FloorNumber
    description: str
    accent_color: str


class Workstation(CamelModel):
    id: str
    label: str
    floor: FloorNumber
    room_id: str
    department_id: DepartmentId
    assigned_agent_id: str | None = None
    position: tuple[float, float, float]
    rotation_y: float
    kind: WorkstationKind
    auto_assignable: bool = True


class Agent(CamelModel):
    id: str
    display_name: str
    role: str
    description: str = ""
    department_id: DepartmentId
    workstation_id: str | None = None

    runtime_type: RuntimeType = "python-worker"
    model_provider: str | None = None
    model_id: str | None = None

    capabilities: list[str] = Field(default_factory=list)
    status: AgentStatus = "idle"
    observable_activity: str | None = None
    current_task_id: str | None = None
    last_heartbeat_at: str | None = None
    connection_state: ConnectionState = "connected"
    is_simulated: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class Task(CamelModel):
    id: str
    title: str
    description: str = ""
    department_id: DepartmentId | None = None
    required_capabilities: list[str] = Field(default_factory=list)
    assigned_agent_id: str | None = None
    status: TaskStatus = "queued"
    priority: TaskPriority = "normal"
    requires_approval: bool = False
    approval_state: TaskApprovalState = "not_required"
    approved_at: str | None = None
    approved_by: str | None = None
    approval_note: str | None = None
    created_at: str
    started_at: str | None = None
    completed_at: str | None = None
    progress_percent: int | None = Field(default=None, ge=0, le=100)
    output_summary: str | None = None
    output_detail: str | None = None
    error_message: str | None = None
    is_simulated: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class OfficeEvent(CamelModel):
    id: str
    type: OfficeEventType
    timestamp: str
    agent_id: str | None = None
    task_id: str | None = None
    summary: str
    is_simulated: bool = False
    payload: dict[str, Any] | None = None


class OfficeStats(CamelModel):
    total_agents: int
    connected_agents: int
    working_agents: int
    offline_agents: int
    queued_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    failed_tasks: int
    occupied_workstations: int
    available_floor2_workstations: int


class OfficeSnapshot(CamelModel):
    departments: list[Department]
    workstations: list[Workstation]
    agents: list[Agent]
    tasks: list[Task]
    recent_events: list[OfficeEvent]
    is_simulated: bool = False
    server_time: str
    stats: OfficeStats


class HealthResponse(CamelModel):
    status: Literal["ok", "degraded"]
    service: str = "willow-hq-backend"
    version: str
    database: Literal["ok", "error"]
    server_time: str
    heartbeat_timeout_sec: float
    health_check_interval_sec: float
    websocket_clients: int
    auth_enabled: bool
    configured_providers: dict[str, bool] = Field(default_factory=dict)
    managed_workers: int = 0
    stats: OfficeStats


# ---------------------------------------------------------------------------
# Request Payloads
# ---------------------------------------------------------------------------


class AgentRegisterRequest(CamelModel):
    id: str | None = Field(default=None, min_length=1, max_length=120)
    display_name: str = Field(min_length=1, max_length=120)
    role: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=1000)
    department_id: DepartmentId = "research"
    workstation_id: str | None = None
    auto_assign_workstation: bool = True

    runtime_type: RuntimeType = "python-worker"
    model_provider: str | None = Field(default=None, max_length=80)
    model_id: str | None = Field(default=None, max_length=120)

    capabilities: list[str] = Field(default_factory=list)
    status: AgentStatus = "idle"
    observable_activity: str | None = Field(default=None, max_length=200)
    is_simulated: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class AgentStatusUpdateRequest(CamelModel):
    status: AgentStatus
    observable_activity: str | None = Field(default=None, max_length=200)
    current_task_id: str | None = None
    update_current_task: bool = False
    metadata: dict[str, Any] | None = None


class AgentHeartbeatRequest(CamelModel):
    status: AgentStatus | None = None
    observable_activity: str | None = Field(default=None, max_length=200)
    current_task_id: str | None = None
    update_current_task: bool = False
    metadata: dict[str, Any] | None = None


class AgentWorkstationAssignRequest(CamelModel):
    workstation_id: str | None = None
    department_id: DepartmentId | None = None


class AgentDisconnectRequest(CamelModel):
    reason: str | None = Field(default=None, max_length=200)


class TaskCreateRequest(CamelModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=8000)
    department_id: DepartmentId | None = None
    required_capabilities: list[str] = Field(default_factory=list)
    assigned_agent_id: str | None = None
    priority: TaskPriority = "normal"
    requires_approval: bool = False
    is_simulated: bool = False
    metadata: dict[str, Any] = Field(default_factory=dict)


class TaskApprovalRequest(CamelModel):
    decision: Literal["approve", "reject"]
    approved_by: str = Field(default="CEO", min_length=1, max_length=80)
    note: str | None = Field(default=None, max_length=500)


class TaskUpdateRequest(CamelModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=8000)
    assigned_agent_id: str | None = None
    update_assigned_agent: bool = False
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    progress_percent: int | None = Field(default=None, ge=0, le=100)
    observable_activity: str | None = Field(default=None, max_length=200)
    output_summary: str | None = Field(default=None, max_length=2000)
    output_detail: str | None = Field(default=None, max_length=100_000)
    error_message: str | None = Field(default=None, max_length=2000)
    metadata: dict[str, Any] | None = None


class TaskClaimRequest(CamelModel):
    agent_id: str = Field(min_length=1, max_length=120)
    observable_activity: str | None = Field(default=None, max_length=200)


class TaskClaimNextRequest(CamelModel):
    agent_id: str = Field(min_length=1, max_length=120)
    department_id: DepartmentId | None = None
    capabilities: list[str] | None = None
    observable_activity: str | None = Field(default=None, max_length=200)


class TaskClaimNextResponse(CamelModel):
    task: Task | None = None
