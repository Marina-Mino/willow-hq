# Milestone 2.5 — 24/7 CachyOS Auto-Start, Floor 2 AI Team Launcher & Controlled Task Approval

This guide covers all three Milestone 2.5 capabilities on your **CachyOS Linux laptop**:

1. **24/7 Auto-Start (`systemd --user`)** for Willow HQ + Daily Buddy
2. **Floor 2 Multi-Agent Team Launcher** (`team_launcher.py` + `team.json`)
3. **Controlled Task Approval & Multi-Profile Hermes Readiness** (ready for future **Tech Buddy**)

---

## 1. 24/7 CachyOS Auto-Start (`systemd --user`)

Unit templates live in `backend/scripts/`:
- `willow-hq.service.example` — unified FastAPI + 3D Office server on port `8000`
- `willow-hermes-bridge.service.example` — Read-Only Hermes Bridge (`Daily Buddy` on F3 CEO PA desk)
- `willow-team.service.example` — optional Floor 2 Multi-Agent AI Team supervisor

Install & enable Willow HQ + Daily Buddy so they restart automatically on reboots:

```bash
mkdir -p ~/.config/systemd/user
cp ~/willow-hq/backend/scripts/willow-hq.service.example ~/.config/systemd/user/willow-hq.service
cp ~/willow-hq/backend/scripts/willow-hermes-bridge.service.example ~/.config/systemd/user/willow-hermes-bridge.service

systemctl --user daemon-reload
systemctl --user enable --now willow-hq.service willow-hermes-bridge.service
systemctl --user status willow-hq.service willow-hermes-bridge.service
```

*(Optional: run `sudo loginctl enable-linger "$USER"` if you want them to keep running even before desktop login.)*

---

## 2. Floor 2 Multi-Agent AI Team Launcher

Spin up multiple Floor 2 department specialists (Research, Development, Content, Marketing) with a single command — while keeping **all API keys strictly in `backend/.env`** (zero keys in `team.json` or the browser!).

### Instant zero-token demo team (test Floor 2 right now!)
```bash
cd ~/willow-hq/backend
.venv/bin/python -m app.adapters.team_launcher --demo-team
```
This spawns 3 zero-token specialists across **Floor 2** (`Research`, `Development`, `Content`) so you can test dispatching tasks, desk typing audio, progress bars, and task completion cheering immediately!

### Real AI Floor 2 team (Gemini / OpenRouter / ChatGPT / Claude)
1. Copy the example manifest:
   ```bash
   cd ~/willow-hq/backend
   cp team.example.json team.json
   ```
2. Add only the API key(s) you want in `backend/.env` (e.g., `GOOGLE_API_KEY=...` or `OPENROUTER_API_KEY=...`).
3. Toggle `"enabled": true` on the Floor 2 employees you want in `team.json`, then validate **without spending any tokens**:
   ```bash
   .venv/bin/python -m app.adapters.team_launcher --config team.json --validate
   ```
4. Launch your Floor 2 team:
   ```bash
   .venv/bin/python -m app.adapters.team_launcher --config team.json
   ```
*(Or auto-start it 24/7 using `willow-team.service.example`!)*

---

## 3. Controlled Task Approval & Multi-Profile Hermes (Future "Tech Buddy")

### Explicit CEO Approval Gate
- Tasks dispatched to **any Hermes agent** (or any Floor 2 task where you check **"Require explicit CEO Approval"** in the `TASKS` drawer) start in **`Needs Approval`** state (`approvalState: "pending"`).
- No worker or Hermes bridge can claim an unapproved task (`409 task_requires_approval` at the API boundary).
- Click **Approve** (mint button) right on the task card in Willow HQ's `TASKS` drawer to release it for execution, or **Reject** (red button) to cancel it cleanly.
- **Daily Buddy stays strictly Read-Only (`0` tokens)** by default! Tasks assigned to a read-only Hermes agent stay safely queued for reference unless you explicitly pass `--enable-task-execution` or set `"enableTaskExecution": true` in `hermes_profiles.json`.

### Adding Tech Buddy as a Second Hermes Profile (With Live Task Dispatch!)
When you're ready to create a separate Hermes profile for **Tech Buddy** so you can dispatch real tasks to it from Willow HQ while keeping **Daily Buddy** 100% read-only (`0` tokens) and untouched:

1. **Keep Daily Buddy untouched on `:8642` (`~/.hermes`)** — never touch your Willow Journal Tailscale Funnel (`:8443 -> 127.0.0.1:8642/v1/chat`).
2. **Start your second Hermes profile on port `8643`** with its own home directory (`~/.hermes-tech`) so its skills, memory, and conversations stay completely isolated from Daily Buddy.
3. **Create your multi-profile manifest** (copy from the template):
   ```bash
   cd ~/willow-hq/backend
   cp hermes_profiles.example.json hermes_profiles.json
   ```
   Open `hermes_profiles.json` and change `"enabled": false` → `"enabled": true` under `tech-buddy`.
   - `daily-buddy` stays `"enableTaskExecution": false` (Read-Only on Floor 3 `ws-ceo-pa-01`).
   - `tech-buddy` already has `"enableTaskExecution": true` (Controlled Execution on Floor 2 Research `ws-research-01`).
4. **Inspect both profiles together (0 tokens spent):**
   ```bash
   cd ~/willow-hq/backend
   .venv/bin/python -m app.adapters.hermes_bridge --profiles-config hermes_profiles.json --inspect
   ```
   Confirm `gatewayReachable: true` for **both** `127.0.0.1:8642` (Daily Buddy) and `127.0.0.1:8643` (Tech Buddy).
5. **Switch `willow-hermes-bridge.service` to `--profiles-config`** (preserve your working `PYTHONPATH` line — ONLY edit `ExecStart` to append `--profiles-config /home/$USER/willow-hq/backend/hermes_profiles.json`), then reload & restart:
   ```bash
   systemctl --user daemon-reload
   systemctl --user restart willow-hermes-bridge.service
   ```
6. **Dispatch & Approve in the 3D Office:**
   - Open **TASKS → Dispatch Task**, select **Tech Buddy (Hermes)** as the assignee, and click **Dispatch Task**.
   - An amber **Needs CEO Approval** toast pops up — click **Approve** on the task card in **TASKS**.
   - Tech Buddy claims the task non-blockingly (never interrupting Daily Buddy!), runs it on `127.0.0.1:8643` (auto-supporting both `/v1/chat` and `/v1/chat/completions`), and delivers the finished Markdown right back to Willow HQ where you can **Copy** or **Download `.md`**!

---

## 4. Phase 5 — Hiring Real Floor 2 AI Employees Directly Inside the 3D Game

You don't even need a separate terminal or `willow-team.service` to hire real Floor 2 AI employees:
1. Click the green **`LIVE`** pill in the top-left HUD to open **HQ HEALTH & PROVIDERS** and see which AI providers are **`READY`** vs **`NOT SET`**.
2. Add any API key(s) you want (e.g. `GOOGLE_API_KEY=...`, `OPENROUTER_API_KEY=...`, `OPENAI_API_KEY=...`, or `ANTHROPIC_API_KEY=...`) to `~/willow-hq/backend/.env` (never in the browser!).
3. Restart Willow HQ (do **not** overwrite your custom `~/.config/systemd/user/*.service` files!):
   ```bash
   systemctl --user restart willow-hq.service
   ```
4. Open **STAFF → Add AI** inside the 3D Office — ready providers now show **`Ready (.env ✓)`**! Pick one, click **Spawn on Floor 2**, and FastAPI automatically runs that real AI employee in-process!
5. Click any Floor 2 employee's card to **Pause Employee (Break)** / **Resume Employee**, click **Retry** on any failed or cancelled task, and use **Copy** / **Download `.md`** on completed deliverables!
