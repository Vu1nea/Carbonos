// TypeScript mirrors of the CarbonOS backend response shapes.
// Keep in sync with backend/app/aggregations.py + budgets.py + main.py.

export interface NamedKg {
  name: string;
  kg: number;
}

export interface DeveloperRow extends NamedKg {
  team: string;
  calls: number;
  tier: string; // dominant model tier: "premium" | "standard" | "mini" | "unknown"
}

export interface UseCaseRow extends NamedKg {
  pct: number;
}

export interface TrendPoint {
  date: string;
  kg: number;
}

export interface GreenScorePoint {
  date: string;
  score: number;
}

/** One row per date; keys beyond `date` are use-case names → kg for that day. */
export type UseCaseTrendPoint = { date: string } & Record<string, number | string>;

export interface ProviderScorecardRow {
  provider: string;
  kg: number;
  tokens: number;
  transparencyScore: number;
}

export type ModelRow = NamedKg;

export interface BudgetRow {
  team: string;
  budget: number;
  actual: number;
  pct: number;
  mode: BudgetMode;
  status: BudgetStatus;
  overBudget: boolean;
}

export type BudgetMode = "advisory" | "soft" | "hard";
export type BudgetStatus = "green" | "yellow" | "red";

export interface Deltas {
  totalKgPct: number;
  greenScorePct: number;
}

export interface Methodology {
  pue: number;
  carbonIntensityGPerKwh: number;
}

export interface DashboardResponse {
  totalKg: number;
  totalTokens: number;
  totalCostUsd: number;
  rowCount: number;
  greenAiScore: number;
  teamsOverBudget: number;
  emissionsByDev: DeveloperRow[];
  emissionsByTeam: NamedKg[];
  emissionsByModel: ModelRow[];
  emissionsByUseCase: UseCaseRow[];
  emissionsTrend: TrendPoint[];
  greenScoreTrend: GreenScorePoint[];
  useCaseTrend: UseCaseTrendPoint[];
  deltas: Deltas;
  providerScorecard: ProviderScorecardRow[];
  teamBudgets: BudgetRow[];
  methodology: Methodology;
}

export interface BudgetsResponse {
  budgets: BudgetRow[];
}

export type UserRole = "admin" | "manager" | "developer";

export interface User {
  email: string;
  role: UserRole;
  team: string;
  name: string;
}

export interface UsersResponse {
  users: User[];
}

export interface ChatResponse {
  reply: string;
  source: "gemini" | "fallback";
}

export interface HealthResponse {
  status: string;
  events_stored: number;
}

export interface UploadResponse {
  status: string;
  rows_processed: number;
}

export interface SetBudgetResponse {
  status: string;
  team: string;
  budget_kg: number;
  mode: BudgetMode;
}
