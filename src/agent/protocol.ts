/**
 * チャットAPI（/api/chat）のリクエスト・ストリームの型定義。
 * クライアント・サーバー双方で同じ Zod スキーマを使って検証する。
 *
 * ストリームは NDJSON（1行1チャンク）で、以下の順に流れる想定:
 *   meta → tool(start/end)* → text-delta* → patch* → done
 * patch は json-render の SpecStream と同じ RFC 6902 JSON Patch。
 */
import { z } from "zod";
import { CompanyIdSchema } from "@/domain/schema";

export const ChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  /** サンプル質問から送った場合はシナリオIDを指定してマッチングを省略する */
  scenarioId: z.string().optional(),
  context: z
    .object({
      /** サイドバー型で閲覧中の企業。質問に社名がない場合の既定値になる */
      companyId: CompanyIdSchema.optional(),
      surface: z.enum(["fullpage", "sidebar"]).optional(),
    })
    .optional(),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const JsonPatchSchema = z.object({
  op: z.enum(["add", "remove", "replace", "move", "copy", "test"]),
  path: z.string(),
  value: z.unknown().optional(),
  from: z.string().optional(),
});

export const ToolStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  label: z.string(),
});
export type ToolStep = z.infer<typeof ToolStepSchema>;

export const ChunkSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("meta"),
    scenarioId: z.string(),
    title: z.string(),
  }),
  z.object({ type: z.literal("tool"), status: z.enum(["start", "end"]), step: ToolStepSchema }),
  z.object({ type: z.literal("text-delta"), delta: z.string() }),
  z.object({ type: z.literal("patch"), patch: JsonPatchSchema }),
  z.object({ type: z.literal("done") }),
  z.object({ type: z.literal("error"), message: z.string() }),
]);
export type Chunk = z.infer<typeof ChunkSchema>;
