# Read-Only Hermes Bridge for CachyOS Linux ("Daily Buddy")

This guide connects your real **Hermes Desktop** (`hermes-agent`) running on your **CachyOS Linux laptop** into **Willow Headquarters** as **Daily Buddy**, seated at the 3rd-Floor Executive PA desk (`ws-ceo-pa-01`) inside your CEO Master Office.

---

## Privacy & Free-Tier Safety Guarantees

- **Zero Google AI Studio / Gemini quota used:** The bridge never sends prompts or API calls to Gemini or any LLM.
- **Strictly read-only:** It never edits Hermes Desktop config, memory, skills, or database files.
- **Zero private chat scraping:** It never transmits your conversations. It only checks:
  1. Linux `/proc` to see whether Hermes Desktop is running (and its CPU delta),
  2. File modification timestamps in `~/.hermes` (or `~/.config/hermes*` / `~/.local/share/hermes*`) — strictly skipping `.env`, `*key*`, `*token*`, `*secret*`, and `*credential*`,
  3. Allowlisted buddy-persona / skill labels (`Daily Buddy`, `Academic Buddy`, `Tech Buddy`, `Work Buddy`, `arxiv`, `competitor-news-monitor`, `grounded-citations`, `willow-gateway`),
  4. Optional fresh `~/.willow-hq/hermes-status.json` status hint (if you want exact persona/skill labels).
- **Single truthful Hermes instance:** Because Hermes Desktop is one agent dynamically switching buddy-personas and skills, the bridge registers **one** truthful `hermes-daily-buddy` employee at `ws-ceo-pa-01` (automatically replacing the simulated `Personal Assistant 01` placeholder while keeping Floor 2 open for your Gemini, ChatGPT, Claude, or OpenRouter teams).

---

## Quick Start on Your CachyOS Laptop

### 1. Clone (or pull the latest updates)

```bash
git clone https://github.com/Marina-Mino/willow-hq.git
cd willow-hq
```

*(If you already cloned it earlier, run `git pull` instead.)*

### 2. Inspect Hermes locally first (read-only, no network traffic)

First make sure the backend virtual environment exists, then run `--inspect`:

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m app.adapters.hermes_bridge --inspect
```

You will see a clean JSON summary showing:
- `matchedProcesses`: which Hermes Desktop PID(s) were detected in `/proc`
- `discoveredHermesDirs`: which local Hermes directories were found (read-only)
- `observation`: the exact status (`offline`, `idle`, or `working`), active buddy-persona, and desk (`ws-ceo-pa-01`) that Willow HQ will display.

> **Tip:** If your Hermes Desktop binary uses a different process name (check with `ps aux | grep -i hermes`), pass `--process-patterns "your-process-name"` or set `HERMES_PROCESS_PATTERNS=...` in `backend/.env`.

### 3. Launch Willow Headquarters + Daily Buddy in one command

From the repository root (`willow-hq/`):

```bash
./backend/scripts/start_willow_hq.sh
```

This builds the 3D frontend (`frontend/dist`) if needed, starts the unified FastAPI + 3D Office server on port `8000`, prints both your local URL (`http://127.0.0.1:8000`) and your **Tailscale URL** (`http://100.x.y.z:8000`), and launches the **Read-Only Hermes Bridge** automatically!

Open that URL in your browser (on the laptop or from your phone/main PC over Tailscale), click **F3 Exec**, and look inside your **CEO Master Office**:
- **Daily Buddy (Hermes)** is sitting at your Personal Assistant desk (`ws-ceo-pa-01`).
- When Hermes Desktop is running and quiet → Daily Buddy is **idle** (`Daily Buddy · Ready`).
- When you chat with Hermes Desktop (locally, via Discord, or over the Willow gateway) and local state updates → Daily Buddy switches to **working** and types at her desk with subtle mechanical keyboard clicks!
- When you close Hermes Desktop → Daily Buddy truthfully switches to **offline** (typing stops immediately).

---

## Running the Bridge Separately (or Auto-Start on Login)

If you run Willow HQ separately, start the bridge anytime with:

```bash
cd willow-hq/backend
.venv/bin/python -m app.adapters.hermes_bridge --backend-url http://127.0.0.1:8000
```

To auto-start the bridge whenever you log into CachyOS, install the included user service template:

```bash
mkdir -p ~/.config/systemd/user
cp backend/scripts/willow-hermes-bridge.service.example ~/.config/systemd/user/willow-hermes-bridge.service
# Edit paths if your repo is not in ~/willow-hq
systemctl --user daemon-reload
systemctl --user enable --now willow-hermes-bridge.service
```

---

## Optional: Exact Persona & Skill Hints (`~/.willow-hq/hermes-status.json`)

If you ever want Hermes Desktop (or a tiny local hook) to report the exact buddy-persona or skill directly without relying on file mtimes, write a tiny JSON file to `~/.willow-hq/hermes-status.json`:

```json
{
  "status": "working",
  "persona": "Academic Buddy",
  "skill": "arxiv",
  "activity": "Academic Buddy · Reviewing arXiv papers"
}
```

- The bridge treats this file as active for `120` seconds after its last modification timestamp.
- Once it becomes stale, the bridge seamlessly falls back to Linux `/proc` + local file mtime signals.
- Valid `status` values: `idle`, `working`, `waiting`, `blocked`, `paused`, `error`, `offline`.
