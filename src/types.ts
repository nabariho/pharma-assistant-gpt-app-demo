// ---------------------------------------------------------------------------
// Shared types for the Wolfram Pharma Assistant
// ---------------------------------------------------------------------------

export interface PlanContext {
  plan_id: string;
  plan_type: "commercial" | "medicare" | "medicaid" | "unknown";
}

// ---------------------------------------------------------------------------
// Coverage
// ---------------------------------------------------------------------------

export interface CoverageResponse {
  drug: string;
  covered: boolean;
  tier: string;
  prior_auth: boolean;
  step_therapy: boolean;
  quantity_limits: boolean;
  formulary_name: string;
  plan_context: PlanContext;
  coverage_notes: string[];
  member_summary: string;
  next_steps: string[];
  disclaimer: string;
}

// ---------------------------------------------------------------------------
// Savings
// ---------------------------------------------------------------------------

export interface PricingInfo {
  retail_estimate: number;
  mail_order_estimate: number;
  generic_available: boolean;
  generic_estimate: number | null;
}

export interface SavingsOption {
  type: "mail_order" | "generic" | "preferred_channel";
  headline: string;
  detail: string;
}

export interface SavingsResponse {
  drug: string;
  pricing: PricingInfo;
  savings_options: SavingsOption[];
  estimated_member_savings: number | null;
  best_next_step: string;
  plan_context: PlanContext;
  member_summary: string;
  next_steps: string[];
  disclaimer: string;
}
