import type { CoverageRecord, SavingsRecord } from "../types.js";
import type { DrugService } from "./DrugService.js";

const COVERAGE_DB: Record<string, CoverageRecord> = {
  ozempic: { drug: "ozempic", covered: true, tier: "Tier 3", prior_auth: true },
  eliquis: { drug: "eliquis", covered: true, tier: "Tier 2", prior_auth: false },
  lipitor: { drug: "lipitor", covered: true, tier: "Tier 1", prior_auth: false },
};

const SAVINGS_DB: Record<string, SavingsRecord> = {
  ozempic: {
    drug: "ozempic",
    retail: 120,
    mail_order: 90,
    generic_available: false,
    generic_cost: null,
  },
  eliquis: {
    drug: "eliquis",
    retail: 65,
    mail_order: 50,
    generic_available: true,
    generic_cost: 30,
  },
  lipitor: {
    drug: "lipitor",
    retail: 10,
    mail_order: 8,
    generic_available: true,
    generic_cost: 5,
  },
};

function normalize(name: string): string {
  return name.trim().toLowerCase();
}

export class MockDrugService implements DrugService {
  async getCoverage(drug: string): Promise<CoverageRecord | null> {
    return COVERAGE_DB[normalize(drug)] ?? null;
  }

  async getSavings(drug: string): Promise<SavingsRecord | null> {
    return SAVINGS_DB[normalize(drug)] ?? null;
  }
}
