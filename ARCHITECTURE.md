# Architecture

## Components

```
┌──────────────┐   SSE (HTTPS)   ┌──────────────────────┐
│  ChatGPT App │ ──────────────▶ │  MCP Server (Node.js) │
│              │ ◀────────────── │  Express + SSE        │
└──────────────┘   JSON-RPC      └──────────────────────┘
                                          │
                                   ┌──────┴──────┐
                                   │  Mock Data  │
                                   │  (in-memory)│
                                   └─────────────┘
```

### MCP Server (`src/index.ts`)

- **Runtime**: Node.js + TypeScript
- **Framework**: Express with helmet (security headers), morgan (request logging), CORS
- **Protocol**: Model Context Protocol over SSE transport (2024-11-05 spec)
- **Endpoints**:
  - `GET /sse` — SSE stream; ChatGPT connects here
  - `POST /messages?sessionId=...` — JSON-RPC message channel
  - `GET /coverage?drug=...` — REST convenience endpoint
  - `GET /savings?drug=...` — REST convenience endpoint
  - `GET /health` — Liveness probe

### Tools

| Tool | Input | Output |
|------|-------|--------|
| `check_coverage` | `{ drug: string }` | `{ drug, covered, tier, prior_auth }` |
| `find_savings` | `{ drug: string }` | `{ drug, retail, mail_order, generic_available, generic_cost }` |

### Mock Data (`src/mockData.ts`)

In-memory dictionaries keyed by normalized drug name. Contains coverage and savings records for ozempic, eliquis, and lipitor.

## Request Flow

1. User asks ChatGPT a question (e.g. "Is Eliquis covered?")
2. ChatGPT detects intent and connects to the MCP server via `/sse`
3. ChatGPT invokes the appropriate tool (`check_coverage` or `find_savings`)
4. Server returns structured JSON via the SSE channel
5. ChatGPT produces a natural-language answer for the user

## Networking (Development)

ngrok tunnels localhost:8787 to a public HTTPS URL.
ChatGPT Apps require HTTPS, so ngrok is mandatory for local development.
