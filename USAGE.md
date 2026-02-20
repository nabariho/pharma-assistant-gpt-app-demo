# Usage

## 1. Install dependencies

```bash
npm install
```

## 2. Start the server

```bash
npm run dev
```

The server listens on `http://127.0.0.1:8787`.

## 3. Start ngrok

```bash
ngrok http 8787
```

Copy the `https://` forwarding URL.

## 4. Connect to ChatGPT

1. Open ChatGPT and create or edit an App
2. Under **MCP Server URL**, enter: `https://<your-ngrok-url>/sse`
3. Save the App

ChatGPT will automatically discover the `check_coverage` and `find_savings` tools.

## 5. Test locally

```bash
curl "http://localhost:8787/coverage?drug=eliquis"
curl "http://localhost:8787/savings?drug=ozempic"
curl "http://localhost:8787/health"
```
