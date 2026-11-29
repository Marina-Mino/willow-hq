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

### Adding Tech Buddy as a Second Hermes Profile Later
When you're ready to create a separate Hermes profile for **Tech Buddy** (e.g., running on `127.0.0.1:8643` with `~/.hermes-tech`):
1. Copy `backend/hermes_profiles.example.json` to `backend/hermes_profiles.json`.
2. Flip `"enabled": true` on `tech-buddy` (leaving `daily-buddy` read-only on `:8642` at Floor 3 `ws-ceo-pa-01`, and `tech-buddy` on `:8643` at Floor 2 Research `ws-research-01`).
3. Inspect both profiles together:
   ```bash
   cd ~/willow-hq/backend
   .venv/bin/python -m app.adapters.hermes_bridge --profiles-config hermes_profiles.json --inspect
   ```
4. Switch your `willow-hermes-bridge.service` `ExecStart` line to the `--profiles-config` line already prepared inside the template!
