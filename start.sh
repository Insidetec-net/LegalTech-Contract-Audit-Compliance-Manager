#!/bin/bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

cd "$BACKEND_DIR"
npm install >/dev/null 2>&1 || true
nohup node server.js > "$ROOT_DIR/backend.log" 2>&1 &
BACKEND_PID=$!

cd "$FRONTEND_DIR"
npm install >/dev/null 2>&1 || true
nohup npm run dev -- --hostname 0.0.0.0 > "$ROOT_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!

cat <<EOF
Serviços iniciados.
Backend: http://localhost:4000/api/health
Frontend: http://localhost:3000

PIDs:
- Backend: $BACKEND_PID
- Frontend: $FRONTEND_PID

Para parar, execute:
kill $BACKEND_PID $FRONTEND_PID
EOF
