"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ScenarioSummarySchema } from "@/agent/client-schemas";
import {
  CompanySummarySchema,
  CompanyWithMetricsSchema,
  type CompanyId,
} from "@/domain/schema";

/** fetch → JSON → Zod 検証 */
async function getJson<T>(url: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return schema.parse(await res.json());
}

export const queryKeys = {
  companies: ["companies"] as const,
  company: (id: CompanyId) => ["companies", id] as const,
  scenarios: ["scenarios"] as const,
};

export function useCompanies() {
  return useQuery({
    queryKey: queryKeys.companies,
    queryFn: () => getJson("/api/companies", z.array(CompanySummarySchema)),
  });
}

export function useCompany(id: CompanyId) {
  return useQuery({
    queryKey: queryKeys.company(id),
    queryFn: () => getJson(`/api/companies/${id}`, CompanyWithMetricsSchema),
  });
}

export function useScenarios() {
  return useQuery({
    queryKey: queryKeys.scenarios,
    queryFn: () => getJson("/api/scenarios", z.array(ScenarioSummarySchema)),
    staleTime: Infinity,
  });
}
