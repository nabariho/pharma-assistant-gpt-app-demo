import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import type { DrugService } from "./services/DrugService.js";
import { createMcpServer } from "./mcp/server.js";
import { createDrugRouter } from "./routes/drugRoutes.js";

// Active SSE transports keyed by session ID
const transports: Record<string, SSEServerTransport> = {};

export function getTransports(): Record<string, SSEServerTransport> {
  return transports;
}

export function createApp(service: DrugService): express.Express {
  const app = express();

  // -- Middleware -----------------------------------------------------------
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(morgan("short"));
  app.use(express.json());

  // -- MCP SSE endpoints ---------------------------------------------------
  app.get("/sse", async (_req: Request, res: Response) => {
    console.log("[mcp] new SSE connection");

    const transport = new SSEServerTransport("/messages", res);
    const sessionId = transport.sessionId;
    transports[sessionId] = transport;

    transport.onclose = () => {
      console.log(`[mcp] session ${sessionId} closed`);
      delete transports[sessionId];
    };

    const mcpServer = createMcpServer(service);
    await mcpServer.connect(transport);

    console.log(`[mcp] session established: ${sessionId}`);
  });

  app.post("/messages", async (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string;

    if (!sessionId) {
      res.status(400).json({ error: "Missing sessionId query parameter" });
      return;
    }

    const transport = transports[sessionId];
    if (!transport) {
      res.status(404).json({ error: `Session ${sessionId} not found` });
      return;
    }

    await transport.handlePostMessage(req, res, req.body);
  });

  // -- REST routes ---------------------------------------------------------
  app.use(createDrugRouter(service));

  return app;
}
