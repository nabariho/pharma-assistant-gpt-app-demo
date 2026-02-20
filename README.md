# Wolfram Pharma Assistant

An MCP (Model Context Protocol) server that exposes prescription drug **coverage** and **savings** tools for ChatGPT Apps.

## Tools

| Tool | Description |
|------|-------------|
| `check_coverage` | Returns formulary tier, coverage status, and prior-auth requirement |
| `find_savings` | Compares retail, mail-order, and generic pricing |

## Quick Start

```bash
npm install
npm run dev          # starts with hot-reload via tsx
```

The server starts on **http://127.0.0.1:8787** by default.
Override with `PORT=9000 npm run dev`.

### Production build

```bash
npm run build
npm start
```

## Connecting to ChatGPT Apps

ChatGPT Apps require a publicly reachable HTTPS URL. Use ngrok during development:

```bash
# Terminal 1 — start the server
npm run dev

# Terminal 2 — start ngrok tunnel
ngrok http 8787
```

Copy the `https://xxxx.ngrok-free.app` URL, then:

1. Go to **ChatGPT** > create or edit an App
2. Under **MCP Server URL**, enter: `https://xxxx.ngrok-free.app/sse`
3. Save — ChatGPT will connect and discover the two tools automatically

## REST Endpoints (manual testing)

These mirror the MCP tools for easy curl testing:

```
GET /coverage?drug=eliquis
GET /savings?drug=ozempic
GET /health
```

## Verification Checklist

```bash
# 1. Coverage lookup
curl "http://localhost:8787/coverage?drug=eliquis"
# → {"drug":"eliquis","covered":true,"tier":"Tier 2","prior_auth":false}

# 2. Savings lookup
curl "http://localhost:8787/savings?drug=ozempic"
# → {"drug":"ozempic","retail":120,"mail_order":90,"generic_available":false,"generic_cost":null}

# 3. Drug not found
curl "http://localhost:8787/coverage?drug=unknown"
# → 404 {"error":"Drug \"unknown\" not found"}

# 4. SSE endpoint responds with event-stream headers
curl -i "http://localhost:8787/sse" 2>&1 | head -5
# → Content-Type: text/event-stream
```

## Common Pitfalls

- **ngrok free tier shows an interstitial page** for browser requests. This does not affect ChatGPT — it sends proper `Accept` headers. If testing in a browser, add `ngrok-skip-browser-warning: true` as a header.
- **SSE requires HTTPS** — ChatGPT rejects plain `http://` MCP URLs. Always use the `https://` ngrok URL.
- **One SSE session = one MCP server instance.** This is by design — the SDK manages session lifecycle automatically.
- **ngrok URL changes on every restart** (free tier). Update the ChatGPT App config each time, or reserve a free static domain on the ngrok dashboard.
