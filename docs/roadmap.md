# AI Office Development Roadmap

Each phase produces a runnable, reviewed deliverable before starting the next phase.

- **Phase 0 — Project Planning & Environment (Current):**
  Repository structure, Git setup, verified frontend dependency stack, documentation, and foundational TypeScript domain contracts.
- **Phase 1 — 3D Office Prototype:**
  Compact stylized low-poly 3D office, 3 workstations, 3 clearly labeled simulated employees (`Researcher 01`, `Developer 01`, `Personal Assistant 01`), Management Mode (orbit/pan/zoom), Exploration Mode (walkable player character), clickable desks/employees, and inspector/activity panels.
- **Phase 2 — Backend & Agent Registry:**
  FastAPI backend, SQLite persistence, Agent Registry and Task endpoints, replacing frontend-only mock data with backend-served records.
- **Phase 3 — Hermes Integration:**
  Read-only Hermes adapter representing the 4 existing researchers truthfully, followed by controlled task submission.
- **Phase 4 — Agent Communication:**
  Real-time event system, WebSockets, heartbeats, stale-agent detection, task history/logs, and independent Python agent adapters.
- **Phase 5 — Advanced Office Features:**
  State-driven character animations, system-health dashboards, error notifications, safe pause/retry/restart controls, and task dispatch from the UI.
- **Phase 6 — Cloud & Expansion:**
  Persistent hosting, secure remote access, additional departments, and real workflows (personal assistant, Whop content clipping, real estate marketing, software dev).
