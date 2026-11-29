"""Agent Registry REST endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Body, Depends, Query, Request, Response, status

from app.auth import verify_api_key
from app.managers.demo_worker_pool import validate_managed_register_request
from app.models import (
    Agent,
    AgentDisconnectRequest,
    AgentHeartbeatRequest,
    AgentRegisterRequest,
    AgentStatus,
    AgentStatusUpdateRequest,
    AgentWorkstationAssignRequest,
    ConnectionState,
    DepartmentId,
    RuntimeType,
)

router = APIRouter(prefix="/api/agents", tags=["agents"])


@router.get("", response_model=list[Agent])
async def list_agents(
    request: Request,
    department_id: DepartmentId | None = Query(default=None, alias="departmentId"),
    agent_status: AgentStatus | None = Query(default=None, alias="status"),
    runtime_type: RuntimeType | None = Query(default=None, alias="runtimeType"),
    connection_state: ConnectionState | None = Query(default=None, alias="connectionState"),
    include_simulated: bool = Query(default=True, alias="includeSimulated"),
) -> list[Agent]:
    registry = request.app.state.agent_registry
    return await registry.list_agents(
        department_id=department_id,
        status=agent_status,
        runtime_type=runtime_type,
        connection_state=connection_state,
        include_simulated=include_simulated,
    )


@router.post(
    "",
    response_model=Agent,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_api_key)],
)
async def register_agent(
    payload: AgentRegisterRequest,
    request: Request,
    response: Response,
) -> Agent:
    validate_managed_register_request(payload)
    registry = request.app.state.agent_registry
    agent, created = await registry.register_agent(payload)
    demo_pool = getattr(request.app.state, "demo_pool", None)
    if demo_pool is not None:
        demo_pool.start_for_agent(agent)
    response.status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
    return agent


@router.get("/{agent_id}", response_model=Agent)
async def get_agent(agent_id: str, request: Request) -> Agent:
    registry = request.app.state.agent_registry
    return await registry.get_agent(agent_id)


@router.patch(
    "/{agent_id}/status",
    response_model=Agent,
    dependencies=[Depends(verify_api_key)],
)
async def update_agent_status(
    agent_id: str,
    payload: AgentStatusUpdateRequest,
    request: Request,
) -> Agent:
    registry = request.app.state.agent_registry
    return await registry.update_status(agent_id, payload)


@router.post(
    "/{agent_id}/heartbeat",
    response_model=Agent,
    dependencies=[Depends(verify_api_key)],
)
async def record_agent_heartbeat(
    agent_id: str,
    request: Request,
    payload: AgentHeartbeatRequest | None = Body(default=None),
) -> Agent:
    registry = request.app.state.agent_registry
    return await registry.record_heartbeat(agent_id, payload)


@router.patch(
    "/{agent_id}/workstation",
    response_model=Agent,
    dependencies=[Depends(verify_api_key)],
)
async def assign_agent_workstation(
    agent_id: str,
    payload: AgentWorkstationAssignRequest,
    request: Request,
) -> Agent:
    registry = request.app.state.agent_registry
    return await registry.assign_workstation(agent_id, payload)


@router.post(
    "/{agent_id}/disconnect",
    response_model=Agent,
    dependencies=[Depends(verify_api_key)],
)
async def disconnect_agent(
    agent_id: str,
    request: Request,
    payload: AgentDisconnectRequest | None = Body(default=None),
) -> Agent:
    demo_pool = getattr(request.app.state, "demo_pool", None)
    if demo_pool is not None:
        await demo_pool.stop_for_agent(agent_id)
    registry = request.app.state.agent_registry
    return await registry.disconnect_agent(agent_id, payload)


@router.delete(
    "/{agent_id}",
    response_model=Agent,
    dependencies=[Depends(verify_api_key)],
)
async def unregister_agent(agent_id: str, request: Request) -> Agent:
    demo_pool = getattr(request.app.state, "demo_pool", None)
    if demo_pool is not None:
        await demo_pool.stop_for_agent(agent_id)
    registry = request.app.state.agent_registry
    return await registry.unregister_agent(agent_id)
