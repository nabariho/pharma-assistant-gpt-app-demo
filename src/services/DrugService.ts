import type { CoverageRecord, SavingsRecord } from "../types.js";

export interface DrugService {
  getCoverage(drug: string): Promise<CoverageRecord | null>;
  getSavings(drug: string): Promise<SavingsRecord | null>;
}
