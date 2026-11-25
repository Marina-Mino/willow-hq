# AI Office

A cozy, stylized low-poly 3D virtual office and multi-agent AI operations platform.

## Project Status

- **Current Phase:** Phase 0 — Project planning, architecture, and environment setup.
- **Next Milestone:** Phase 1 — Interactive 3D Office Prototype with three clearly labeled simulated employees, Management Mode, and Exploration Mode.

## Repository Structure

```text
ai-office/
├── frontend/          # React + TypeScript + Vite + Three.js (R3F) + Tailwind CSS
│   └── src/
│       ├── agents/    # Shared domain types (Agent, Task, Department, Events)
│       ├── components/# Reusable UI components
│       ├── dashboard/ # Management HUD, inspector panels, activity feed
│       ├── hooks/     # Custom React hooks
│       ├── office/    # 3D scene modules (scenes, characters, furniture, departments)
│       └── services/  # Data source contracts (mock now, HTTP/WS backend later)
├── backend/           # Planned FastAPI backend (introduced in Phase 2)
└── docs/              # Project brief, architecture, art direction, and roadmap
```

## Quick Start (Frontend)

```bash
cd frontend
npm install
npm run dev
```

### Verification Commands

```bash
cd frontend
npm run typecheck   # TypeScript strict check
npm run build       # Production Vite bundle check
```

## Documentation

- [Project Brief](docs/project-brief.md)
- [Architecture Overview](docs/architecture.md)
- [Art Direction](docs/art-direction.md)
- [Development Roadmap](docs/roadmap.md)
