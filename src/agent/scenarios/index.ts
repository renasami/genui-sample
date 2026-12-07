import * as company from "./company";
import * as compare from "./compare";
import type { Scenario } from "./types";

export type { Scenario, ScenarioCategory, ScenarioContext, ScenarioResult } from "./types";

/** サンプルとして一覧表示する順番 */
export const SCENARIOS: Scenario[] = [
  company.overview,
  company.revenueTrend,
  company.latestResults,
  company.segments,
  company.financialHealth,
  company.cashflow,
  company.dividend,
  company.dupont,
  company.turningPoints,
  compare.competitor,
  compare.marginCompare,
  compare.growthRanking,
  compare.valuation,
  compare.scorecard,
  compare.screening,
  compare.metricSwitcher,
  compare.help,
  compare.fallback,
];

export const FALLBACK = compare.fallback;

export function findScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
