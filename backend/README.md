# Willow Headquarters Backend (Phase 2 — FastAPI + SQLite)

Central **Agent Registry**, **Task Manager**, **Event Manager**, **Health Monitor**, and real-time **`/ws/office`** WebSocket hub for Willow Headquarters (AI Office).

Designed for strict schema parity with `frontend/src/agents/types.ts` (camelCase JSON) and clean modularity for **Hermes** (remote old laptop over LAN/Tailscale) plus **Gemini**, **OpenAI (ChatGPT)**, **Anthropic (Claude)**, and **OpenRouter** Python workers.

---

## Quick Start

```bash
cd backend
cp .env.example .env

# Create virtual environment and install dependencies
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Start the FastAPI server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### Running Tests

```bash
cd backend
.venv/bin/pytest -v
```

---

## SQLite Schema (`willow.db`)

WAL mode and foreign keys are enabled on startup:

1. **`agents`** — Registered AI employees (`id`, `display_name`, `role`, `description`, `department_id`, `workstation_id` UNIQUE, `runtime_type`, `model_provider`, `model_id`, `capabilities_json`, `status`, `observable_activity`, `current_task_id`, `last_heartbeat_at`, `connection_state`, `is_simulated`, `metadata_json`, `created_at`, `updated_at`).
2. **`workstation_assignments`** — All 19 canonical Willow HQ starter desks seeded idempotently from the Phase 1 3D blueprint (`workstation_id`, `label`, `floor`, `room_id`, `department_id`, `kind`, `pos_x/y/z`, `rotation_y`, `auto_assignable`, `assigned_agent_id` UNIQUE, `assigned_at`). The 16 Floor 2 starter desks auto-assign cleanly in blueprint order; `ws-ceo-master` is protected for the CEO player.
3. **`tasks`** — Independent task records (`id`, `title`, `description`, `department_id`, `required_capabilities_json`, `assigned_agent_id`, `status`, `priority`, `created_at`, `started_at`, `completed_at`, `updated_at`, `progress_percent`, `output_summary`, `output_detail`, `error_message`, `is_simulated`, `metadata_json`).
4. **`events`** — Persistent `OfficeEvent` audit log (`id`, `type`, `timestamp`, `agent_id`, `task_id`, `summary`, `is_simulated`, `payload_json`) broadcast immediately to `/ws/office`.

---

## REST & WebSocket Endpoints

| Group | Method & Path | Purpose |
|---|---|---|
| Office | `GET /api/health` | Service health, DB check, WebSocket client count, live stats |
| | `GET /api/snapshot` | Full camelCase `OfficeSnapshot` (`departments`, `workstations`, `agents`, `tasks`, `recentEvents`, `stats`) |
| | `GET /api/workstations` | List workstations (`?departmentId=&availableOnly=true`) |
| | `GET /api/events` | Recent event log (`?limit=50&agentId=&taskId=&type=`) |
| Agents | `GET /api/agents` | List agents (`?departmentId=&status=&runtimeType=&connectionState=`) |
| | `POST /api/agents` | Register or idempotently re-register an agent (auto-assigns open Floor 2 desk) |
| | `GET /api/agents/{id}` | Inspect single agent |
| | `PATCH /api/agents/{id}/status` | Update status, observable activity, `currentTaskId`, metadata |
| | `POST /api/agents/{id}/heartbeat` | Record heartbeat & auto-reconnect disconnected agents |
| | `PATCH /api/agents/{id}/workstation` | Move / assign / clear an agent's workstation |
| | `POST /api/agents/{id}/disconnect` | Gracefully mark an agent `offline` / `disconnected` |
| | `DELETE /api/agents/{id}` | Unregister agent and release its workstation |
| Tasks | `GET /api/tasks` | List tasks (`?status=&assignedAgentId=&departmentId=&limit=100`) |
| | `POST /api/tasks` | Create queued task (direct agent assignment or department/capability routing) |
| | `GET /api/tasks/{id}` | Inspect task including `outputSummary`, `outputDetail`, `errorMessage` |
| | `PATCH /api/tasks/{id}` | Assign, start, report progress, complete, fail, or cancel task |
| | `POST /api/tasks/{id}/claim` | Atomically claim a specific queued task |
| | `POST /api/tasks/claim-next` | Atomically claim highest-priority matching queued task for a worker |
| Realtime | `WS /ws/office` | Live event stream (`hello`, `event`, bidirectional `ping`/`pong` keepalive) |

---

## Running Modular Workers

All API keys (`GOOGLE_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENROUTER_API_KEY`, `WILLOW_API_KEY`) stay strictly in `backend/.env` and are never exposed to the browser frontend.

```bash
# Local verification worker (no external LLM key required)
python -m app.adapters.simulated_worker --department research --name "Willow Demo Worker"

# Test HealthMonitor stale-heartbeat detection (skips graceful disconnect on Ctrl+C)
python -m app.adapters.simulated_worker --department development --name "Clara Dev Bot" --no-graceful-disconnect

# Preflight smoke-test your chosen AI provider key + backend connectivity
python -m app.adapters.llm_worker --provider gemini --smoke-test

# Modular AI employees (Gemini / ChatGPT / Claude / OpenRouter)
python -m app.adapters.llm_worker --provider gemini --department research --name "Nova Researcher"
python -m app.adapters.llm_worker --provider openai --department marketing --name "Atlas Marketer"
python -m app.adapters.llm_worker --provider anthropic --department development --name "Clara Dev"
python -m app.adapters.llm_worker --provider openrouter --model anthropic/claude-3.7-sonnet --department content
# Read-Only Hermes Bridge for CachyOS Linux ("Daily Buddy" on F3 CEO PA desk, 0 LLM API quota)
python -m app.adapters.hermes_bridge --inspect
python -m app.adapters.hermes_bridge --backend-url http://127.0.0.1:8000
```

For full CachyOS Linux + Tailscale setup (including the one-command `./backend/scripts/start_willow_hq.sh` launcher and `systemd --user` auto-start), see `docs/HERMES_CACHYOS_BRIDGE.md`.

