// Single source of truth for all ATS domain types.

/** Hiring pipeline stages, in board order. */
export type Stage =
  "initial_call" | "screened" | "teams_interview" | "offer_reject";

/** Salary model — only relevant when country === 'IN'. */
export type SalaryModel = "employee" | "ic";

/** Unit a salary value is expressed in. Derived from country + model. */
export type SalaryUnit = "lpa" | "annual" | "hourly";

export interface Candidate {
  id: string;
  name: string;
  jobTitle: string;
  /** ISO country code, e.g. 'IN', 'US'. */
  country: string;
  /** Required only when country === 'IN'; cleared otherwise. */
  salaryModel?: SalaryModel;
  currentSalary: number;
  expectedSalary: number;
  /** Derived from country + model (see lib/currency.ts). */
  salaryUnit: SalaryUnit;
  noticePeriod: string;
  stage: Stage;

  // Interview fields — added when a candidate is moved to Teams Interview.
  interviewDate?: string;
  technicalAssessmentNotes?: string;
  workAuthorization?: string;
  clientNextSteps?: string;

  createdAt: string;
  updatedAt: string;
}

/** Ordered stage metadata used to render the board columns. */
export const STAGES: ReadonlyArray<{ id: Stage; label: string }> = [
  { id: "initial_call", label: "Initial Call" },
  { id: "screened", label: "Screened" },
  { id: "teams_interview", label: "Teams Interview" },
  { id: "offer_reject", label: "Offer/Reject" },
];

export const STAGE_LABELS: Record<Stage, string> = {
  initial_call: "Initial Call",
  screened: "Screened",
  teams_interview: "Teams Interview",
  offer_reject: "Offer/Reject",
};
