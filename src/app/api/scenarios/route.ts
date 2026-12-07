import { SCENARIOS } from "@/agent/scenarios";

/** GET /api/scenarios — サンプル質問の一覧 */
export function GET() {
  return Response.json(
    SCENARIOS.map(({ id, title, category, samplePrompt, uiHint }) => ({
      id,
      title,
      category,
      samplePrompt,
      uiHint,
    })),
  );
}
