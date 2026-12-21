#!/bin/bash
# One command to run Project Change Desk locally:  ./start.sh
# Sets up anything missing (Python env, frontend build), then serves the app on http://localhost:8000
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# Tools installed for this project (system python3 is 3.9 and there is no system node)
UV="$HOME/.local/tools/uv-aarch64-apple-darwin/uv"
NODE_BIN="$HOME/.local/tools/node/bin"
[ -d "$NODE_BIN" ] && export PATH="$NODE_BIN:$PATH"
PORT="${PORT:-8000}"

# ./start.sh --reset  → wipe local demo data (uploads, comparisons, decisions) and re-seed accounts on start
if [ "$1" = "--reset" ]; then
  if lsof -ti ":$PORT" >/dev/null 2>&1; then echo "✗ Stop the running server first (Ctrl+C), then run ./start.sh --reset"; exit 1; fi
  rm -f backend/data/app.db && echo "• Demo data reset: starting with a clean database."
fi

# 1. Python environment
if [ ! -x backend/.venv/bin/uvicorn ]; then
  echo "• Creating Python 3.12 environment…"
  if [ -x "$UV" ]; then
    "$UV" venv --python 3.12 backend/.venv -q
    "$UV" pip install --python backend/.venv/bin/python -q -r backend/requirements-dev.txt
  else
    python3.12 -m venv backend/.venv && backend/.venv/bin/pip install -q -r backend/requirements-dev.txt
  fi
fi

# 2. Secrets file
if [ ! -f backend/.env ]; then
  echo "• backend/.env is missing: copying backend/.env.example. Fill in JWT_SECRET, SEED_DEMO_PASSWORD and GROQ_API_KEY, then run ./start.sh again."
  cp backend/.env.example backend/.env
fi
if ! grep -q '^SEED_DEMO_PASSWORD=..*' backend/.env; then
  echo "✗ SEED_DEMO_PASSWORD is empty in backend/.env, so the demo accounts cannot be created."; exit 1
fi
grep -q '^GROQ_API_KEY=..*' backend/.env || echo "! GROQ_API_KEY is empty in backend/.env: the app runs, but AI comparisons will show 'GROQ_API_KEY is not set'."

# 3. Frontend build (rebuild when sources are newer than the build)
if [ ! -f frontend/dist/index.html ] || [ -n "$(find frontend/src frontend/index.html -newer frontend/dist/index.html 2>/dev/null | head -1)" ]; then
  if ! command -v npm >/dev/null; then echo "✗ npm not found (expected in $NODE_BIN)."; exit 1; fi
  echo "• Building frontend…"
  (cd frontend && { [ -d node_modules ] || npm install --silent; } && npm run build --silent)
fi

# 4. Port check
if lsof -ti ":$PORT" >/dev/null 2>&1; then
  echo "✗ Port $PORT is already in use. Stop the other server or run: PORT=8001 ./start.sh"; exit 1
fi

echo "✓ Project Change Desk → http://localhost:$PORT   (Ctrl+C to stop)"
cd backend
exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port "$PORT"
