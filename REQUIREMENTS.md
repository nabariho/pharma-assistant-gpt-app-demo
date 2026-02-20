# Requirements — Wolfram Pharma Assistant

## Purpose

Answer prescription coverage and cost/savings queries via a ChatGPT App backed by an MCP server.

## MCP Tools

### 1. check_coverage

- Input: `{ drug: string }`
- Output: `{ drug, covered (bool), tier (string), prior_auth (bool) }`

### 2. find_savings

- Input: `{ drug: string }`
- Output: `{ drug, retail (number), mail_order (number), generic_available (bool), generic_cost (number | null) }`

## Transport

- Protocol: Model Context Protocol (MCP) over SSE
- `GET /sse` — SSE stream endpoint (ChatGPT connects here)
- `POST /messages` — JSON-RPC message endpoint

## Demo Scenarios

1. "Is Eliquis covered?"
2. "Where can I get Lipitor cheapest?"
3. "Does Ozempic require prior authorization?"

## Development Environment

- ngrok exposes localhost:8787 over HTTPS
- The ngrok public URL + `/sse` is entered as the MCP Server URL in ChatGPT App settings
- No OAuth required for this demo
- No OpenAI API key required
