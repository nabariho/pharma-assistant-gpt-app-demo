import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { DrugService } from "../services/DrugService.js";

const NOT_FOUND_GUIDANCE =
  "This drug was not found in the current formulary. It may be listed under a different name, or it may not be covered by this plan. " +
  "Please verify the spelling, check with your pharmacy, or contact member services for assistance.";

export function createMcpServer(service: DrugService): McpServer {
  const server = new McpServer(
    { name: "wolfram-pharma-assistant", version: "1.0.0" },
    { capabilities: { logging: {} } },
  );

  // -- Tool: check_coverage ------------------------------------------------
  server.tool(
    "check_coverage",
    "Check whether a prescription drug is on formulary for the member's plan, " +
      "including tier, prior-authorization requirements, step therapy, and quantity limits. " +
      "Returns a member-friendly summary and next steps. " +
      "Use the member_summary and next_steps fields to compose a plan-aware, professional response.",
    { drug: z.string().describe("Drug name (e.g. eliquis, ozempic, lipitor)") },
    async ({ drug }) => {
      const entry = await service.getCoverage(drug);
      if (!entry) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                error: `Drug "${drug}" not found`,
                guidance: NOT_FOUND_GUIDANCE,
              }),
            },
          ],
        };
      }
      return {
        content: [{ type: "text" as const, text: JSON.stringify(entry) }],
      };
    },
  );

  // -- Tool: find_savings --------------------------------------------------
  server.tool(
    "find_savings",
    "Compare retail, mail-order, and generic pricing for a prescription drug. " +
      "Returns savings options, estimated member savings, and a recommended next step. " +
      "Use the member_summary and next_steps fields to compose a plan-aware, professional response.",
    { drug: z.string().describe("Drug name (e.g. eliquis, ozempic, lipitor)") },
    async ({ drug }) => {
      const entry = await service.getSavings(drug);
      if (!entry) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                error: `Drug "${drug}" not found`,
                guidance: NOT_FOUND_GUIDANCE,
              }),
            },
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
