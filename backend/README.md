# AI Office Backend (Phase 2+)

This directory is reserved for the central **FastAPI** backend introduced in **Phase 2**.

Planned responsibilities:
- **Agent Registry:** Store and serve registered agents (identity, role, department, runtime, model provider, capabilities, workstation).
- **Task Manager:** Track tasks separately from agents with status, priority, timestamps, progress, and outputs.
- **Event Manager & WebSockets:** Stream real-time `agent.*` and `task.*` events to the 3D frontend.
- **Health Monitor:** Track heartbeats, stale-agent detection, and connection state.
- **Adapters:** Integrate Hermes (Phase 3) and independent Python workers (Phase 4) while keeping all provider credentials and management endpoints off the frontend.
