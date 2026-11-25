# AI Office Architecture

## Three-Layer Separation

```text
+-----------------------------------------------------+
| 1. 3D Virtual Office (Three.js / React Three Fiber) |
|    Renders departments, workstations, characters,   |
|    and observable status cues from shared state.    |
+-----------------------------------------------------+
                          |
                          v
+-----------------------------------------------------+
| 2. Management Interface (React + Tailwind CSS)      |
|    Mode switcher, employee inspector, workstation   |
|    details, and activity feed.                      |
+-----------------------------------------------------+
                          |
           OfficeDataSource interface
       (Mock in Phase 1 -> HTTP + WS in Phase 2+)
                          |
                          v
+-----------------------------------------------------+
| 3. Central Backend & Agent Infrastructure (Phase 2+)|
|    FastAPI: Agent Registry, Task Manager, Event     |
|    Manager, Health Monitor, Auth, Storage, Adapters |
+-----------------------------------------------------+
```

## Core Concepts Kept Separate

- **Agent:** Employee identity, role, department, capabilities, workstation assignment, and observable status.
- **Runtime:** Execution engine running the agent (e.g., `simulated`, `hermes`, `python-worker`).
- **Model Provider:** AI model service used by the runtime (e.g., `gemini`, `openrouter`), kept optional and safe to display.
- **Task:** Independent work record with its own lifecycle, timestamps, progress, result reference, and error details. One agent can complete many tasks over time.

## Frontend Design Rules

1. **No runtime secrets in the browser:** API keys and Hermes management endpoints live exclusively in the backend.
2. **Truthful state:** Simulated agents are explicitly marked (`isSimulated: true`) and never presented as live Hermes/Gemini connections.
3. **Isolated input modes:** `management` mode (orbit/pan/zoom camera) and `exploration` mode (walkable player character) are controlled by a single mode switch so controls never conflict.
4. **Render-loop performance:** Continuous 3D animation updates stay inside Three.js `useFrame` loops rather than triggering React re-renders every frame.
