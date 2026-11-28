"""Comprehensive test suite for Willow Headquarters Milestone 2.1 backend."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient
import httpx
import pytest

from app.adapters.base import AdapterConfig, WillowBackendClient
from app.adapters.hermes_bridge import (
    HermesAgentObservation,
    HermesSource,
    ReadOnlyHermesBridge,
)
from app.adapters.llm_worker import create_provider
from app.adapters.simulated_worker import DemoTestWorker
from app.config import Settings
from app.main import create_app


def _make_settings(tmp_path: Path, **overrides: object) -> Settings:
    defaults: dict[str, object] = {
        "db_path": str(tmp_path / "test_willow.db"),
        "heartbeat_timeout_sec": 30.0,
        "health_check_interval_sec": 60.0,
        "ws_keepalive_sec": 5.0,
        "api_key": None,
    }
    defaults.update(overrides)
    return Settings(**defaults)  # type: ignore[arg-type]


# ---------------------------------------------------------------------------
# 1. Health, Snapshot, Blueprint Seeding & Schema Parity
# ---------------------------------------------------------------------------


def test_health_and_initial_snapshot_parity(tmp_path: Path) -> None:
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    with TestClient(app) as client:
        health_resp = client.get("/api/health")
        assert health_resp.status_code == 200
        health = health_resp.json()
        assert health["status"] == "ok"
        assert health["database"] == "ok"
        assert health["authEnabled"] is False
        assert health["stats"]["totalAgents"] == 0
        assert health["stats"]["availableFloor2Workstations"] == 16

        snap_resp = client.get("/api/snapshot")
        assert snap_resp.status_code == 200
        snap = snap_resp.json()
        assert snap["isSimulated"] is False
        assert len(snap["departments"]) == 17
        assert len(snap["workstations"]) == 19
        assert snap["agents"] == []
        assert snap["tasks"] == []
        assert snap["recentEvents"] == []

        # Verify Floor 2 operational starter desks all start empty and auto-assignable
        floor2_desks = [w for w in snap["workstations"] if w["floor"] == 1]
        assert len(floor2_desks) == 16
        assert all(w["assignedAgentId"] is None for w in floor2_desks)
        assert all(w["autoAssignable"] is True for w in floor2_desks)

        # Verify CEO desk is protected (autoAssignable=False)
        ceo_desk = next(w for w in snap["workstations"] if w["id"] == "ws-ceo-master")
        assert ceo_desk["autoAssignable"] is False


# ---------------------------------------------------------------------------
# 2. Agent Registry, Floor 2 Auto-Assignment, Desk Protection & Reconnect
# ---------------------------------------------------------------------------


def test_agent_registration_auto_assign_and_overflow(tmp_path: Path) -> None:
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    with TestClient(app) as client:
        # Register 4 researchers: 3 starter desks exist -> 4th overflows gracefully to None
        assigned_desks: list[str | None] = []
        for idx in range(1, 5):
            resp = client.post(
                "/api/agents",
                json={
                    "id": f"hermes-res-0{idx}",
                    "displayName": f"Hermes Researcher {idx}",
                    "role": "Research Analyst",
                    "departmentId": "research",
                    "runtimeType": "hermes",
                    "modelProvider": "gemini",
                    "modelId": "gemini-2.5-flash",
                    "capabilities": ["research", "web-search", "research"],
                },
            )
            assert resp.status_code == 201
            agent = resp.json()
            assert agent["isSimulated"] is False
            assert agent["connectionState"] == "connected"
            assert agent["capabilities"] == ["research", "web-search"]
            assert agent["lastHeartbeatAt"] is not None
            assigned_desks.append(agent["workstationId"])

        assert assigned_desks == ["ws-research-01", "ws-research-02", "ws-research-03", None]

        # Idempotent re-registration preserves existing desk and returns 200
        rereg = client.post(
            "/api/agents",
            json={
                "id": "hermes-res-01",
                "displayName": "Hermes Researcher 1 (Updated)",
                "role": "Lead Research Analyst",
                "departmentId": "research",
                "runtimeType": "hermes",
            },
        )
        assert rereg.status_code == 200
        assert rereg.json()["workstationId"] == "ws-research-01"
        assert rereg.json()["displayName"] == "Hermes Researcher 1 (Updated)"

        # Double-booking occupied desk returns 409
        conflict = client.post(
            "/api/agents",
            json={
                "displayName": "Desk Stealer",
                "role": "Tester",
                "departmentId": "research",
                "workstationId": "ws-research-01",
            },
        )
        assert conflict.status_code == 409

        # CEO Master Executive Desk is strictly protected (409)
        ceo_conflict = client.post(
            "/api/agents",
            json={
                "displayName": "Ambitious Bot",
                "role": "Bot",
                "departmentId": "executive",
                "workstationId": "ws-ceo-master",
            },
        )
        assert ceo_conflict.status_code == 409
        assert ceo_conflict.json()["code"] == "workstation_protected"

        # Moving an agent to another desk frees the previous desk
        move = client.patch(
            "/api/agents/hermes-res-01/workstation",
            json={"workstationId": "ws-expansion-01"},
        )
        assert move.status_code == 200
        assert move.json()["workstationId"] == "ws-expansion-01"
        assert move.json()["departmentId"] == "expansion"

        free_research = client.get(
            "/api/workstations",
            params={"departmentId": "research", "availableOnly": "true"},
        ).json()
        assert [w["id"] for w in free_research] == ["ws-research-01"]

        # Unregistering releases desk cleanly
        deleted = client.delete("/api/agents/hermes-res-02")
        assert deleted.status_code == 200
        free_after_delete = client.get(
            "/api/workstations",
            params={"departmentId": "research", "availableOnly": "true"},
        ).json()
        assert [w["id"] for w in free_after_delete] == ["ws-research-01", "ws-research-02"]


def test_optional_api_key_guard(tmp_path: Path) -> None:
    app = create_app(
        _make_settings(tmp_path, api_key="secret-tailscale-key"),
        start_health_monitor=False,
    )
    with TestClient(app) as client:
        # Read endpoints remain accessible; health reveals authEnabled=True without leaking key
        health = client.get("/api/health").json()
        assert health["authEnabled"] is True
        assert "secret-tailscale-key" not in str(health)

        # Write without key -> 401
        unauth = client.post(
            "/api/agents",
            json={"displayName": "No Key", "role": "Worker", "departmentId": "development"},
        )
        assert unauth.status_code == 401

        # Write with X-Willow-API-Key -> 201
        ok_header = client.post(
            "/api/agents",
            headers={"X-Willow-API-Key": "secret-tailscale-key"},
            json={"displayName": "Authed Header", "role": "Worker", "departmentId": "development"},
        )
        assert ok_header.status_code == 201

        # Write with Authorization: Bearer -> 201
        ok_bearer = client.post(
            "/api/tasks",
            headers={"Authorization": "Bearer secret-tailscale-key"},
            json={"title": "Secured task", "departmentId": "development"},
        )
        assert ok_bearer.status_code == 201


# ---------------------------------------------------------------------------
# 3. Task Manager: Priority Claiming, Progress, Output & Agent Status Sync
# ---------------------------------------------------------------------------


def test_task_lifecycle_and_priority_claiming(tmp_path: Path) -> None:
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    with TestClient(app) as client:
        dev = client.post(
            "/api/agents",
            json={
                "id": "claude-dev-01",
                "displayName": "Clara Developer",
                "role": "Software Engineer",
                "departmentId": "development",
                "runtimeType": "python-worker",
                "modelProvider": "anthropic",
                "modelId": "claude-sonnet-4-20250514",
                "capabilities": ["python", "typescript", "debugging"],
            },
        ).json()
        assert dev["workstationId"] == "ws-dev-01"

        # Queue 3 tasks: normal dev, urgent dev, and marketing (wrong dept)
        t_normal = client.post(
            "/api/tasks",
            json={
                "title": "Write API docs",
                "departmentId": "development",
                "priority": "normal",
            },
        ).json()
        t_urgent = client.post(
            "/api/tasks",
            json={
                "title": "Fix checkout crash",
                "departmentId": "development",
                "requiredCapabilities": ["python"],
                "priority": "urgent",
            },
        ).json()
        client.post(
            "/api/tasks",
            json={
                "title": "Draft Instagram reels",
                "departmentId": "marketing",
                "priority": "urgent",
            },
        )
        # Task requiring capability agent does not have
        client.post(
            "/api/tasks",
            json={
                "title": "Render 3D video",
                "departmentId": "development",
                "requiredCapabilities": ["blender"],
                "priority": "urgent",
            },
        )

        # claim-next should pick the urgent matching development task first
        claimed = client.post(
            "/api/tasks/claim-next",
            json={"agentId": "claude-dev-01"},
        ).json()["task"]
        assert claimed["id"] == t_urgent["id"]
        assert claimed["status"] == "in_progress"
        assert claimed["assignedAgentId"] == "claude-dev-01"
        assert claimed["startedAt"] is not None

        # Agent automatically synchronized to working + currentTaskId
        dev_working = client.get("/api/agents/claude-dev-01").json()
        assert dev_working["status"] == "working"
        assert dev_working["currentTaskId"] == t_urgent["id"]

        # Double-claiming an in_progress task fails with 409
        double_claim = client.post(
            f"/api/tasks/{t_urgent['id']}/claim",
            json={"agentId": "claude-dev-01"},
        )
        assert double_claim.status_code == 409

        # Stream progress update
        prog = client.patch(
            f"/api/tasks/{t_urgent['id']}",
            json={"progressPercent": 65, "observableActivity": "Running unit tests"},
        ).json()
        assert prog["progressPercent"] == 65

        # Complete task -> agent returns cleanly to idle with currentTaskId=None
        done = client.patch(
            f"/api/tasks/{t_urgent['id']}",
            json={
                "status": "completed",
                "outputSummary": "Patched null pointer in checkout handler.",
                "outputDetail": "Full PR diff and regression test added.",
            },
        ).json()
        assert done["status"] == "completed"
        assert done["progressPercent"] == 100
        assert done["completedAt"] is not None
        assert done["outputSummary"] == "Patched null pointer in checkout handler."

        dev_idle = client.get("/api/agents/claude-dev-01").json()
        assert dev_idle["status"] == "idle"
        assert dev_idle["currentTaskId"] is None

        # Cannot transition completed task back to in_progress
        invalid = client.patch(
            f"/api/tasks/{t_urgent['id']}",
            json={"status": "in_progress"},
        )
        assert invalid.status_code == 409

        # Claim next picks the remaining normal task; fail it -> agent becomes error
        claimed_2 = client.post(
            "/api/tasks/claim-next",
            json={"agentId": "claude-dev-01"},
        ).json()["task"]
        assert claimed_2["id"] == t_normal["id"]

        failed = client.patch(
            f"/api/tasks/{t_normal['id']}",
            json={"status": "failed", "errorMessage": "Upstream timeout"},
        ).json()
        assert failed["status"] == "failed"
        assert failed["errorMessage"] == "Upstream timeout"

        dev_err = client.get("/api/agents/claude-dev-01").json()
        assert dev_err["status"] == "error"
        assert dev_err["currentTaskId"] is None

        # No more matching tasks returns task: null
        none_left = client.post(
            "/api/tasks/claim-next",
            json={"agentId": "claude-dev-01"},
        ).json()
        assert none_left["task"] is None


# ---------------------------------------------------------------------------
# 4. Health Monitor Stale Detection & Heartbeat Auto-Reconnect
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_health_monitor_stale_detection_and_reconnect(tmp_path: Path) -> None:
    app = create_app(
        _make_settings(tmp_path, heartbeat_timeout_sec=30.0),
        start_health_monitor=False,
    )
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            # Register 1 real worker and 1 simulated staff member
            real_resp = await client.post(
                "/api/agents",
                json={
                    "id": "gemini-res-01",
                    "displayName": "Nova Gemini",
                    "role": "AI Researcher",
                    "departmentId": "research",
                    "runtimeType": "python-worker",
                    "modelProvider": "gemini",
                    "isSimulated": False,
                },
            )
            assert real_resp.status_code == 201

            sim_resp = await client.post(
                "/api/agents",
                json={
                    "id": "sim-host-01",
                    "displayName": "Sim Host",
                    "role": "Simulated Staff",
                    "departmentId": "cafeteria",
                    "runtimeType": "simulated",
                    "isSimulated": True,
                    "autoAssignWorkstation": False,
                },
            )
            assert sim_resp.status_code == 201

            # Check now -> fresh agent stays connected
            stale_now = await app.state.health_monitor.check_stale_agents()
            assert stale_now == []

            # Simulate 45 seconds passing without a heartbeat
            future = datetime.now(timezone.utc) + timedelta(seconds=45)
            stale_future = await app.state.health_monitor.check_stale_agents(now=future)
            assert [a.id for a in stale_future] == ["gemini-res-01"]
            assert stale_future[0].status == "offline"
            assert stale_future[0].connection_state == "disconnected"

            # Simulated staff untouched
            sim_after = (await client.get("/api/agents/sim-host-01")).json()
            assert sim_after["connectionState"] == "simulated"
            assert sim_after["status"] == "idle"

            # Heartbeat revives the disconnected real agent and emits agent.reconnected
            hb_resp = await client.post(
                "/api/agents/gemini-res-01/heartbeat",
                json={"observableActivity": "Back online"},
            )
            assert hb_resp.status_code == 200
            revived = hb_resp.json()
            assert revived["connectionState"] == "connected"
            assert revived["status"] == "idle"
            assert revived["observableActivity"] == "Back online"

            events = (
                await client.get("/api/events", params={"agentId": "gemini-res-01"})
            ).json()
            event_types = [e["type"] for e in events]
            assert "agent.disconnected" in event_types
            assert "agent.reconnected" in event_types
            assert "agent.heartbeat" in event_types


# ---------------------------------------------------------------------------
# 5. Real-Time WebSocket /ws/office Streaming & Keepalive
# ---------------------------------------------------------------------------


def test_websocket_office_event_stream_and_ping_pong(tmp_path: Path) -> None:
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    with TestClient(app) as client:
        with client.websocket_connect("/ws/office") as ws:
            hello = ws.receive_json()
            assert hello["kind"] == "hello"
            assert hello["activeClients"] == 1
            assert "serverTime" in hello

            # Verify client ping -> pong
            ws.send_text("ping")
            pong = ws.receive_json()
            assert pong["kind"] == "pong"

            # Trigger REST mutation and verify instant WebSocket event delivery
            reg = client.post(
                "/api/agents",
                json={
                    "id": "ws-test-bot",
                    "displayName": "Live Stream Bot",
                    "role": "Content Creator",
                    "departmentId": "content",
                    "runtimeType": "python-worker",
                    "modelProvider": "openai",
                },
            )
            assert reg.status_code == 201

            msg = ws.receive_json()
            assert msg["kind"] == "event"
            event = msg["event"]
            assert event["type"] == "agent.registered"
            assert event["agentId"] == "ws-test-bot"
            assert event["payload"]["agent"]["workstationId"] == "ws-content-01"
            assert event["isSimulated"] is False


# ---------------------------------------------------------------------------
# 6. Modular Adapters: DemoTestWorker, ReadOnlyHermesBridge & LLM Provider Registry
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_demo_worker_adapter_end_to_end(tmp_path: Path) -> None:
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with WillowBackendClient(base_url="http://test", transport=transport) as backend_client:
            config = AdapterConfig(
                agent_id="demo-worker-01",
                display_name="Willow Test Worker",
                role="QA Verification Worker",
                department_id="operations",
                capabilities=["monitoring", "qa"],
                model_provider="local-demo",
                model_id="demo-v1",
            )
            worker = DemoTestWorker(config, step_delay_sec=0.01)
            worker.client = backend_client
            worker._owns_client = False

            registered = await worker.register()
            assert registered.workstation_id == "ws-ops-central"

            # Create a task via raw HTTP client
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
                created_task = (
                    await api.post(
                        "/api/tasks",
                        json={
                            "title": "Verify operations telemetry",
                            "departmentId": "operations",
                            "requiredCapabilities": ["monitoring"],
                        },
                    )
                ).json()

                finished = await worker.run_once()
                assert finished is not None
                assert finished.id == created_task["id"]
                assert finished.status == "completed"
                assert finished.progress_percent == 100
                assert "Demo Worker Output" in (finished.output_detail or "")

                # Agent returned to idle after completion
                agent_after = (await api.get("/api/agents/demo-worker-01")).json()
                assert agent_after["status"] == "idle"
                assert agent_after["currentTaskId"] is None


@pytest.mark.asyncio
async def test_read_only_hermes_bridge_truthful_sync(tmp_path: Path) -> None:
    class MockHermesSource(HermesSource):
        def __init__(self) -> None:
            self.observations: list[HermesAgentObservation] = []

        async def read_agents(self) -> list[HermesAgentObservation]:
            return list(self.observations)

    source = MockHermesSource()
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with WillowBackendClient(base_url="http://test", transport=transport) as backend_client:
            bridge = ReadOnlyHermesBridge(source, backend_client)

            # Poll 1: 2 active Hermes researchers
            source.observations = [
                HermesAgentObservation(
                    external_id="researcher-alpha",
                    display_name="Hermes Alpha",
                    status="working",
                    observable_activity="Scanning market filings",
                    model_provider="gemini",
                ),
                HermesAgentObservation(
                    external_id="researcher-beta",
                    display_name="Hermes Beta",
                    status="idle",
                    observable_activity="Standing by",
                ),
            ]
            assert await bridge.sync_once() == 2

            # Poll 2: Beta disappears -> truthfully marked offline once (no spam on Poll 3)
            source.observations = [source.observations[0]]
            await bridge.sync_once()
            await bridge.sync_once()

            async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
                beta = (await api.get("/api/agents/hermes-researcher-beta")).json()
                assert beta["status"] == "offline"
                assert beta["connectionState"] == "disconnected"

                beta_disconnects = (
                    await api.get(
                        "/api/events",
                        params={"agentId": "hermes-researcher-beta", "type": "agent.disconnected"},
                    )
                ).json()
                assert len(beta_disconnects) == 1


def test_llm_provider_registry_requires_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    for var in ("GOOGLE_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "OPENROUTER_API_KEY"):
        monkeypatch.delenv(var, raising=False)

    for name in ("gemini", "openai", "chatgpt", "anthropic", "claude", "openrouter"):
        with pytest.raises(RuntimeError, match="Missing API key"):
            create_provider(name)

    # Providing key directly instantiates cleanly with expected defaults
    gem = create_provider("gemini", api_key="test-key")
    assert gem.provider_name == "gemini"
    assert gem.default_model == "gemini-2.5-flash"

    claude = create_provider("claude", api_key="test-key")
    assert claude.provider_name == "anthropic"
    assert "claude" in claude.model

    gpt = create_provider("chatgpt", api_key="test-key")
    assert gpt.provider_name == "openai"


@pytest.mark.asyncio
async def test_concurrent_claim_next_has_no_double_claims(tmp_path: Path) -> None:
    import asyncio

    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            for i in (1, 2):
                r = await api.post(
                    "/api/agents",
                    json={
                        "id": f"worker-{i}",
                        "displayName": f"Worker {i}",
                        "role": "Researcher",
                        "departmentId": "research",
                    },
                )
                assert r.status_code == 201

            created = (
                await api.post(
                    "/api/tasks",
                    json={"title": "Single exclusive task", "departmentId": "research"},
                )
            ).json()

            resp1, resp2 = await asyncio.gather(
                api.post("/api/tasks/claim-next", json={"agentId": "worker-1"}),
                api.post("/api/tasks/claim-next", json={"agentId": "worker-2"}),
            )
            tasks_claimed = [resp1.json()["task"], resp2.json()["task"]]
            non_null = [t for t in tasks_claimed if t is not None]
            assert len(non_null) == 1
            assert non_null[0]["id"] == created["id"]


@pytest.mark.asyncio
async def test_live_health_monitor_background_loop_and_task_cancel(tmp_path: Path) -> None:
    import asyncio

    app = create_app(
        _make_settings(
            tmp_path,
            heartbeat_timeout_sec=0.2,
            health_check_interval_sec=0.05,
        ),
        start_health_monitor=True,
    )
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            r = await api.post(
                "/api/agents",
                json={
                    "id": "ephemeral-worker",
                    "displayName": "Ephemeral Bot",
                    "role": "Tester",
                    "departmentId": "marketing",
                },
            )
            assert r.status_code == 201

            # Create and claim a task, then cancel it -> agent resets to idle
            t = (
                await api.post(
                    "/api/tasks",
                    json={"title": "Cancelable campaign", "assignedAgentId": "ephemeral-worker"},
                )
            ).json()
            await api.post(f"/api/tasks/{t['id']}/claim", json={"agentId": "ephemeral-worker"})
            cancelled = (
                await api.patch(f"/api/tasks/{t['id']}", json={"status": "cancelled"})
            ).json()
            assert cancelled["status"] == "cancelled"
            assert (await api.get("/api/agents/ephemeral-worker")).json()["status"] == "idle"

            # Wait past 0.2s timeout so background HealthMonitor marks it offline automatically
            await asyncio.sleep(0.35)
            after_timeout = (await api.get("/api/agents/ephemeral-worker")).json()
            assert after_timeout["status"] == "offline"
            assert after_timeout["connectionState"] == "disconnected"


@pytest.mark.asyncio
async def test_all_four_llm_providers_http_contracts_and_worker_e2e(tmp_path: Path) -> None:
    """Verify exact REST payloads, headers, response parsing, and error handling for Gemini, OpenAI, Claude & OpenRouter."""
    import json
    from app.adapters.llm_worker import LLMAgentWorker

    seen_requests: list[tuple[str, str, dict[str, str], dict[str, object]]] = []

    def _mock_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        headers = {k.lower(): v for k, v in request.headers.items()}
        seen_requests.append((request.method, str(request.url), headers, body))

        url = str(request.url)
        if "generativelanguage.googleapis.com" in url:
            assert headers["x-goog-api-key"] == "gem-secret-test"
            assert "gem-secret-test" not in url  # Never pass key in URL!
            return httpx.Response(
                200,
                json={
                    "candidates": [
                        {
                            "content": {
                                "parts": [
                                    {"text": "# Austin Research Brief\nStrong Q4 demand in multifamily."}
                                ]
                            }
                        }
                    ],
                    "usageMetadata": {"totalTokenCount": 42},
                },
            )
        if "api.openai.com" in url:
            assert headers["authorization"] == "Bearer oai-secret-test"
            return httpx.Response(
                200,
                json={
                    "model": "gpt-4o-mini",
                    "choices": [{"message": {"content": "Campaign headlines ready for review."}}],
                    "usage": {"total_tokens": 31},
                },
            )
        if "api.anthropic.com" in url:
            assert headers["x-api-key"] == "ant-secret-test"
            assert headers["anthropic-version"] == "2023-06-01"
            return httpx.Response(
                200,
                json={
                    "model": "claude-sonnet-4-20250514",
                    "content": [{"type": "text", "text": "Refactored FastAPI router cleanly."}],
                    "usage": {"input_tokens": 20, "output_tokens": 15},
                },
            )
        if "openrouter.ai" in url:
            assert headers["authorization"] == "Bearer or-secret-test"
            assert headers["x-title"] == "Willow Headquarters AI Office"
            return httpx.Response(
                429,
                json={"error": {"message": "Rate limit exceeded for model"}},
            )
        raise AssertionError(f"Unexpected URL: {url}")

    mock_transport = httpx.MockTransport(_mock_handler)

    # 1. Verify Gemini, OpenAI, and Anthropic provider responses directly
    gemini = create_provider("gemini", api_key="gem-secret-test", transport=mock_transport)
    gem_res = await gemini.generate("sys", "user")
    assert gem_res.provider == "gemini"
    assert "Austin Research Brief" in gem_res.text
    assert gem_res.usage["totalTokenCount"] == 42

    openai_p = create_provider("chatgpt", api_key="oai-secret-test", transport=mock_transport)
    oai_res = await openai_p.generate("sys", "user")
    assert oai_res.provider == "openai"
    assert "Campaign headlines" in oai_res.text

    claude = create_provider("claude", api_key="ant-secret-test", transport=mock_transport)
    ant_res = await claude.generate("sys", "user")
    assert ant_res.provider == "anthropic"
    assert "Refactored FastAPI router" in ant_res.text

    # 2. Verify OpenRouter failure formats a concise, secret-free error message
    openrouter = create_provider("openrouter", api_key="or-secret-test", transport=mock_transport)
    with pytest.raises(RuntimeError, match="Rate limit exceeded for model") as exc_info:
        await openrouter.generate("sys", "user")
    assert "or-secret-test" not in str(exc_info.value)

    # 3. Full E2E LLMAgentWorker execution against real FastAPI backend (success + error!)
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        asgi_transport = httpx.ASGITransport(app=app)
        async with WillowBackendClient(base_url="http://test", transport=asgi_transport) as bclient:
            worker = LLMAgentWorker(
                AdapterConfig(
                    agent_id="gemini-nova-01",
                    display_name="Nova Gemini Researcher",
                    role="Research Analyst",
                    department_id="research",
                    model_provider="gemini",
                    model_id="gemini-2.5-flash",
                    capabilities=["research"],
                ),
                gemini,
                client=bclient,
            )
            reg = await worker.register()
            assert reg.workstation_id == "ws-research-01"

            async with httpx.AsyncClient(transport=asgi_transport, base_url="http://test") as api:
                created = (
                    await api.post(
                        "/api/tasks",
                        json={
                            "title": "Summarize Austin market",
                            "departmentId": "research",
                        },
                    )
                ).json()

                done = await worker.run_once()
                assert done is not None
                assert done.id == created["id"]
                assert done.status == "completed"
                assert done.output_summary == "Austin Research Brief"
                assert "Strong Q4 demand" in (done.output_detail or "")
                assert done.metadata["provider"] == "gemini"

                # Now verify failing provider transitions task -> failed and agent -> error safely
                err_worker = LLMAgentWorker(
                    AdapterConfig(
                        agent_id="openrouter-bot-01",
                        display_name="OpenRouter Content Bot",
                        role="Content Specialist",
                        department_id="content",
                        model_provider="openrouter",
                        model_id="google/gemini-2.5-flash",
                        capabilities=["content"],
                    ),
                    openrouter,
                    client=bclient,
                )
                await err_worker.register()
                t2 = (
                    await api.post(
                        "/api/tasks",
                        json={"title": "Draft TikTok script", "departmentId": "content"},
                    )
                ).json()

                failed = await err_worker.run_once()
                assert failed is not None
                assert failed.id == t2["id"]
                assert failed.status == "failed"
                assert "Rate limit exceeded" in (failed.error_message or "")
                assert "or-secret-test" not in (failed.error_message or "")

                agent_err = (await api.get("/api/agents/openrouter-bot-01")).json()
                assert agent_err["status"] == "error"


def test_willow_prefix_aliases_for_reverse_proxies(tmp_path: Path) -> None:
    app = create_app(
        _make_settings(tmp_path),
        start_health_monitor=False,
        serve_frontend=False,
    )
    with TestClient(app) as client:
        health = client.get("/willow-api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        snap = client.get("/willow-api/snapshot")
        assert snap.status_code == 200
        assert snap.json()["isSimulated"] is False

        with client.websocket_connect("/willow-ws/office") as ws:
            hello = ws.receive_json()
            assert hello["kind"] == "hello"



