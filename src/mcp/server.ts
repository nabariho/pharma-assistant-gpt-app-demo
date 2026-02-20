import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { DrugService } from "../services/DrugService.js";

export function createMcpServer(service: DrugService): McpServer {
  const server = new McpServer(
    { name: "wolfram-pharma-assistant", version: "1.0.0" },
    { capabilities: { logging: {} } },
  );

  server.tool(
    "check_coverage",
    "Check whether a prescription drug is covered, its formulary tier, and whether prior authorization is required.",
    { drug: z.string().describe("Drug name (e.g. eliquis, ozempic, lipitor)") },
    async ({ drug }) => {
      const entry = await service.getCoverage(drug);
      if (!entry) {
        return {
          isError: true,
          content: [
            { type: "text" as const, text: `Drug "${drug}" was not found in the formulary.` },
          ],
        };
      }
      return {
        content: [{ type: "text" as const, text: JSON.stringify(entry) }],
      };
    },
  );

  server.tool(
    "find_savings",
    "Compare retail, mail-order, and generic pricing for a prescription drug to find the cheapest option.",
    { drug: z.string().describe("Drug name (e.g. eliquis, ozempic, lipitor)") },
    async ({ drug }) => {
      const entry = await service.getSavings(drug);
      if (!entry) {
        return {
          isError: true,
          content: [
            { type: "text" as const, text: `Drug "${drug}" was not found in the savings database.` },
          ],
        };
      }
      return {
        content: [{ type: "text" as const, text: JSON.stringify(entry) }],
      };
    },
  );

  return server;
}
