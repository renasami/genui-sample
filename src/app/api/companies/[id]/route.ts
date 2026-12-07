import { CompanyIdSchema } from "@/domain/schema";
import { getCompany } from "@/domain/metrics";

/** GET /api/companies/:id — 企業詳細（10期分の指標付き） */
export async function GET(_req: Request, ctx: RouteContext<"/api/companies/[id]">) {
  const { id } = await ctx.params;
  const parsed = CompanyIdSchema.safeParse(id);
  if (!parsed.success) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(getCompany(parsed.data));
}
