# Wolfram Pharma Assistant

An MCP (Model Context Protocol) server that exposes prescription drug **coverage** and **savings** tools for ChatGPT Apps. Returns enterprise-grade, PBM-style payloads with plan-aware summaries, next steps, and compliance disclaimers.

## Tools

| Tool | Description |
|------|-------------|
| `check_coverage` | Formulary status, tier, prior-auth, step therapy, quantity limits, member summary |
| `find_savings` | Retail vs. mail-order vs. generic pricing, savings options, estimated member savings |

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

```
GET /coverage?drug=eliquis
GET /savings?drug=ozempic
GET /health
```

## Demo Scripts

These are realistic member queries to use when demoing the ChatGPT App. Each should produce a plan-aware, professional response.

### 1. "Is Eliquis covered under my plan?"

**Expected behavior:** The assistant calls `check_coverage` and responds with:
- "Under your plan's formulary, Eliquis is covered as Tier 2 (preferred brand — moderate cost-sharing)."
- "No prior authorization is required."
- Next step: offer to compare pricing/savings.

### 2. "How can I save money on Ozempic?"

**Expected behavior:** The assistant calls `find_savings` and responds with:
- Estimated retail vs. mail-order pricing.
- Notes that no generic is available.
- "Consider mail-order delivery to save approximately $30 per fill."
- Mentions step therapy and quantity limits may apply.

### 3. "Does Ozempic require prior authorization?"

**Expected behavior:** The assistant calls `check_coverage` and responds with:
- "Prior authorization is required for Ozempic."
- "Step therapy also applies — your prescriber may need to document that a preferred alternative was tried first."
- Next step: "Ask your prescriber to submit a prior authorization request."

### 4. "What's the cheapest way to get Lipitor?"

**Expected behavior:** The assistant calls `find_savings` and responds with:
- "A generic equivalent is available at approximately $5."
- "That's a potential savings of $5 compared to the retail estimate."
- Next step: "Talk to your prescriber about whether a generic substitution is appropriate."

### 5. "Is Jardiance covered?"

**Expected behavior:** The drug is not in the mock formulary. The assistant responds with:
- "Jardiance was not found in the current formulary."
- Guidance: "It may be listed under a different name, or it may not be covered by this plan."
- Next step: "Verify the spelling, check with your pharmacy, or contact member services."

## Verification Checklist

```bash
# 1. Coverage — returns enterprise fields
curl -s "http://localhost:8787/coverage?drug=eliquis" | python3 -m json.tool
# → includes: tier, prior_auth, step_therapy, quantity_limits, formulary_name,
#   plan_context, coverage_notes, member_summary, next_steps, disclaimer

# 2. Savings — returns enterprise fields
curl -s "http://localhost:8787/savings?drug=ozempic" | python3 -m json.tool
# → includes: pricing, savings_options, estimated_member_savings,
#   best_next_step, plan_context, member_summary, next_steps, disclaimer

# 3. Drug not found — clean guidance
curl -s "http://localhost:8787/coverage?drug=jardiance"
# → 404 with guidance message

# 4. SSE endpoint
curl -i "http://localhost:8787/sse" 2>&1 | head -5
# → Content-Type: text/event-stream
```

## Common Pitfalls

- **ngrok free tier shows an interstitial page** for browser requests. This does not affect ChatGPT — it sends proper `Accept` headers.
- **SSE requires HTTPS** — ChatGPT rejects plain `http://` MCP URLs. Always use the `https://` ngrok URL.
- **One SSE session = one MCP server instance.** This is by design.
- **ngrok URL changes on every restart** (free tier). Update the ChatGPT App config each time, or reserve a free static domain.
