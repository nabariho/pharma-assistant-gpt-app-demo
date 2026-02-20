import type { CoverageRecord, SavingsRecord } from "../types.js";
import type { DrugService } from "./DrugService.js";

export interface ApiDrugServiceConfig {
  baseUrl: string;
  timeout?: number;
}

export class ApiDrugService implements DrugService {
  private baseUrl: string;
  private timeout: number;

  constructor(config: ApiDrugServiceConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.timeout = config.timeout ?? 5000;
  }

  async getCoverage(drug: string): Promise<CoverageRecord | null> {
    const name = drug.trim().toLowerCase();
    const url = `${this.baseUrl}/coverage?drug=${encodeURIComponent(name)}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(this.timeout) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Coverage API error: ${res.status} ${res.statusText}`);

    return (await res.json()) as CoverageRecord;
  }

  async getSavings(drug: string): Promise<SavingsRecord | null> {
    const name = drug.trim().toLowerCase();
    const url = `${this.baseUrl}/savings?drug=${encodeURIComponent(name)}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(this.timeout) });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Savings API error: ${res.status} ${res.statusText}`);

    return (await res.json()) as SavingsRecord;
  }
}
