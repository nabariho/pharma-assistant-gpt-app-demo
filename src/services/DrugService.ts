import type { CoverageResponse, SavingsResponse } from "../types.js";

export interface DrugService {
  getCoverage(drug: string): Promise<CoverageResponse | null>;
  getSavings(drug: string): Promise<SavingsResponse | null>;
}
