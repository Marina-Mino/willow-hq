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


@pytest.mark.asyncio
async def test_cachyos_hermes_source_proc_files_secrets_and_hint(tmp_path: Path) -> None:
    """Verify read-only CachyOS Hermes detection: TCP 8642, /proc, CPU delta, config.yaml/journal skipping, persona/skill & hint TTL."""
    import json
    import os
    import socket
    import time
    from app.adapters.hermes_bridge import CachyOSHermesConfig, CachyOSHermesSource

    proc_root = tmp_path / "proc"
    proc_root.mkdir()
    home_dir = tmp_path / "home"
    hermes_dir = home_dir / ".hermes"
    hermes_dir.mkdir(parents=True)

    # 1. Self-bridge process in /proc must NEVER be falsely detected as Hermes Desktop!
    self_proc = proc_root / "4242"
    self_proc.mkdir()
    (self_proc / "comm").write_text("python3\n", encoding="utf-8")
    (self_proc / "cmdline").write_bytes(b"python3\x00-m\x00app.adapters.hermes_bridge\x00")
    (self_proc / "stat").write_text("4242 (python3) S 1 1 1 0 -1 0 0 0 0 0 5 5 0 0\n", encoding="utf-8")

    # Sensitive & private files inside ~/.hermes must NEVER be scanned or treated as activity
    (hermes_dir / ".env").write_text("OPENROUTER_API_KEY=super-secret-value\n", encoding="utf-8")
    (hermes_dir / "config.yaml").write_text("api_key: secret-in-config\nmodel: nous\n", encoding="utf-8")
    (hermes_dir / "oauth_token.json").write_text('{"token":"never-read","persona":"Tech Buddy"}', encoding="utf-8")
    (hermes_dir / "journal.md").write_text("Private Willow journal entry — never read\n", encoding="utf-8")

    config = CachyOSHermesConfig(
        home_dir=home_dir,
        proc_root=proc_root,
        gateway_port=None,
        active_window_sec=15.0,
        hint_ttl_sec=60.0,
    )
    source = CachyOSHermesSource(config)

    # Without Hermes running -> truthfully offline, 0 scanned non-secret files
    diag_offline = source.inspect_diagnostics()
    assert diag_offline["matchedProcesses"] == []
    assert diag_offline["gatewayReachable"] is False
    assert diag_offline["scannedNonSecretFiles"] == 0
    assert diag_offline["observation"]["id"] == "hermes-daily-buddy"
    assert diag_offline["observation"]["workstationId"] == "ws-ceo-pa-01"
    assert diag_offline["observation"]["departmentId"] == "executive"
    assert diag_offline["observation"]["modelProvider"] == "openrouter"
    assert diag_offline["observation"]["modelId"] == "nous"
    assert diag_offline["observation"]["isOnline"] is False
    assert diag_offline["observation"]["status"] == "offline"
    assert diag_offline["observation"]["metadata"]["journalPrivacy"] == "status_only_never_reads_journal"

    # 2. Pure local TCP liveness probe (mirrors real 127.0.0.1:8642 Hermes API server!)
    # Even with empty /proc matches, a live local gateway port truthfully reports online!
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv:
        srv.bind(("127.0.0.1", 0))
        srv.listen(1)
        ephemeral_port = srv.getsockname()[1]

        tcp_source = CachyOSHermesSource(
            CachyOSHermesConfig(
                home_dir=home_dir,
                proc_root=proc_root,
                gateway_host="127.0.0.1",
                gateway_port=ephemeral_port,
            )
        )
        obs_tcp = (await tcp_source.read_agents())[0]
        assert obs_tcp.is_online is True
        assert obs_tcp.status == "idle"
        assert obs_tcp.metadata["gatewayReachable"] is True
        assert obs_tcp.metadata["signalSource"] == "gateway+files"

    # Once TCP server closes -> truthfully offline again!
    obs_tcp_closed = (await tcp_source.read_agents())[0]
    assert obs_tcp_closed.is_online is False
    assert obs_tcp_closed.status == "offline"
    assert obs_tcp_closed.metadata["gatewayReachable"] is False

    # 3. Start a synthetic Hermes Desktop process in /proc (old state file -> idle)
    hermes_proc = proc_root / "7777"
    hermes_proc.mkdir()
    (hermes_proc / "comm").write_text("hermes-desktop\n", encoding="utf-8")
    (hermes_proc / "cmdline").write_bytes(b"/usr/bin/hermes-desktop\x00--gateway\x00willow\x00")
    (hermes_proc / "stat").write_text(
        "7777 (hermes-desktop) S 1 1 1 0 -1 0 0 0 0 0 100 20 0 0\n", encoding="utf-8"
    )

    session_log = hermes_dir / "session.jsonl"
    session_log.write_text('{"event":"boot","persona":"Daily Buddy"}\n', encoding="utf-8")
    old_ts = time.time() - 120.0
    os.utime(session_log, (old_ts, old_ts))

    obs_idle = (await source.read_agents())[0]
    assert obs_idle.is_online is True
    assert obs_idle.status == "idle"
    assert obs_idle.observable_activity == "Daily Buddy · Ready"
    assert obs_idle.metadata["activePersona"] == "Daily Buddy"
    assert obs_idle.metadata["detectedSkill"] is None

    # 4. Fresh local file update with allowlisted persona & skill -> working!
    session_log.write_text(
        '{"event":"skill_run","persona":"Tech Buddy","skill":"web_search"}\n',
        encoding="utf-8",
    )
    obs_working = (await source.read_agents())[0]
    assert obs_working.is_online is True
    assert obs_working.status == "working"
    assert obs_working.observable_activity == "Tech Buddy · web_search"
    assert obs_working.metadata["activePersona"] == "Tech Buddy"
    assert obs_working.metadata["detectedSkill"] == "web_search"

    # 5. Make file old again, bump CPU jiffies delta -> still detects active working via CPU!
    os.utime(session_log, (old_ts, old_ts))
    (hermes_proc / "stat").write_text(
        "7777 (hermes-desktop) R 1 1 1 0 -1 0 0 0 0 0 140 30 0 0\n", encoding="utf-8"
    )
    obs_cpu = (await source.read_agents())[0]
    assert obs_cpu.is_online is True
    assert obs_cpu.status == "working"

    # 6. Fresh status hint file overrides persona/skill/activity cleanly; stale hint is ignored
    hint_file = config.resolved_hint_file()
    hint_file.parent.mkdir(parents=True, exist_ok=True)
    hint_file.write_text(
        json.dumps(
            {
                "status": "working",
                "persona": "Tech Buddy",
                "skill": "web_extract",
                "activity": "Tech Buddy · Extracting web research",
            }
        ),
        encoding="utf-8",
    )
    obs_hint = (await source.read_agents())[0]
    assert obs_hint.status == "working"
    assert obs_hint.observable_activity == "Tech Buddy · Extracting web research"
    assert obs_hint.metadata["signalSource"] == "status_hint"

    # Age hint past TTL -> ignored, falls back to /proc + files (idle since no CPU delta & old file)
    stale_ts = time.time() - 300.0
    os.utime(hint_file, (stale_ts, stale_ts))
    obs_after_stale = (await source.read_agents())[0]
    assert obs_after_stale.is_online is True
    assert obs_after_stale.status == "idle"
    assert obs_after_stale.metadata["signalSource"] == "proc+files"


@pytest.mark.asyncio
async def test_cachyos_hermes_bridge_daily_buddy_e2e_on_ceo_pa_desk(tmp_path: Path) -> None:
    """Verify ReadOnlyHermesBridge seats Daily Buddy at F3 ws-ceo-pa-01 and handles offline/reconnect/404 cleanly."""
    import os
    import shutil
    import time
    from app.adapters.hermes_bridge import (
        CachyOSHermesConfig,
        CachyOSHermesSource,
        ReadOnlyHermesBridge,
    )

    proc_root = tmp_path / "proc"
    proc_root.mkdir()
    home_dir = tmp_path / "home"
    hermes_dir = home_dir / ".hermes"
    hermes_dir.mkdir(parents=True)

    # Start with Hermes Desktop running and idle
    hermes_proc = proc_root / "8888"
    hermes_proc.mkdir()
    (hermes_proc / "comm").write_text("hermes-desktop\n", encoding="utf-8")
    (hermes_proc / "cmdline").write_bytes(b"/usr/bin/hermes-desktop\x00")
    (hermes_proc / "stat").write_text(
        "8888 (hermes-desktop) S 1 1 1 0 -1 0 0 0 0 0 50 10 0 0\n", encoding="utf-8"
    )

    source = CachyOSHermesSource(
        CachyOSHermesConfig(
            home_dir=home_dir,
            proc_root=proc_root,
            gateway_port=None,
            active_window_sec=15.0,
        )
    )

    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with WillowBackendClient(base_url="http://test", transport=transport) as client:
            bridge = ReadOnlyHermesBridge(source, client)

            # Sync 1: Daily Buddy registers at ws-ceo-pa-01 (F3 Executive PA desk)
            assert await bridge.sync_once() == 1
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
                db_agent = (await api.get("/api/agents/hermes-daily-buddy")).json()
                assert db_agent["displayName"] == "Daily Buddy (Hermes)"
                assert db_agent["departmentId"] == "executive"
                assert db_agent["workstationId"] == "ws-ceo-pa-01"
                assert db_agent["runtimeType"] == "hermes"
                assert db_agent["modelProvider"] == "openrouter"
                assert db_agent["modelId"] == "nous"
                assert db_agent["status"] == "idle"
                assert db_agent["connectionState"] == "connected"
                assert db_agent["metadata"]["bridgeMode"] == "read_only"

                # Verify ws-ceo-master is still untouched and Floor 2 desks remain completely empty!
                snap = (await api.get("/api/snapshot")).json()
                ws_by_id = {w["id"]: w["assignedAgentId"] for w in snap["workstations"]}
                assert ws_by_id["ws-ceo-pa-01"] == "hermes-daily-buddy"
                assert ws_by_id["ws-ceo-master"] is None
                assert ws_by_id["ws-research-01"] is None

                # Sync 2: Hermes updates local activity file -> Daily Buddy transitions to working
                (hermes_dir / "activity.log").write_text(
                    "Work Buddy running competitor-news-monitor\n", encoding="utf-8"
                )
                await bridge.sync_once()
                working = (await api.get("/api/agents/hermes-daily-buddy")).json()
                assert working["status"] == "working"
                assert working["observableActivity"] == "Work Buddy · competitor-news-monitor"

                # Sync 3: User closes Hermes Desktop -> truthful offline (and repeated polls don't spam)
                shutil.rmtree(hermes_proc)
                await bridge.sync_once()
                await bridge.sync_once()
                offline = (await api.get("/api/agents/hermes-daily-buddy")).json()
                assert offline["status"] == "offline"
                assert offline["connectionState"] == "disconnected"
                disc_events = (
                    await api.get(
                        "/api/events",
                        params={"agentId": "hermes-daily-buddy", "type": "agent.disconnected"},
                    )
                ).json()
                assert len(disc_events) == 1

                # Sync 4: Delete agent from DB (simulating fresh DB restart), relaunch Hermes -> auto re-registers!
                del_res = await api.delete("/api/agents/hermes-daily-buddy")
                assert del_res.status_code == 200
                hermes_proc.mkdir()
                (hermes_proc / "comm").write_text("hermes-desktop\n", encoding="utf-8")
                (hermes_proc / "cmdline").write_bytes(b"/usr/bin/hermes-desktop\x00")
                (hermes_proc / "stat").write_text(
                    "8888 (hermes-desktop) S 1 1 1 0 -1 0 0 0 0 0 50 10 0 0\n", encoding="utf-8"
                )
                old_ts = time.time() - 120.0
                os.utime(hermes_dir / "activity.log", (old_ts, old_ts))

                await bridge.sync_once()
                recovered = (await api.get("/api/agents/hermes-daily-buddy")).json()
                assert recovered["status"] == "idle"
                assert recovered["connectionState"] == "connected"
                assert recovered["workstationId"] == "ws-ceo-pa-01"


@pytest.mark.asyncio
async def test_legacy_sqlite_db_migrates_approval_columns_safely(tmp_path: Path) -> None:
    """Verify existing pre-2.5 willow.db files upgrade cleanly without losing tasks."""
    import sqlite3

    db_file = tmp_path / "legacy_willow.db"
    conn = sqlite3.connect(db_file)
    conn.executescript(
        """
        CREATE TABLE tasks (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            department_id TEXT,
            required_capabilities_json TEXT NOT NULL DEFAULT '[]',
            assigned_agent_id TEXT,
            status TEXT NOT NULL DEFAULT 'queued',
            priority TEXT NOT NULL DEFAULT 'normal',
            created_at TEXT NOT NULL,
            started_at TEXT,
            completed_at TEXT,
            updated_at TEXT NOT NULL,
            progress_percent INTEGER,
            output_summary TEXT,
            output_detail TEXT,
            error_message TEXT,
            is_simulated INTEGER NOT NULL DEFAULT 0,
            metadata_json TEXT NOT NULL DEFAULT '{}'
        );
        INSERT INTO tasks (id, title, created_at, updated_at)
        VALUES ('task-legacy-1', 'Pre-2.5 existing task', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z');
        """
    )
    conn.commit()
    conn.close()

    settings = _make_settings(tmp_path, db_path=str(db_file))
    app = create_app(settings, start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            legacy = (await api.get("/api/tasks/task-legacy-1")).json()
            assert legacy["title"] == "Pre-2.5 existing task"
            assert legacy["requiresApproval"] is False
            assert legacy["approvalState"] == "not_required"

            gated = (
                await api.post(
                    "/api/tasks",
                    json={"title": "Gated task after migration", "requiresApproval": True},
                )
            ).json()
            assert gated["requiresApproval"] is True
            assert gated["approvalState"] == "pending"


@pytest.mark.asyncio
async def test_controlled_task_approval_guardrails_and_hermes_opt_in_execution(
    tmp_path: Path,
) -> None:
    """Verify CEO approval blocks unapproved claims, and opt-in Hermes executes ONLY approved tasks."""
    import json
    from app.adapters.hermes_bridge import (
        CachyOSHermesConfig,
        HermesAgentObservation,
        HermesSource,
        ReadOnlyHermesBridge,
    )

    class StaticTechBuddySource(HermesSource):
        async def read_agents(self) -> list[HermesAgentObservation]:
            return [
                HermesAgentObservation(
                    external_id="tech-buddy",
                    display_name="Tech Buddy (Hermes)",
                    role="Tech Researcher (Hermes)",
                    department_id="research",
                    workstation_id="ws-research-01",
                    status="idle",
                    observable_activity="Tech Buddy · Ready",
                    is_online=True,
                )
            ]

    called_prompts: list[str] = []

    def _mock_hermes_chat(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content.decode("utf-8"))
        called_prompts.append(body["messages"][0]["content"])
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": "Arch Linux Kernel Summary\n- Latest 6.14 scheduler tweaks look solid."
                        }
                    }
                ]
            },
        )

    exec_cfg = CachyOSHermesConfig(
        external_id="tech-buddy",
        display_name="Tech Buddy (Hermes)",
        role="Tech Researcher (Hermes)",
        department_id="research",
        workstation_id="ws-research-01",
        gateway_host="127.0.0.1",
        gateway_port=8643,
        enable_task_execution=True,
    )

    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with WillowBackendClient(base_url="http://test", transport=transport) as bclient:
            bridge = ReadOnlyHermesBridge(
                StaticTechBuddySource(),
                bclient,
                execution_configs=[exec_cfg],
                hermes_transport=httpx.MockTransport(_mock_hermes_chat),
            )
            await bridge.sync_once()

            async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
                # 1. Task assigned to Hermes ALWAYS requires CEO approval automatically
                t1 = (
                    await api.post(
                        "/api/tasks",
                        json={
                            "title": "Compare CachyOS kernel benchmarks",
                            "assignedAgentId": "hermes-tech-buddy",
                        },
                    )
                ).json()
                assert t1["requiresApproval"] is True
                assert t1["approvalState"] == "pending"

                # Direct claim is rejected with 409 while pending approval
                claim_blocked = await api.post(
                    f"/api/tasks/{t1['id']}/claim",
                    json={"agentId": "hermes-tech-buddy"},
                )
                assert claim_blocked.status_code == 409

                # Bridge sync MUST NOT execute unapproved task (0 calls to local /v1/chat!)
                await bridge.sync_once()
                assert len(called_prompts) == 0
                assert (await api.get(f"/api/tasks/{t1['id']}")).json()["status"] == "queued"

                # 2. CEO explicitly approves -> next sync claims & executes cleanly!
                approved = (
                    await api.post(
                        f"/api/tasks/{t1['id']}/approval",
                        json={"decision": "approve", "approvedBy": "CEO"},
                    )
                ).json()
                assert approved["approvalState"] == "approved"
                assert approved["approvedBy"] == "CEO"

                await bridge.sync_once()
                assert len(called_prompts) == 1
                assert "Compare CachyOS kernel benchmarks" in called_prompts[0]
                done = (await api.get(f"/api/tasks/{t1['id']}")).json()
                assert done["status"] == "completed"
                assert done["outputSummary"] == "Arch Linux Kernel Summary"
                assert "6.14 scheduler" in (done["outputDetail"] or "")

                # 3. CEO rejects a second Hermes task -> immediately cancelled & never run
                t2 = (
                    await api.post(
                        "/api/tasks",
                        json={
                            "title": "Risky draft",
                            "assignedAgentId": "hermes-tech-buddy",
                        },
                    )
                ).json()
                rejected = (
                    await api.post(
                        f"/api/tasks/{t2['id']}/approval",
                        json={"decision": "reject", "approvedBy": "CEO", "note": "Skip for now"},
                    )
                ).json()
                assert rejected["approvalState"] == "rejected"
                assert rejected["status"] == "cancelled"

                # 4. Reassigning an unassigned queued task to Hermes automatically turns on approval gate!
                t3 = (
                    await api.post(
                        "/api/tasks",
                        json={"title": "Unassigned research task", "departmentId": "research"},
                    )
                ).json()
                assert t3["requiresApproval"] is False
                reassigned = (
                    await api.patch(
                        f"/api/tasks/{t3['id']}",
                        json={"assignedAgentId": "hermes-tech-buddy", "updateAssignedAgent": True},
                    )
                ).json()
                assert reassigned["requiresApproval"] is True
                assert reassigned["approvalState"] == "pending"


@pytest.mark.asyncio
async def test_multi_profile_hermes_isolation_and_gui_helper_cpu_filter(tmp_path: Path) -> None:
    """Verify multi-profile Daily Buddy + Tech Buddy isolation and Chromium GUI helper CPU exclusion."""
    import socket
    from app.adapters.hermes_bridge import (
        CachyOSHermesConfig,
        CachyOSHermesSource,
        MultiProfileHermesSource,
        load_hermes_profiles,
    )

    # Confirm shipped hermes_profiles.example.json loads cleanly (only Daily Buddy enabled by default)
    example_profiles = load_hermes_profiles(
        Path(__file__).resolve().parents[1] / "hermes_profiles.example.json"
    )
    assert len(example_profiles) == 1
    assert example_profiles[0].willow_agent_id == "hermes-daily-buddy"
    assert example_profiles[0].enable_task_execution is False

    proc_root = tmp_path / "proc"
    proc_root.mkdir()
    daily_home = tmp_path / "hermes-daily"
    tech_home = tmp_path / "hermes-tech"
    daily_home.mkdir()
    tech_home.mkdir()

    # Electron GUI renderer helper process with huge CPU delta must NOT trigger 'working'
    gui_proc = proc_root / "9910"
    gui_proc.mkdir()
    (gui_proc / "comm").write_text("Hermes\n", encoding="utf-8")
    (gui_proc / "cmdline").write_bytes(b"/opt/Hermes/hermes\x00--type=renderer\x00")
    (gui_proc / "stat").write_text(
        "9910 (Hermes) S 1 1 1 0 -1 0 0 0 0 0 10 5 0 0\n", encoding="utf-8"
    )

    # Bind only Daily Buddy's port; leave Tech Buddy's port closed
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as srv_daily, socket.socket(
        socket.AF_INET, socket.SOCK_STREAM
    ) as srv_unused:
        srv_daily.bind(("127.0.0.1", 0))
        srv_daily.listen(1)
        daily_port = srv_daily.getsockname()[1]

        srv_unused.bind(("127.0.0.1", 0))
        closed_tech_port = srv_unused.getsockname()[1]
        srv_unused.close()

        daily_src = CachyOSHermesSource(
            CachyOSHermesConfig(
                external_id="daily-buddy",
                display_name="Daily Buddy (Hermes)",
                department_id="executive",
                workstation_id="ws-ceo-pa-01",
                gateway_port=daily_port,
                hermes_home=daily_home,
                proc_root=proc_root,
            )
        )
        tech_src = CachyOSHermesSource(
            CachyOSHermesConfig(
                external_id="tech-buddy",
                display_name="Tech Buddy (Hermes)",
                department_id="research",
                workstation_id="ws-research-01",
                gateway_port=closed_tech_port,
                hermes_home=tech_home,
                proc_root=proc_root,
            )
        )
        multi = MultiProfileHermesSource([daily_src, tech_src])

        # First read initializes CPU baseline
        obs1 = await multi.read_agents()
        by_id1 = {o.willow_agent_id: o for o in obs1}
        assert by_id1["hermes-daily-buddy"].is_online is True
        assert by_id1["hermes-daily-buddy"].status == "idle"
        # Secondary profile stays truthfully offline when its own port is closed!
        assert by_id1["hermes-tech-buddy"].is_online is False
        assert by_id1["hermes-tech-buddy"].status == "offline"

        # Huge CPU jump on Electron renderer helper must be ignored -> Daily Buddy stays idle!
        (gui_proc / "stat").write_text(
            "9910 (Hermes) R 1 1 1 0 -1 0 0 0 0 0 900 200 0 0\n", encoding="utf-8"
        )
        obs2 = await multi.read_agents()
        by_id2 = {o.willow_agent_id: o for o in obs2}
        assert by_id2["hermes-daily-buddy"].status == "idle"


@pytest.mark.asyncio
async def test_floor2_team_launcher_validation_and_demo_team_e2e(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Verify team_launcher config validation and concurrent multi-agent Floor 2 task execution."""
    import asyncio
    from app.adapters.team_launcher import (
        Floor2TeamSupervisor,
        default_demo_team,
        load_team_manifest,
        validate_team_specs,
    )

    # 1. Demo team validates cleanly with 0 API keys
    demo_specs = default_demo_team()
    for spec in demo_specs:
        spec.demo_duration_sec = 0.05
        spec.poll_interval_sec = 0.05
        spec.heartbeat_interval_sec = 5.0
    demo_report = validate_team_specs(demo_specs)
    assert demo_report["allReady"] is True
    assert demo_report["enabledCount"] == 3

    # 2. Example real team manifest detects missing GOOGLE_API_KEY without making API calls
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)
    example_specs = load_team_manifest(Path(__file__).resolve().parents[1] / "team.example.json")
    report_missing = validate_team_specs(example_specs)
    assert report_missing["allReady"] is False
    assert report_missing["members"][0]["requiredEnvVar"] == "GOOGLE_API_KEY"

    monkeypatch.setenv("GOOGLE_API_KEY", "test-present-key")
    report_ready = validate_team_specs(example_specs)
    assert report_ready["allReady"] is True

    # 3. Launch 3 concurrent Floor 2 demo specialists and complete tasks across departments!
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        supervisor = Floor2TeamSupervisor(
            demo_specs,
            backend_url="http://test",
            backend_transport=transport,
        )
        runner = asyncio.create_task(supervisor.run_forever(install_signal_handlers=False))
        try:
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
                # Wait for all 3 Floor 2 agents to register onto their department desks
                for _ in range(40):
                    agents = (await api.get("/api/agents")).json()
                    if len(agents) == 3:
                        break
                    await asyncio.sleep(0.05)

                agents = (await api.get("/api/agents")).json()
                by_dept = {a["departmentId"]: a for a in agents}
                assert by_dept["research"]["workstationId"] == "ws-research-01"
                assert by_dept["development"]["workstationId"] == "ws-dev-01"
                assert by_dept["content"]["workstationId"] == "ws-content-01"

                # Dispatch 2 concurrent tasks to research and content
                t_res = (
                    await api.post(
                        "/api/tasks",
                        json={"title": "Research competitor pricing", "departmentId": "research"},
                    )
                ).json()
                t_cnt = (
                    await api.post(
                        "/api/tasks",
                        json={"title": "Draft launch announcement", "departmentId": "content"},
                    )
                ).json()

                for _ in range(60):
                    r1 = (await api.get(f"/api/tasks/{t_res['id']}")).json()
                    r2 = (await api.get(f"/api/tasks/{t_cnt['id']}")).json()
                    if r1["status"] == "completed" and r2["status"] == "completed":
                        break
                    await asyncio.sleep(0.05)

                assert (await api.get(f"/api/tasks/{t_res['id']}")).json()["status"] == "completed"
                assert (await api.get(f"/api/tasks/{t_cnt['id']}")).json()["status"] == "completed"
        finally:
            supervisor.request_stop()
            await asyncio.wait_for(runner, timeout=5.0)

        # Graceful stop disconnects all 3 Floor 2 specialists cleanly
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            after = (await api.get("/api/agents")).json()
            assert all(a["status"] == "offline" for a in after)
            assert all(a["connectionState"] == "disconnected" for a in after)


@pytest.mark.asyncio
async def test_in_process_managed_demo_worker_from_3d_ui(tmp_path: Path) -> None:
    """Verify spawning a local-demo employee from the 3D UI runs live automatically & cleans up on dismiss."""
    import asyncio

    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            # 1. Spawn managed demo employee via standard POST /api/agents (same call the 3D UI makes!)
            reg = await api.post(
                "/api/agents",
                json={
                    "id": "demo-ui-nova",
                    "displayName": "Nova Demo Researcher",
                    "role": "Research Analyst",
                    "departmentId": "research",
                    "modelProvider": "local-demo",
                    "modelId": "demo-v1",
                    "capabilities": ["research"],
                    "metadata": {
                        "managedDemo": True,
                        "stepDelaySec": 0.03,
                        "pollIntervalSec": 0.05,
                    },
                },
            )
            assert reg.status_code == 201
            agent = reg.json()
            assert agent["workstationId"] == "ws-research-01"
            assert "demo-ui-nova" in app.state.demo_pool.active_agent_ids

            # 2. Dispatch a Research task -> managed demo worker claims & completes it with 0 terminal commands!
            created = (
                await api.post(
                    "/api/tasks",
                    json={"title": "Test 3D UI Demo Task", "departmentId": "research"},
                )
            ).json()

            for _ in range(60):
                t = (await api.get(f"/api/tasks/{created['id']}")).json()
                if t["status"] == "completed":
                    break
                await asyncio.sleep(0.05)

            done = (await api.get(f"/api/tasks/{created['id']}")).json()
            assert done["status"] == "completed"
            assert done["assignedAgentId"] == "demo-ui-nova"
            assert "Test 3D UI Demo Task" in (done["outputSummary"] or "")

            # 3. Dismiss employee via DELETE /api/agents/{id} -> stops loop & frees desk!
            removed = await api.delete("/api/agents/demo-ui-nova")
            assert removed.status_code == 200
            assert "demo-ui-nova" not in app.state.demo_pool.active_agent_ids

            snap = (await api.get("/api/snapshot")).json()
            ws_map = {w["id"]: w["assignedAgentId"] for w in snap["workstations"]}
            assert ws_map["ws-research-01"] is None


@pytest.mark.asyncio
async def test_phase5_pause_blocks_claiming_and_retry_requeues_failed_task(tmp_path: Path) -> None:
    """Verify paused employees never claim tasks, empty heartbeats preserve pause, and retry requeues safely."""
    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            reg = await api.post(
                "/api/agents",
                json={
                    "id": "phase5-pause-worker",
                    "displayName": "Pause Test Worker",
                    "role": "Research Analyst",
                    "departmentId": "research",
                },
            )
            assert reg.status_code == 201

            t1 = (
                await api.post(
                    "/api/tasks",
                    json={"title": "Pause & Retry Test", "departmentId": "research"},
                )
            ).json()

            # Pause employee -> heartbeat preserves pause, claim-next returns None!
            paused = await api.patch(
                "/api/agents/phase5-pause-worker/status",
                json={"status": "paused", "observableActivity": "On break (paused)"},
            )
            assert paused.status_code == 200
            assert paused.json()["status"] == "paused"

            hb = await api.post("/api/agents/phase5-pause-worker/heartbeat", json={})
            assert hb.status_code == 200
            assert hb.json()["status"] == "paused"

            blocked_claim = (
                await api.post(
                    "/api/tasks/claim-next",
                    json={"agentId": "phase5-pause-worker", "departmentId": "research"},
                )
            ).json()
            assert blocked_claim["task"] is None

            # Resume employee -> claims task, fails it, then CEO clicks Retry!
            resumed = await api.patch(
                "/api/agents/phase5-pause-worker/status",
                json={"status": "idle", "observableActivity": "Idle"},
            )
            assert resumed.status_code == 200

            claimed = (
                await api.post(
                    "/api/tasks/claim-next",
                    json={"agentId": "phase5-pause-worker", "departmentId": "research"},
                )
            ).json()
            assert claimed["task"]["id"] == t1["id"]

            failed = (
                await api.patch(
                    f"/api/tasks/{t1['id']}",
                    json={"status": "failed", "errorMessage": "Temporary network hiccup"},
                )
            ).json()
            assert failed["status"] == "failed"

            retried = (await api.post(f"/api/tasks/{t1['id']}/retry")).json()
            assert retried["status"] == "queued"
            assert retried["progressPercent"] == 0
            assert retried["errorMessage"] is None
            assert retried["approvalState"] == "not_required"

            # Re-claim & complete cleanly; retrying completed task must return 409
            reclaimed = (
                await api.post(
                    "/api/tasks/claim-next",
                    json={"agentId": "phase5-pause-worker", "departmentId": "research"},
                )
            ).json()
            assert reclaimed["task"]["id"] == t1["id"]
            await api.patch(
                f"/api/tasks/{t1['id']}",
                json={"status": "completed", "progressPercent": 100, "outputSummary": "Done!"},
            )
            retry_done = await api.post(f"/api/tasks/{t1['id']}/retry")
            assert retry_done.status_code == 409

            # Retrying a gated task re-arms CEO approval so it never bypasses approval!
            gated = (
                await api.post(
                    "/api/tasks",
                    json={
                        "title": "Gated Retry Test",
                        "departmentId": "research",
                        "requiresApproval": True,
                    },
                )
            ).json()
            await api.post(
                f"/api/tasks/{gated['id']}/approval",
                json={"decision": "reject", "approvedBy": "CEO"},
            )
            retried_gated = (await api.post(f"/api/tasks/{gated['id']}/retry")).json()
            assert retried_gated["status"] == "queued"
            assert retried_gated["requiresApproval"] is True
            assert retried_gated["approvalState"] == "pending"


@pytest.mark.asyncio
async def test_phase5_health_configured_providers_and_in_game_real_llm_worker(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Verify /api/health reports safe provider booleans (no keys!) & in-game real LLM hiring works end-to-end."""
    import asyncio

    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)

    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
            # 1. Without GOOGLE_API_KEY: /api/health shows gemini=False & hiring managedWorker fails cleanly with 409
            h0 = (await api.get("/api/health")).json()
            assert h0["configuredProviders"]["local-demo"] is True
            assert h0["configuredProviders"]["gemini"] is False
            assert h0["managedWorkers"] == 0

            missing_resp = await api.post(
                "/api/agents",
                json={
                    "displayName": "Aria Gemini Researcher",
                    "role": "Research Analyst",
                    "departmentId": "research",
                    "modelProvider": "gemini",
                    "metadata": {"managedWorker": True},
                },
            )
            assert missing_resp.status_code == 409
            assert missing_resp.json()["code"] == "missing_provider_api_key"
            assert (await api.get("/api/agents")).json() == []

            # 2. Set GOOGLE_API_KEY -> /api/health exposes ONLY True (never the key!), managed Gemini worker runs!
            secret_sentinel = "fake-google-secret-never-leak-999"
            monkeypatch.setenv("GOOGLE_API_KEY", secret_sentinel)

            h1_resp = await api.get("/api/health")
            assert secret_sentinel not in h1_resp.text
            h1 = h1_resp.json()
            assert h1["configuredProviders"]["gemini"] is True

            def _mock_gemini(request: httpx.Request) -> httpx.Response:
                return httpx.Response(
                    200,
                    json={
                        "candidates": [
                            {
                                "content": {
                                    "parts": [
                                        {
                                            "text": "# Q4 Austin Market Note\n\n- Cap rates stabilized around 5.4%."
                                        }
                                    ]
                                }
                            }
                        ],
                        "usageMetadata": {"promptTokenCount": 20, "candidatesTokenCount": 14},
                    },
                )

            app.state.demo_pool.llm_transport = httpx.MockTransport(_mock_gemini)

            reg = await api.post(
                "/api/agents",
                json={
                    "id": "real-ui-aria",
                    "displayName": "Aria Gemini Researcher",
                    "role": "Research Analyst",
                    "departmentId": "research",
                    "modelProvider": "gemini",
                    "capabilities": ["research", "analysis"],
                    "metadata": {"managedWorker": True, "pollIntervalSec": 0.05},
                },
            )
            assert reg.status_code == 201
            assert "real-ui-aria" in app.state.demo_pool.active_agent_ids

            h2 = (await api.get("/api/health")).json()
            assert h2["managedWorkers"] == 1

            task = (
                await api.post(
                    "/api/tasks",
                    json={"title": "Summarize Austin Q4 Cap Rates", "departmentId": "research"},
                )
            ).json()

            for _ in range(60):
                curr = (await api.get(f"/api/tasks/{task['id']}")).json()
                if curr["status"] == "completed":
                    break
                await asyncio.sleep(0.05)

            done = (await api.get(f"/api/tasks/{task['id']}")).json()
            assert done["status"] == "completed"
            assert done["assignedAgentId"] == "real-ui-aria"
            assert "Q4 Austin Market Note" in (done["outputSummary"] or "")
            assert "5.4%" in (done["outputDetail"] or "")


@pytest.mark.asyncio
async def test_phase5_nonblocking_multi_profile_hermes_and_chat_completions_fallback(
    tmp_path: Path,
) -> None:
    """Verify Tech Buddy runs non-blockingly alongside Daily Buddy, preserves working status, and falls back to /v1/chat/completions."""
    import asyncio
    from app.adapters.base import WillowBackendClient
    from app.adapters.hermes_bridge import (
        CachyOSHermesConfig,
        HermesAgentObservation,
        HermesSource,
        ReadOnlyHermesBridge,
    )

    class DualProfileSource(HermesSource):
        async def read_agents(self) -> list[HermesAgentObservation]:
            return [
                HermesAgentObservation(
                    external_id="daily-buddy",
                    display_name="Daily Buddy (Hermes)",
                    role="CEO Personal Assistant (Hermes)",
                    department_id="executive",
                    workstation_id="ws-ceo-pa-01",
                    status="idle",
                    observable_activity="Daily Buddy ready",
                    is_online=True,
                ),
                HermesAgentObservation(
                    external_id="tech-buddy",
                    display_name="Tech Buddy (Hermes)",
                    role="Tech Researcher (Hermes)",
                    department_id="research",
                    workstation_id="ws-research-01",
                    status="idle",
                    observable_activity="Tech Buddy ready",
                    is_online=True,
                ),
            ]

    hit_paths: list[str] = []
    started_evt = asyncio.Event()
    release_evt = asyncio.Event()

    async def _mock_tech_hermes(request: httpx.Request) -> httpx.Response:
        hit_paths.append(request.url.path)
        if request.url.path == "/v1/chat":
            return httpx.Response(404, json={"error": "not found"})
        started_evt.set()
        await release_evt.wait()
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": "Second Hermes Report\n- Non-blocking dispatch succeeded via /v1/chat/completions!"
                        }
                    }
                ]
            },
        )

    tech_cfg = CachyOSHermesConfig(
        external_id="tech-buddy",
        display_name="Tech Buddy (Hermes)",
        role="Tech Researcher (Hermes)",
        department_id="research",
        workstation_id="ws-research-01",
        gateway_host="127.0.0.1",
        gateway_port=8643,
        chat_endpoint_path="/v1/chat",
        enable_task_execution=True,
    )

    app = create_app(_make_settings(tmp_path), start_health_monitor=False)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with WillowBackendClient(base_url="http://test", transport=transport) as bclient:
            bridge = ReadOnlyHermesBridge(
                DualProfileSource(),
                bclient,
                execution_configs=[tech_cfg],
                hermes_transport=httpx.MockTransport(_mock_tech_hermes),
            )
            await bridge.sync_once(wait_for_executions=False)

            async with httpx.AsyncClient(transport=transport, base_url="http://test") as api:
                task = (
                    await api.post(
                        "/api/tasks",
                        json={
                            "title": "Audit CachyOS Vulkan drivers",
                            "assignedAgentId": "hermes-tech-buddy",
                        },
                    )
                ).json()
                assert task["requiresApproval"] is True
                await api.post(
                    f"/api/tasks/{task['id']}/approval",
                    json={"decision": "approve", "approvedBy": "CEO"},
                )

                # Non-blocking sync starts Tech Buddy in background without blocking!
                await bridge.sync_once(wait_for_executions=False)
                await asyncio.wait_for(started_evt.wait(), timeout=2.0)

                # Another sync heartbeat runs while Tech Buddy is still executing -> Daily Buddy stays idle, Tech Buddy stays WORKING!
                await bridge.sync_once(wait_for_executions=False)
                daily_agent = (await api.get("/api/agents/hermes-daily-buddy")).json()
                tech_agent = (await api.get("/api/agents/hermes-tech-buddy")).json()
                assert daily_agent["status"] == "idle"
                assert tech_agent["status"] == "working"

                # Release Tech Buddy -> completes via fallback /v1/chat/completions!
                release_evt.set()
                await bridge.await_executions()

                assert hit_paths == ["/v1/chat", "/v1/chat/completions"]
                done = (await api.get(f"/api/tasks/{task['id']}")).json()
                assert done["status"] == "completed"
                assert done["outputSummary"] == "Second Hermes Report"
                assert done["metadata"]["endpoint"].endswith("/v1/chat/completions")
