export interface CoverageRecord {
  drug: string;
  covered: boolean;
  tier: string;
  prior_auth: boolean;
}

export interface SavingsRecord {
  drug: string;
  retail: number;
  mail_order: number;
  generic_available: boolean;
  generic_cost: number | null;
}
