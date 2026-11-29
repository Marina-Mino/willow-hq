# Willow Headquarters (AI Office)

A cozy, stylized low-poly 3D virtual headquarters and multi-agent AI operations platform.

## Project Status

- **Phase 1 — 3D Willow Headquarters (Completed):** 3-storey Synty POLYGON 3D HQ, golden sunset atmosphere, Girl-Boss CEO Explorer avatar, cozy Adopt-Me UI & SFX, interactive sitting & glass elevator, and 7 empty Floor 2 department rooms (84 agent slots).
- **Phase 2–4 — Backend, Hermes Bridge & Multi-Agent Teams (Completed):** Python + FastAPI + SQLite unified server (`backend/`), live WebSockets (`/ws/office`), Read-Only & Multi-Profile CachyOS Hermes Bridge (`Daily Buddy` + optional `Tech Buddy` with CEO Approval Gate), Floor 2 Team Launcher (`team_launcher.py`), and 24/7 `systemd --user` services.
- **Phase 5 — Cozy UI Power Features & In-Game Real AI Hiring (Completed):** 1-click in-game Free Demo & `.env`-backed Real AI employees (`Gemini`, `OpenRouter`, `OpenAI`, `Anthropic`), clickable `LIVE` → **HQ Health & Providers** card, Adopt-Me floating notifications (`ToastStack`), Pause/Resume employees, 1-click Task Retry, and Copy / Download (`.md`) deliverable export.

## Repository Structure

```text
willow-hq/
├── backend/           # FastAPI + SQLite backend, HealthMonitor, /ws/office, modular adapters
│   ├── app/
│   │   ├── managers/  # AgentRegistry, TaskManager, EventManager, HealthMonitor
│   │   ├── routes/    # /api/health, /api/snapshot, /api/agents, /api/tasks, /ws/office
│   │   └── adapters/  # BaseAgentAdapter, DemoTestWorker, LLMAgentWorker, ReadOnlyHermesBridge
│   └── tests/         # Pytest integration & concurrency suite
├── frontend/          # React 19 + TypeScript + Vite + Three.js (R3F) + Tailwind CSS v4
│   └── src/
│       ├── agents/    # Shared domain types (Agent, Task, Department, Events)
│       ├── dashboard/ # Adopt-Me HUD: TopBar, SideMenu, Places, Staff & AI, Tasks & Dispatch, Inspector
│       ├── hooks/     # Zustand store (useOfficeStore)
│       ├── office/    # 3D HQ scene, characters, simulation, audio
│       └── services/  # OfficeDataSource (ApiOfficeDataSource + SimulatedOfficeDataSource fallback)
└── docs/              # Phase 2 handoff, architecture, blueprint, art direction, and roadmap
```

## Quick Start

### 1. Start the Backend (FastAPI + SQLite)

```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Start the 3D Frontend

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

### 3. Run a Local Demo Worker (No API Key Required)

```bash
cd backend
source .venv/bin/activate
python -m app.adapters.simulated_worker --department research --name "Willow Demo Worker"
```

### Verification Commands

```bash
# Backend tests
cd backend && .venv/bin/pytest -v

# Frontend typecheck & production build
cd frontend && npm run typecheck && npm run build
```

## Documentation

- [CachyOS Hermes Bridge Guide](docs/HERMES_CACHYOS_BRIDGE.md)
- [24/7 Auto-Start, Floor 2 AI Hiring & Multi-Profile Hermes Guide](docs/MILESTONE_2_5_GUIDE.md)
- [Phase 2 Handoff & Engineering Memory](docs/PHASE2_HANDOFF.md)
- [Backend Documentation](backend/README.md)
- [Architecture Overview](docs/architecture.md)
- [Development Roadmap](docs/roadmap.md)
