import { createApp, getTransports } from "./app.js";
import type { DrugService } from "./services/DrugService.js";
import { MockDrugService } from "./services/MockDrugService.js";
import { ApiDrugService } from "./services/ApiDrugService.js";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const PORT = parseInt(process.env.PORT ?? "8787", 10);
const HOST = process.env.HOST ?? "127.0.0.1";
const API_BASE_URL = process.env.API_BASE_URL; // set to enable real API calls

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

let service: DrugService;
if (API_BASE_URL) {
  console.log(`Using API service: ${API_BASE_URL}`);
  service = new ApiDrugService({ baseUrl: API_BASE_URL });
} else {
  console.log("Using mock data (set API_BASE_URL to use real API)");
  service = new MockDrugService();
}

const app = createApp(service);

const server = app.listen(PORT, HOST, () => {
  console.log(`Wolfram Pharma MCP server listening on http://${HOST}:${PORT}`);
  console.log(`  MCP SSE endpoint : http://${HOST}:${PORT}/sse`);
  console.log(`  REST /coverage   : http://${HOST}:${PORT}/coverage?drug=eliquis`);
  console.log(`  REST /savings    : http://${HOST}:${PORT}/savings?drug=ozempic`);
});

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------

function shutdown(signal: string) {
  console.log(`\n[${signal}] Shutting down gracefully...`);

  const transports = getTransports();
  for (const [id, transport] of Object.entries(transports)) {
    try {
      transport.close();
    } catch {
      // transport may already be closed
    }
    delete transports[id];
  }

  server.close(() => {
    console.log("Server stopped.");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout.");
    process.exit(1);
  }, 5000);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
