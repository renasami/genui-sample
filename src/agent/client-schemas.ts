import { z } from "zod";

/** /api/scenarios のレスポンス */
export const ScenarioSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.enum(["企業分析", "比較・ランキング", "インタラクティブ", "エージェント"]),
  samplePrompt: z.string(),
  uiHint: z.string(),
});
export type ScenarioSummary = z.infer<typeof ScenarioSummarySchema>;
