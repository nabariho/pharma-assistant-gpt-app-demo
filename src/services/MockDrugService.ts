import type {
  CoverageResponse,
  SavingsResponse,
  PlanContext,
  PricingInfo,
  SavingsOption,
} from "../types.js";
import type { DrugService } from "./DrugService.js";

// ---------------------------------------------------------------------------
// Shared constants
// ---------------------------------------------------------------------------

const DEFAULT_PLAN: PlanContext = {
  plan_id: "demo_commercial_2026",
  plan_type: "commercial",
};

const FORMULARY_NAME = "Commercial Preferred Formulary (Mock)";

const COVERAGE_DISCLAIMER =
  "Coverage and costs vary by plan. Confirm details in your member portal or with your pharmacy.";

const SAVINGS_DISCLAIMER =
  "Estimates only; actual cost depends on your plan, pharmacy, and any applicable deductible.";

// ---------------------------------------------------------------------------
// Tier descriptions (for member_summary generation)
// ---------------------------------------------------------------------------

const TIER_DESCRIPTIONS: Record<string, string> = {
  "Tier 1": "preferred generic — lowest typical cost-sharing",
  "Tier 2": "preferred brand — moderate cost-sharing",
  "Tier 3": "non-preferred brand — higher cost-sharing",
};

// ---------------------------------------------------------------------------
// Raw coverage data
// ---------------------------------------------------------------------------

interface RawCoverage {
  drug: string;
  covered: boolean;
  tier: string;
  prior_auth: boolean;
  step_therapy: boolean;
  quantity_limits: boolean;
}

const COVERAGE_DB: Record<string, RawCoverage> = {
  ozempic: {
    drug: "ozempic",
    covered: true,
    tier: "Tier 3",
    prior_auth: true,
    step_therapy: true,
    quantity_limits: true,
  },
  eliquis: {
    drug: "eliquis",
    covered: true,
    tier: "Tier 2",
    prior_auth: false,
    step_therapy: false,
    quantity_limits: false,
  },
  lipitor: {
    drug: "lipitor",
    covered: true,
    tier: "Tier 1",
    prior_auth: false,
    step_therapy: false,
    quantity_limits: false,
  },
};

// ---------------------------------------------------------------------------
// Raw savings data
// ---------------------------------------------------------------------------

interface RawSavings {
  drug: string;
  retail_estimate: number;
  mail_order_estimate: number;
  generic_available: boolean;
  generic_estimate: number | null;
}

const SAVINGS_DB: Record<string, RawSavings> = {
  ozempic: {
    drug: "ozempic",
    retail_estimate: 120,
    mail_order_estimate: 90,
    generic_available: false,
    generic_estimate: null,
  },
  eliquis: {
    drug: "eliquis",
    retail_estimate: 65,
    mail_order_estimate: 50,
    generic_available: true,
    generic_estimate: 30,
  },
  lipitor: {
    drug: "lipitor",
    retail_estimate: 10,
    mail_order_estimate: 8,
    generic_available: true,
    generic_estimate: 5,
  },
};

// ---------------------------------------------------------------------------
// Response builders
// ---------------------------------------------------------------------------

function buildCoverageNotes(raw: RawCoverage): string[] {
  const notes: string[] = [];

  if (raw.covered) {
    notes.push(
      `${capitalize(raw.drug)} is on formulary as ${raw.tier} (${TIER_DESCRIPTIONS[raw.tier] ?? raw.tier}).`,
    );
  } else {
    notes.push(`${capitalize(raw.drug)} is not currently on formulary for this plan.`);
  }

  if (raw.prior_auth) {
    notes.push("Prior authorization is required before dispensing.");
  }
  if (raw.step_therapy) {
    notes.push(
      "Step therapy applies — your prescriber may need to document that a preferred alternative was tried first.",
    );
  }
  if (raw.quantity_limits) {
    notes.push("Quantity limits apply. Check your plan for the allowed supply per fill.");
  }

  return notes;
}

function buildCoverageSummary(raw: RawCoverage): string {
  const tierDesc = TIER_DESCRIPTIONS[raw.tier] ?? raw.tier;
  let summary = `Under your plan's formulary, ${capitalize(raw.drug)} is covered as ${raw.tier} (${tierDesc}).`;

  if (raw.prior_auth) {
    summary += " Prior authorization is required.";
  } else {
    summary += " No prior authorization is required.";
  }

  return summary;
}

function buildCoverageNextSteps(raw: RawCoverage): string[] {
  const steps: string[] = [];

  if (raw.prior_auth) {
    steps.push(
      "Ask your prescriber to submit a prior authorization request if not already on file.",
    );
  }
  steps.push(
    "I can also compare pricing and savings options — just ask about savings for this drug.",
  );

  return steps;
}

function buildSavingsOptions(raw: RawSavings): SavingsOption[] {
  const options: SavingsOption[] = [];

  if (raw.mail_order_estimate < raw.retail_estimate) {
    const saved = raw.retail_estimate - raw.mail_order_estimate;
    options.push({
      type: "mail_order",
      headline: `Save ~$${saved} with mail order`,
      detail: `Estimated mail-order cost is $${raw.mail_order_estimate} vs. $${raw.retail_estimate} at retail. Mail order is ideal for maintenance medications.`,
    });
  }

  if (raw.generic_available && raw.generic_estimate !== null) {
    const saved = raw.retail_estimate - raw.generic_estimate;
    options.push({
      type: "generic",
      headline: `Save ~$${saved} with a generic equivalent`,
      detail: `A generic version is available at an estimated $${raw.generic_estimate}. Ask your prescriber if a generic substitution is appropriate.`,
    });
  }

  if (raw.mail_order_estimate < raw.retail_estimate) {
    options.push({
      type: "preferred_channel",
      headline: "Use a preferred pharmacy for the best price",
      detail:
        "Preferred pharmacies in the network typically offer lower copays. Check your plan's pharmacy directory for options near you.",
    });
  }

  return options;
}

function buildSavingsSummary(raw: RawSavings): string {
  const parts: string[] = [];
  parts.push(
    `For ${capitalize(raw.drug)}, the estimated retail cost is $${raw.retail_estimate} and the mail-order estimate is $${raw.mail_order_estimate}.`,
  );

  if (raw.generic_available && raw.generic_estimate !== null) {
    parts.push(
      `A generic equivalent is available at approximately $${raw.generic_estimate}.`,
    );
  } else {
    parts.push("No generic equivalent is currently available.");
  }

  return parts.join(" ");
}

function buildSavingsNextSteps(raw: RawSavings): string[] {
  const steps: string[] = [];

  if (raw.generic_available) {
    steps.push(
      "Talk to your prescriber about whether a generic substitution is appropriate for you.",
    );
  }
  if (raw.mail_order_estimate < raw.retail_estimate) {
    steps.push(
      "Consider switching to mail-order delivery for maintenance medications to reduce costs.",
    );
  }
  steps.push("Verify your exact copay in the member portal or with your pharmacy.");

  return steps;
}

function computeEstimatedSavings(raw: RawSavings): number | null {
  const cheapest = Math.min(
    raw.mail_order_estimate,
    raw.generic_estimate ?? Infinity,
  );
  if (cheapest < raw.retail_estimate) {
    return raw.retail_estimate - cheapest;
  }
  return null;
}

function buildBestNextStep(raw: RawSavings): string {
  if (raw.generic_available && raw.generic_estimate !== null) {
    return "Ask your prescriber about a generic equivalent — it may significantly reduce your out-of-pocket cost.";
  }
  if (raw.mail_order_estimate < raw.retail_estimate) {
    return "Consider mail-order delivery for this medication to save on each fill.";
  }
  return "Confirm pricing with your pharmacy and check the member portal for plan-specific details.";
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalize(name: string): string {
  return name.trim().toLowerCase();
}

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// ---------------------------------------------------------------------------
// Service implementation
// ---------------------------------------------------------------------------

export class MockDrugService implements DrugService {
  async getCoverage(drug: string): Promise<CoverageResponse | null> {
    const raw = COVERAGE_DB[normalize(drug)];
    if (!raw) return null;

    return {
      drug: raw.drug,
      covered: raw.covered,
      tier: raw.tier,
      prior_auth: raw.prior_auth,
      step_therapy: raw.step_therapy,
      quantity_limits: raw.quantity_limits,
      formulary_name: FORMULARY_NAME,
      plan_context: DEFAULT_PLAN,
      coverage_notes: buildCoverageNotes(raw),
      member_summary: buildCoverageSummary(raw),
      next_steps: buildCoverageNextSteps(raw),
      disclaimer: COVERAGE_DISCLAIMER,
    };
  }

  async getSavings(drug: string): Promise<SavingsResponse | null> {
    const raw = SAVINGS_DB[normalize(drug)];
    if (!raw) return null;

    const pricing: PricingInfo = {
      retail_estimate: raw.retail_estimate,
      mail_order_estimate: raw.mail_order_estimate,
      generic_available: raw.generic_available,
      generic_estimate: raw.generic_estimate,
    };

    return {
      drug: raw.drug,
      pricing,
      savings_options: buildSavingsOptions(raw),
      estimated_member_savings: computeEstimatedSavings(raw),
      best_next_step: buildBestNextStep(raw),
      plan_context: DEFAULT_PLAN,
      member_summary: buildSavingsSummary(raw),
      next_steps: buildSavingsNextSteps(raw),
      disclaimer: SAVINGS_DISCLAIMER,
    };
  }
}
