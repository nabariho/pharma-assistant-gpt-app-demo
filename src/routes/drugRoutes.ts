import { Router, Request, Response } from "express";
import type { DrugService } from "../services/DrugService.js";

export function createDrugRouter(service: DrugService): Router {
  const router = Router();

  router.get("/coverage", async (req: Request, res: Response) => {
    const drug = req.query.drug as string | undefined;
    if (!drug) {
      res.status(400).json({ error: "Missing required query parameter: drug" });
      return;
    }
    const entry = await service.getCoverage(drug);
    if (!entry) {
      res.status(404).json({
        error: `Drug "${drug}" not found`,
        guidance: "This drug was not found in the current formulary. It may be listed under a different name, or it may not be covered by this plan. Please verify the spelling, check with your pharmacy, or contact member services.",
      });
      return;
    }
    res.json(entry);
  });

  router.get("/savings", async (req: Request, res: Response) => {
    const drug = req.query.drug as string | undefined;
    if (!drug) {
      res.status(400).json({ error: "Missing required query parameter: drug" });
      return;
    }
    const entry = await service.getSavings(drug);
    if (!entry) {
      res.status(404).json({
        error: `Drug "${drug}" not found`,
        guidance: "This drug was not found in the current formulary. It may be listed under a different name, or it may not be covered by this plan. Please verify the spelling, check with your pharmacy, or contact member services.",
      });
      return;
    }
    res.json(entry);
  });

  router.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  return router;
}
