"""Task Manager REST endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request, status

from app.auth import verify_api_key
from app.models import (
    DepartmentId,
    Task,
    TaskApprovalRequest,
    TaskClaimNextRequest,
    TaskClaimNextResponse,
    TaskClaimRequest,
    TaskCreateRequest,
    TaskStatus,
    TaskUpdateRequest,
)

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=list[Task])
async def list_tasks(
    request: Request,
    task_status: TaskStatus | None = Query(default=None, alias="status"),
    assigned_agent_id: str | None = Query(default=None, alias="assignedAgentId"),
    department_id: DepartmentId | None = Query(default=None, alias="departmentId"),
    limit: int = Query(default=100, ge=1, le=500),
) -> list[Task]:
    task_manager = request.app.state.task_manager
    return await task_manager.list_tasks(
        status=task_status,
        assigned_agent_id=assigned_agent_id,
        department_id=department_id,
        limit=limit,
    )


@router.post(
    "",
    response_model=Task,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(verify_api_key)],
)
async def create_task(payload: TaskCreateRequest, request: Request) -> Task:
    task_manager = request.app.state.task_manager
    return await task_manager.create_task(payload)


@router.post(
    "/claim-next",
    response_model=TaskClaimNextResponse,
    dependencies=[Depends(verify_api_key)],
)
async def claim_next_task(
    payload: TaskClaimNextRequest, request: Request
) -> TaskClaimNextResponse:
    task_manager = request.app.state.task_manager
    task = await task_manager.claim_next_task(payload)
    return TaskClaimNextResponse(task=task)


@router.get("/{task_id}", response_model=Task)
async def get_task(task_id: str, request: Request) -> Task:
    task_manager = request.app.state.task_manager
    return await task_manager.get_task(task_id)


@router.patch(
    "/{task_id}",
    response_model=Task,
    dependencies=[Depends(verify_api_key)],
)
async def update_task(
    task_id: str, payload: TaskUpdateRequest, request: Request
) -> Task:
    task_manager = request.app.state.task_manager
    return await task_manager.update_task(task_id, payload)


@router.post(
    "/{task_id}/approval",
    response_model=Task,
    dependencies=[Depends(verify_api_key)],
)
async def review_task_approval(
    task_id: str, payload: TaskApprovalRequest, request: Request
) -> Task:
    task_manager = request.app.state.task_manager
    return await task_manager.review_task_approval(task_id, payload)


@router.post(
    "/{task_id}/retry",
    response_model=Task,
    dependencies=[Depends(verify_api_key)],
)
async def retry_task(task_id: str, request: Request) -> Task:
    task_manager = request.app.state.task_manager
    return await task_manager.retry_task(task_id)


@router.post(
    "/{task_id}/claim",
    response_model=Task,
    dependencies=[Depends(verify_api_key)],
)
async def claim_task(
    task_id: str, payload: TaskClaimRequest, request: Request
) -> Task:
    task_manager = request.app.state.task_manager
    return await task_manager.claim_task(task_id, payload)
