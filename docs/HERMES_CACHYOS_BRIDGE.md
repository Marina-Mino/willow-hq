# Read-Only Hermes Bridge for CachyOS Linux ("Daily Buddy")

This guide connects your real **Hermes Agent** (`hermes-agent`, running on your **CachyOS Linux laptop** at `~/.hermes/` with local API server `127.0.0.1:8642`) into **Willow Headquarters** as **Daily Buddy**, seated at the 3rd-Floor Executive PA desk (`ws-ceo-pa-01`) inside your CEO Master Office.

---

## Privacy, Port & Token-Safety Guarantees

- **Never reads your Willow Journal or private chats:** Your separate Vercel **Willow Journal Website** continues sending journal context directly to Hermes via your existing Tailscale Funnel (`:8443/v1/chat -> 127.0.0.1:8642/v1/chat`). Willow Headquarters **never** reads journal entries, mood logs, or chat messages — it only mirrors Hermes's high-level operational status (`offline` / `idle` / `working` + active persona/skill label).
- **Zero OpenRouter / LLM tokens spent:** The bridge uses a pure local TCP liveness check on `127.0.0.1:8642` (zero HTTP `/v1/chat` requests, zero LLM calls).
- **Strictly read-only & secret-safe:** Never writes to `~/.hermes/` and strictly skips `config.yaml`, `.env`, `*key*`, `*token*`, `*secret*`, `*credential*`, and `*journal*` files.
- **Zero interference with your existing Tailscale setup:**
  - Port `443 -> 127.0.0.1:9119` (existing tailnet proxy): **untouched**
  - Tailscale Funnel `:8443/v1/chat -> 127.0.0.1:8642/v1/chat` (Willow Journal Website): **untouched**
  - **Willow Headquarters 3D Office** runs privately on its own port **`8000`** (accessible locally at `http://127.0.0.1:8000` and privately over your tailnet at `http://<tailscale-ip>:8000` — NOT publicly exposed via Funnel).
- **Single truthful Hermes instance:** Mirrors your one real Hermes instance (`openrouter` / `nous`, toolsets `web`, `memory`, `no_mcp`) as `hermes-daily-buddy` on Floor 3 (`ws-ceo-pa-01`), dynamically showing whichever buddy-persona (`Daily Buddy`, `Tech Buddy`, `Academic Buddy`, `Work Buddy`) is active — without inventing fake teams.

---

## Quick Start on Your CachyOS Laptop

### 1. Clone (or pull the latest updates)

```bash
git clone https://github.com/Marina-Mino/willow-hq.git
cd willow-hq
```

*(If you already cloned it earlier, run `git pull` instead.)*

### 2. Inspect Hermes locally first (read-only, zero LLM calls)

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m app.adapters.hermes_bridge --inspect
```

You will see a clean JSON summary showing:
- `gatewayEndpoint` (`127.0.0.1:8642`) & `gatewayReachable` (`true` when `hermes-agent` is listening!)
- `matchedProcesses`: which Hermes PID(s) were detected in `/proc`
- `discoveredHermesDirs`: confirms `~/.hermes` was discovered (while skipping `config.yaml` and secrets)
- `observation`: the exact status (`offline`, `idle`, or `working`), provider (`openrouter` / `nous`), active persona, and desk (`ws-ceo-pa-01`) Willow HQ will display.

### 3. Launch Willow Headquarters + Daily Buddy in one command

From the repository root (`willow-hq/`):

```bash
./backend/scripts/start_willow_hq.sh
```

This builds the 3D frontend (`frontend/dist`) if needed, starts the unified FastAPI + 3D Office server on port `8000`, prints both your local URL (`http://127.0.0.1:8000`) and your **private Tailscale URL** (`http://<your-tailscale-ip>:8000`), and launches the **Read-Only Hermes Bridge** automatically!

Open that URL in your browser (on the laptop or from your phone/main PC on Tailscale), click **F3 Exec**, and look inside your **CEO Master Office**:
- **Daily Buddy (Hermes)** sits at your Executive PA desk (`ws-ceo-pa-01`), automatically replacing the simulated placeholder.
- When Hermes (`127.0.0.1:8642`) is running and quiet → Daily Buddy is **idle** (`Daily Buddy · Ready`).
- When you chat via your **Willow Journal Website** or Discord personas and Hermes updates local runtime state / CPU activity → Daily Buddy switches to **working** and types at her desk with subtle keyboard clicks!
- When Hermes is stopped → Daily Buddy truthfully switches to **offline** (typing stops immediately).

---

## Running the Bridge Separately (or Auto-Start on Login)

Start the bridge standalone anytime with:

```bash
cd willow-hq/backend
.venv/bin/python -m app.adapters.hermes_bridge --backend-url http://127.0.0.1:8000
```

To auto-start on login with `systemd --user`:

```bash
mkdir -p ~/.config/systemd/user
cp backend/scripts/willow-hermes-bridge.service.example ~/.config/systemd/user/willow-hermes-bridge.service
# Edit paths if your repo is not in ~/willow-hq
systemctl --user daemon-reload
systemctl --user enable --now willow-hermes-bridge.service
```

---

## Optional: Exact Persona & Skill Hints (`~/.willow-hq/hermes-status.json`)

If you ever want exact persona/skill labels (for instance, distinguishing `Daily Buddy` vs `Tech Buddy` on Discord without touching any chat text), write a tiny JSON file to `~/.willow-hq/hermes-status.json`:

```json
{
  "status": "working",
  "persona": "Tech Buddy",
  "skill": "web_search",
  "activity": "Tech Buddy · Running web_search"
}
```

- Active for `120` seconds after modification, then falls back cleanly to `127.0.0.1:8642` + `/proc` + `~/.hermes` file mtimes.
- Valid `status` values: `idle`, `working`, `waiting`, `blocked`, `paused`, `error`, `offline`.
