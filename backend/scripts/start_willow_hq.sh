#!/usr/bin/env bash
# One-command launcher for Willow Headquarters (3D Office + FastAPI Backend + optional Daily Buddy Hermes Bridge)
# Designed for CachyOS Linux (and works on any Linux desktop with Python 3.11+ & Node.js 20+).
#
# Usage:
#   ./backend/scripts/start_willow_hq.sh            # Start Willow HQ + Read-Only Hermes Bridge together
#   ./backend/scripts/start_willow_hq.sh --no-hermes # Start Willow HQ server only
#   ./backend/scripts/start_willow_hq.sh --rebuild   # Rebuild frontend/dist before starting

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
BACKEND_DIR="${REPO_ROOT}/backend"
FRONTEND_DIR="${REPO_ROOT}/frontend"

START_HERMES=1
FORCE_REBUILD=0
HOST="${WILLOW_HOST:-0.0.0.0}"
PORT="${WILLOW_PORT:-8000}"

for arg in "$@"; do
  case "$arg" in
    --no-hermes) START_HERMES=0 ;;
    --rebuild) FORCE_REBUILD=1 ;;
    -h|--help)
      echo "Usage: $0 [--no-hermes] [--rebuild]"
      echo "  --no-hermes  Start Willow HQ server without launching the read-only Hermes Bridge"
      echo "  --rebuild    Rebuild frontend/dist before starting"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

echo "=== Willow Headquarters Launcher (CachyOS Linux) ==="

# 1. Ensure Python virtual environment & backend dependencies exist
if [[ ! -x "${BACKEND_DIR}/.venv/bin/python" ]]; then
  echo "[1/3] Creating Python virtual environment in backend/.venv ..."
  python3 -m venv "${BACKEND_DIR}/.venv"
  "${BACKEND_DIR}/.venv/bin/pip" install --upgrade pip
  "${BACKEND_DIR}/.venv/bin/pip" install -r "${BACKEND_DIR}/requirements.txt"
else
  echo "[1/3] Using existing backend/.venv"
fi

# 2. Build the 3D frontend bundle if missing or --rebuild requested
if [[ "${FORCE_REBUILD}" -eq 1 || ! -f "${FRONTEND_DIR}/dist/index.html" ]]; then
  echo "[2/3] Building Willow HQ 3D frontend (frontend/dist) ..."
  (
    cd "${FRONTEND_DIR}"
    if [[ ! -d node_modules ]]; then
      npm ci
    fi
    npm run build
  )
else
  echo "[2/3] Using existing frontend/dist (pass --rebuild after pulling UI updates)"
fi

# 3. Print local & Tailscale URLs
TAILSCALE_IP=""
if command -v tailscale >/dev/null 2>&1; then
  TAILSCALE_IP="$(tailscale ip -4 2>/dev/null | head -n 1 || true)"
fi

echo ""
echo "[3/3] Starting Willow Headquarters (single-port FastAPI + 3D Office)..."
echo "  Local browser:     http://127.0.0.1:${PORT}"
if [[ -n "${TAILSCALE_IP}" ]]; then
  echo "  Tailscale browser: http://${TAILSCALE_IP}:${PORT}"
fi
echo ""

BRIDGE_PID=""
cleanup() {
  if [[ -n "${BRIDGE_PID}" ]] && kill -0 "${BRIDGE_PID}" 2>/dev/null; then
    echo "Stopping Read-Only Hermes Bridge (PID ${BRIDGE_PID})..."
    kill "${BRIDGE_PID}" 2>/dev/null || true
    wait "${BRIDGE_PID}" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

cd "${BACKEND_DIR}"

if [[ "${START_HERMES}" -eq 1 ]]; then
  echo "Starting Read-Only Hermes Bridge for Daily Buddy (0 LLM API quota)..."
  (
    # Wait briefly for Uvicorn to bind before sending first registration
    for _ in $(seq 1 20); do
      if curl -fsS "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
        break
      fi
      sleep 0.5
    done
    exec "${BACKEND_DIR}/.venv/bin/python" -m app.adapters.hermes_bridge \
      --backend-url "http://127.0.0.1:${PORT}"
  ) &
  BRIDGE_PID=$!
fi

"${BACKEND_DIR}/.venv/bin/uvicorn" app.main:app --host "${HOST}" --port "${PORT}"
