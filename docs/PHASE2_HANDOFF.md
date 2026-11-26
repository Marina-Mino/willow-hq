# Willow Headquarters (AI Office) — Phase 2 Handoff & Engineering Memory

> **Purpose:** Complete, self-contained project memory and Phase 2 blueprint so a new chat/agent can resume seamlessly with minimal token usage and zero regressions to Phase 1.

---

## 1. Current Project State (Phase 1 Completed)

- **Repository Path:** `ai-office/` (branch `main`, Phase 1 finished at commit `8f57dca`)
- **Frontend Stack:** React 19, TypeScript 5.7, Vite 6.4, Tailwind CSS v4, Three.js 0.172, `@react-three/fiber` v9, `@react-three/drei` v10, Zustand 5, `lucide-react`
- **Backend Folder:** `backend/` (currently contains `backend/README.md`, reserved for Phase 2 Python + FastAPI + SQLite)
- **Commands (`frontend/`):**
  - Typecheck: `npm run typecheck` (`tsc -b --noEmit`)
  - Production build: `npm run build` (`tsc -b && vite build`)
  - Dev server: `npm run dev -- --host 0.0.0.0 --port 5173`

### What Is Completed & Verified in Phase 1
1. **3-Storey Synty POLYGON 3D Willow Headquarters (`frontend/src/office/`):**
   - **Floor 1 (Ground):** Entrance Plaza, Reception (open-back desk + Willow Receptionist), Central Lobby, Main Conference, Meeting A/B, Cafeteria & Kitchen, Restrooms, Utility, East & South Landscaped Gardens + Patio.
   - **Floor 2 (Operations — Reserved for Real AI Agents):** 7 empty expandable department rooms (`research`, `development`, `content`, `marketing`, `admin`, `operations`, `expansion`) + Floor 2 Break Hub — **84 open agent slots** with starter desks ready for registered AI agents to spawn automatically.
   - **Floor 3 (Executive):** CEO Master Executive Office (180°-rotated executive desk, sittable!), PA Suite (`agent-pa-01`), Executive Lounge, Boardroom, Sky Terrace.
   - **Vertical Circulation:** Working 18-step switchback stairs (`F1 → F2 → F3`, unobstructed) and animated 3-storey panoramic glass elevator.
   - **`All` View:** All 3 furnished storeys render simultaneously inside the glass facade; single-floor views (`F1`, `F2`, `F3`) cull non-active interiors for smooth performance.
2. **Atmosphere & Characters:**
   - Warm Golden Sunset lighting with piercing window sunbeams, brighter interior lamps/sconces, and `Sunset` / `Day` toggle (`GoldenSunsetAtmosphere.tsx`).
   - Faceted Synty POLYGON humanoid characters (`StylizedCharacter.tsx`, `polygonMeshBuilder.ts`) with expressive faces, clean female/male torsos, and 12 animations (`typing`, `waving`, `laughing`, `celebrating`, `break`, `talking`, `thinking`, `confused`, `frustrated`, `tired`, `walking`, `sitting`).
   - **Explorer Avatar (`PlayerAvatar.tsx`):** Formal pastel-pink **Girl-Boss CEO** (`CEO_PLAYER_APPEARANCE`), 360° click-and-drag POV orbit, scroll zoom, camera-relative WASD walking, `F` / click chair to sit at any seat (including CEO Executive Desk), `G` to wave.
   - **Autonomous Simulated Staff (`officeSimulation.ts`):** 5 clearly labeled simulated HQ staff (`Willow Receptionist`, `Personal Assistant`, and 3 roaming hosts Alex/Maya/Sam moving across hallways, cafeteria, garden, break hub, and lounge — never occupying Floor 2's 7 department rooms).
3. **Adopt-Me-Inspired Cozy Game UI (`frontend/src/dashboard/` & `frontend/src/index.css`):**
   - Top bar (`WILLOW HQ` + `SIM` badge, floor pills `All / F1 / F2 / F3`, staff/slots ribbon).
   - Right-side collapsible menu (`SideMenu.tsx`): bubblegum-pink vertical chevron hide/show tab + 4-button utility column (**Volume Changer**, **Office Ambience**, **Room Stickers**, **Glass Elevator**) + 2×2 glossy sticker tiles (`PLACES`, `STAFF`, `EXPLORE/MANAGE`, `SUNSET/DAY`).
   - Anti-annoyance inspector (`InspectorPanel.tsx`): clicking a room/desk/agent opens only a compact floating mini-pill at bottom-center; clicking `Details` expands the full Adopt-Me card with tilted candy backing.
4. **Audio & Sound Effects (`frontend/public/sfx/`, `sfxEngine.ts`, `ambientAudio.ts`):**
   - 5 normalized real MP3 clips (`-0.3` to `-1.3 dB` peak) extracted from the user's Google Drive references: `ui-click.mp3`, `ui-pop-open.mp3`, `ui-pop-close.mp3`, `ui-whoosh.mp3`, `char-hi.mp3`.
   - Hybrid `OfficeSfxEngine` with `DynamicsCompressorNode` limiter, `sfxVolume` (`0–100%`, default `85%`), Adopt-Me **VOLUME** popover (`SFX` + `Ambience` sliders), feather-light surface-aware footsteps (`wood`/`stone`/`garden`), chair sit/stand, glass elevator call & DING-DONG arrival, character emotes, and **camera-distance-attenuated mechanical keyboard typing** whenever any visible staff member or seated CEO is typing (`activeAnim === 'typing'`).

---

## 2. User Preferences & Non-Negotiable Rules (Do NOT Regress!)

1. **Girl-Boss CEO Avatar:** The user is female; keep the Explorer player avatar in her formal light-pink attire (`CEO_PLAYER_APPEARANCE`) and keep the CEO Executive Desk rotated 180° and sittable.
2. **Adopt-Me Cozy Game Aesthetic:** All new Phase 2 UI (Register Agent modal, Create Task modal, Task Detail/Output viewer, Health/Status badges) MUST match the existing cute Adopt-Me design system in `frontend/src/index.css` (`.game-panel`, `.game-backing`, `.game-btn-*`, `.game-slider`, Fredoka/Nunito rounded fonts, compact click popups). Avoid dark/generic vibe-coded admin tables.
3. **Audio Guardrails:**
   - `"Hi!"` (`playCharacterHi`) MUST ONLY play when pressing **`G`** (non-repeating) or clicking the **`Wave`** emote — NEVER on proximity walking or clicking a character.
   - Keep footsteps feather-light and keep work typing sounds active whenever real or simulated agents are in `'typing'` (`working`) state.
4. **Truthful Status & Empty Floor 2:**
   - Keep Floor 2's 7 department rooms empty of fake/simulated workers; real registered agents spawn into their assigned department/workstation.
   - Always distinguish simulated items (`isSimulated: true`, amber `SIM` badge) from live backend agents (`isSimulated: false`, green/live connection indicator). Never fake a connected status when an agent is disconnected or stale.
5. **Security Boundary:** Never put API keys (Gemini, OpenAI, Anthropic, OpenRouter, Hermes tokens) or management secrets in the frontend. All credentials stay in backend/worker `.env` files.
6. **Incremental Delivery:** Build, verify (`typecheck`, `build`, backend tests, headless Chrome QA with `0` console/runtime errors), and commit cleanly after each milestone.

---

## 3. Codebase File Map (Key Touchpoints for Phase 2)

```text
ai-office/
├── backend/
│   └── README.md                         # FastAPI + SQLite backend goes here!
├── docs/
│   ├── PHASE2_HANDOFF.md                 # This handoff document
│   ├── roadmap.md                        # Phases 0-6 overview
│   ├── architecture.md                   # High-level system architecture
│   └── willow-hq-architecture.md         # 3D HQ blueprint & coordinate specs
└── frontend/
    ├── public/sfx/                       # 5 normalized MP3 clips (ui-* + char-hi.mp3)
    └── src/
        ├── App.tsx                       # Root app, warmUp audio, Escape handler, HUD layers
        ├── index.css                     # Adopt-Me design tokens (.game-panel, .game-btn, .game-slider)
        ├── agents/types.ts               # STABLE Phase 2 domain contracts (Agent, Task, OfficeEvent, OfficeSnapshot)
        ├── services/
        │   ├── dataSource.ts             # OfficeDataSource interface (swap simulated -> ApiOfficeDataSource!)
        │   └── simulatedDataSource.ts    # Phase 1 fixture data (5 simulated HQ staff + rooms/workstations)
        ├── hooks/useOfficeStore.ts       # Central Zustand store (agents, tasks, events, UI state, SFX hooks)
        ├── dashboard/
        │   ├── TopBar.tsx                # Brand sticker, floor selector, Staff/Slots pill
        │   ├── SideMenu.tsx              # Pink chevron tab, Volume Changer popover, 2x2 sticker tiles
        │   ├── PlacesModal.tsx           # Quick-jump room picker
        │   ├── ActivityPanel.tsx         # Staff roster + Activity Feed modal
        │   ├── InspectorPanel.tsx        # Compact bottom pill + expandable Details card (Room/Agent/Desk)
        │   └── ControlsHint.tsx          # Explore action pills (Sit, Interact, Elevator)
        └── office/
            ├── blueprint/                # rooms.ts, workstations.ts, seating.ts, navigation.ts, wallBuilder.ts
            ├── characters/               # OfficeCharactersLayer.tsx, PlayerAvatar.tsx, StylizedCharacter.tsx, characterTypes.ts
            ├── simulation/               # officeSimulation.ts, sfxEngine.ts, ambientAudio.ts
            ├── floors/                   # Ground/Second/ThirdFloorInterior.tsx, GardenArea.tsx
            ├── furniture/                # FurnitureKit.tsx, PolygonProps.tsx, InteractiveSeatsLayer.tsx
            ├── atmosphere/               # GoldenSunsetAtmosphere.tsx
            └── scenes/OfficeScene.tsx    # R3F Canvas, camera controller, lighting, floors, characters
```

### Existing Frontend-to-Backend Integration Seam (Already Built!)
- **`frontend/src/services/dataSource.ts`:**
  ```ts
  export interface OfficeDataSource {
    readonly mode: 'simulated' | 'backend';
    getSnapshot(): Promise<OfficeSnapshot>;
    subscribe(onEvent: (event: OfficeEvent) => void): () => void;
  }
  ```
- **Standardized `AgentStatus` (`frontend/src/agents/types.ts`):** `'idle' | 'working' | 'waiting' | 'blocked' | 'paused' | 'error' | 'offline'`
- **Standardized `RuntimeType`:** `'simulated' | 'hermes' | 'python-worker' | 'custom'`
- **Standardized `TaskStatus`:** `'queued' | 'in_progress' | 'completed' | 'failed' | 'cancelled'`
- **Standardized `OfficeEventType`:** `agent.registered`, `agent.status_changed`, `agent.heartbeat`, `agent.disconnected`, `agent.reconnected`, `task.created`, `task.assigned`, `task.started`, `task.progress`, `task.completed`, `task.failed`.
- **Floor 2 Department IDs (`rooms.ts` / `workstations.ts`):** `research`, `development`, `content`, `marketing`, `admin`, `operations`, `expansion`.
- **Important Note on `useOfficeStore.ts`:** Right now `applyEvent` only updates `lastHeartbeatAt` on `agent.heartbeat` and prepends `recentEvents`. In Phase 2, extend `applyEvent` to handle `agent.registered`, `agent.status_changed`, `agent.disconnected`, `agent.reconnected`, and all `task.*` events so real-time WebSocket messages immediately spawn/update agents, desks, and tasks in 3D!

---

## 4. User's Real AI Ecosystem & Integration Plan

The user wants multiple real AI agents working across Willow HQ's departments:
1. **Hermes Agent (running on the user's old laptop):**
   - Connects over home LAN or private Tailscale tunnel to Willow's FastAPI backend.
   - **Rule:** Inspect the user's real Hermes installation first → build a **read-only Hermes Bridge adapter** that truthfully reports existing Hermes agents & their real states (`working` / `idle` / `offline`) → later enable controlled task submission.
2. **Gemini (Google AI) / ChatGPT (OpenAI) / Claude (Anthropic) / OpenRouter:**
   - Dedicated background AI employees run as **modular Python Worker Adapters** powered by official APIs (`GOOGLE_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or unified `OPENROUTER_API_KEY` stored only in `.env`).
   - Consumer web apps (`chatgpt.com`, `claude.ai`) are NOT scraped or automated; optional local CLI hooks (e.g., Claude Code / Gemini CLI / Codex CLI status pings) can report live coding activity to a Development desk!
3. **Simulated HQ Staff Coexistence:**
   - Keep the 5 cozy Ground/Executive HQ staff (`Willow Receptionist`, `Personal Assistant`, and 3 roaming hosts, clearly flagged `isSimulated: true`) optional/coexisting with real registered Floor 2 AI employees (`isSimulated: false`).

---

## 5. Step-by-Step Phase 2 Implementation Roadmap

Proceed strictly **one milestone at a time**, testing each step before moving to the next:

### Milestone 2.1 — Python + FastAPI + SQLite Backend Foundation (`backend/`)
- Recommended layout:
  ```text
  backend/
  ├── pyproject.toml / requirements.txt   # fastapi, uvicorn[standard], sqlalchemy/aiosqlite or sqlite3, pydantic, httpx, python-dotenv
  ├── .env.example                        # PORT=8000, DB_PATH=./willow.db, HEARTBEAT_TIMEOUT_SEC=45, CORS_ORIGINS=...
  └── app/
      ├── main.py                         # FastAPI app, CORS, lifespan (init DB + Health Monitor loop)
      ├── db.py                           # SQLite schema & queries (agents, tasks, events, workstation_assignments)
      ├── models.py                       # Pydantic schemas mirroring frontend/src/agents/types.ts (camelCase JSON!)
      ├── managers/
      │   ├── agent_registry.py           # Register/update/heartbeat/assign workstation on Floor 2
      │   ├── task_manager.py             # Create, assign, claim, update progress, complete/fail tasks
      │   ├── event_manager.py            # Persist events + broadcast to connected WebSocket clients
      │   └── health_monitor.py           # Async background task marking stale agents offline & emitting agent.disconnected
      ├── routes/
      │   ├── office.py                   # GET /api/snapshot, GET /api/health
      │   ├── agents.py                   # GET/POST /api/agents, PATCH /api/agents/{id}/status, POST /api/agents/{id}/heartbeat
      │   ├── tasks.py                    # GET/POST /api/tasks, PATCH /api/tasks/{id}, POST /api/tasks/{id}/claim
      │   └── ws.py                       # WS /ws/office (real-time event stream + keepalive)
      └── adapters/
          ├── base.py                     # BaseAgentAdapter protocol
          ├── simulated_worker.py         # Demo worker script to test live registration, tasks, typing & disconnect!
          ├── llm_worker.py               # Modular API worker (Gemini / OpenAI / Anthropic / OpenRouter)
          └── hermes_bridge.py            # Read-only Hermes adapter (built in Milestone 2.4 after inspecting laptop!)
  ```
- **Schema Parity Tip:** Emit camelCase JSON keys matching `frontend/src/agents/types.ts` (`displayName`, `departmentId`, `workstationId`, `runtimeType`, `modelProvider`, `currentTaskId`, `lastHeartbeatAt`, `connectionState`, `isSimulated`, etc.) so zero translation hacks are needed in TypeScript.
- Seed default HQ metadata (or let frontend merge blueprint rooms/workstations with backend workstation assignments + registered agents).

### Milestone 2.2 — Connect 3D Willow HQ Frontend to Backend (`ApiOfficeDataSource`)
- Create `frontend/src/services/apiDataSource.ts` implementing `OfficeDataSource` (`GET /api/snapshot` + reconnecting `WebSocket /ws/office`, plus mutations: `registerAgent`, `createTask`, `assignTask`, `cancelTask`).
- Add graceful fallback to `SimulatedOfficeDataSource` (with clear UI banner/badge showing `LIVE BACKEND` vs `OFFLINE / SIMULATED`).
- Upgrade `useOfficeStore.ts` `applyEvent` to handle all live `agent.*` and `task.*` events cleanly so newly registered Floor 2 agents spawn immediately at desks, start typing (`working` → keyboard audio!), cheer (`completed`), or show error (`failed`).
- Upgrade `OfficeCharactersLayer.tsx` & `officeSimulation.ts` so real agents (`isSimulated: false`) strictly obey their backend `status` (`working` → `'typing'`, `idle` → `'sitting'`, `waiting` → `'thinking'`, `error` → `'frustrated'`, `offline` → dimmed/paused badge) instead of fake cycles.
- Add Adopt-Me-styled **Tasks & Dispatch** UI (either a new tab inside `ActivityPanel` or a cute `TASKS` tile/modal) to create tasks, assign them to agents, and view real task outputs & error logs.

### Milestone 2.3 — End-to-End Test with Simulated Worker + First Real AI Worker
- Run `backend/app/adapters/simulated_worker.py` against FastAPI:
  1. Registers a worker into Floor 2 Research/Development → verify 3D avatar spawns at open desk!
  2. Submit task from Willow HQ UI → worker claims it → avatar switches to `working` (green badge + desk typing audio!) → streams progress → completes task with output summary!
  3. Stop worker process (`Ctrl+C`) → verify Health Monitor detects stale heartbeat and transitions avatar to `offline` / `disconnected` truthfully!
- Then test `llm_worker.py` with the user's chosen API provider (Gemini / OpenAI / Claude / OpenRouter) via `.env`.

### Milestone 2.4 — Inspect Old Laptop's Hermes & Build Read-Only Bridge
- Ask the user for details of their Hermes setup on the old laptop (OS, directory layout, CLI/HTTP/process/log files, whether both machines are on home LAN or Tailscale).
- Build read-only `hermes_bridge.py` that polls/watches Hermes safely without altering Hermes behavior, registering the real Hermes agents into Floor 2 with accurate live status & heartbeats.

### Milestone 2.5 — Controlled Task Submission & Multi-Agent Expansion
- Enable opt-in task submission to Hermes (with explicit confirmation/approval guardrails).
- Spin up specialized Floor 2 bots across Research, Development, Content, and Marketing using Gemini, Claude, ChatGPT/OpenAI, and Hermes side by side!

---

## 6. Copy-Paste Starter Prompt for a New Phase 2 Chat

> **Before starting a new chat:** Push this repo (`ai-office/`) to GitHub and connect the new chat to that GitHub repo (each Antigravity chat runs on its own isolated VM — files are NOT shared across chats unless synced via GitHub or uploaded!).

Paste this as your first message in the new chat:

```text
We are continuing Willow Headquarters (AI Office) in Phase 2.
Read docs/PHASE2_HANDOFF.md first — it has the complete Phase 1 summary, non-negotiable UI/audio/design rules, file map, and our incremental Phase 2 roadmap.

Let's start with Milestone 2.1: building the Python + FastAPI + SQLite backend foundation in backend/ (Agent Registry, Task Manager, Event Manager, Health Monitor, and WebSocket /ws/office), keeping everything modular for Hermes (on my old laptop) plus Gemini, ChatGPT, and Claude workers. Confirm the schema and begin Milestone 2.1 cleanly.
```
