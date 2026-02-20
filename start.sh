#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# start.sh — Launcher for the Wolfram Pharma Assistant MCP server.
#
# Usage:
#   ./start.sh              Start dev server only
#   ./start.sh --ngrok      Start dev server + ngrok tunnel
#   ./start.sh --build      Build and start production server
# ---------------------------------------------------------------------------
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

PORT="${PORT:-8787}"
BUILD=false
USE_NGROK=false

for arg in "$@"; do
  case "$arg" in
    --build) BUILD=true ;;
    --ngrok) USE_NGROK=true ;;
    *)       echo "Unknown option: $arg"; exit 1 ;;
  esac
done

# ---------------------------------------------------------------------------
# Install dependencies if needed
# ---------------------------------------------------------------------------
if [ ! -d "node_modules" ]; then
  echo "==> Installing dependencies ..."
  npm install
fi

# ---------------------------------------------------------------------------
# Cleanup on exit — kill background processes
# ---------------------------------------------------------------------------
PIDS=()

cleanup() {
  echo ""
  echo "==> Shutting down ..."
  for pid in "${PIDS[@]}"; do
    kill "$pid" 2>/dev/null && wait "$pid" 2>/dev/null
  done
  echo "    Done."
  exit 0
}
trap cleanup SIGINT SIGTERM

# ---------------------------------------------------------------------------
# Start the server
# ---------------------------------------------------------------------------
if $BUILD; then
  echo "==> Building for production ..."
  npm run build
  echo "==> Starting production server on port $PORT ..."
  HOST=0.0.0.0 PORT="$PORT" node build/index.js &
else
  echo "==> Starting dev server on port $PORT ..."
  HOST=0.0.0.0 PORT="$PORT" npx tsx watch src/index.ts &
fi
SERVER_PID=$!
PIDS+=("$SERVER_PID")

# Wait for the server to be ready
echo "    Waiting for server ..."
for i in $(seq 1 15); do
  if curl -s "http://127.0.0.1:$PORT/health" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! curl -s "http://127.0.0.1:$PORT/health" >/dev/null 2>&1; then
  echo "ERROR: Server did not start within 15 seconds."
  cleanup
  exit 1
fi

echo "    Server is ready."

# ---------------------------------------------------------------------------
# Optionally start ngrok
# ---------------------------------------------------------------------------
NGROK_URL=""

if $USE_NGROK; then
  if ! command -v ngrok &>/dev/null; then
    echo ""
    echo "ERROR: ngrok is not installed or not on PATH."
    echo "  Install with: brew install ngrok"
    echo "  Then run:     ngrok config add-authtoken YOUR_TOKEN"
    cleanup
    exit 1
  fi

  echo "==> Starting ngrok tunnel on port $PORT ..."
  ngrok http "$PORT" --log=stdout > /tmp/ngrok-wolfram.log 2>&1 &
  NGROK_PID=$!
  PIDS+=("$NGROK_PID")

  echo "    Waiting for ngrok ..."
  for i in $(seq 1 15); do
    NGROK_URL=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null \
      | node -e "
        let d='';
        process.stdin.on('data',c=>d+=c);
        process.stdin.on('end',()=>{
          try{
            const t=JSON.parse(d).tunnels||[];
            const u=t.find(x=>x.public_url.startsWith('https'));
            console.log(u?u.public_url:'');
          }catch{console.log('')}
        })
      " 2>/dev/null || true)
    if [ -n "$NGROK_URL" ]; then
      break
    fi
    sleep 1
  done

  if [ -z "$NGROK_URL" ]; then
    echo "ERROR: Could not retrieve ngrok URL. Check /tmp/ngrok-wolfram.log"
    cleanup
    exit 1
  fi
fi

# ---------------------------------------------------------------------------
# Print summary
# ---------------------------------------------------------------------------
echo ""
echo "============================================="
echo "  Wolfram Pharma Assistant is running"
echo "============================================="
echo "  Local:     http://127.0.0.1:$PORT"
echo "  Health:    http://127.0.0.1:$PORT/health"
if [ -n "$NGROK_URL" ]; then
echo ""
echo "  Tunnel:    $NGROK_URL"
echo "  MCP URL:   $NGROK_URL/sse"
echo ""
echo "  ^ Paste the MCP URL into ChatGPT App config"
fi
echo ""
echo "  Test:"
echo "    curl \"http://127.0.0.1:$PORT/coverage?drug=eliquis\""
echo "    curl \"http://127.0.0.1:$PORT/savings?drug=ozempic\""
echo ""
echo "  Press Ctrl+C to stop."
echo "============================================="

# Keep alive
wait
