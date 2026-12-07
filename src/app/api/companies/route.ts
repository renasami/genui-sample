import { COMPANIES, toSummary } from "@/domain/metrics";

/** GET /api/companies — 企業一覧（サマリ） */
export function GET() {
  return Response.json(COMPANIES.map(toSummary));
}
