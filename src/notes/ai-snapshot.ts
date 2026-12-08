/**
 * ノートに貼り付けた AI 回答のスナップショット。
 * BlockNote のブロック props はプリミティブ値しか持てないため、JSON 文字列として data に保存する。
 */
import type { Spec } from "@json-render/core";
import { z } from "zod";
import type { AgentAnswer } from "@/agent/client";

export const AiSnapshotSchema = z.object({
  title: z.string().optional(),
  scenarioId: z.string().optional(),
  text: z.string(),
  spec: z.any().nullable(),
  createdAt: z.number(),
});
export type AiSnapshot = Omit<z.infer<typeof AiSnapshotSchema>, "spec"> & { spec: Spec | null };

export type AiBlockStatus = "draft" | "queued" | "done";

export function toSnapshot(answer: AgentAnswer): AiSnapshot {
  return {
    title: answer.title,
    scenarioId: answer.scenarioId,
    text: answer.text,
    spec: answer.spec,
    createdAt: answer.finishedAt ?? Date.now(),
  };
}

export function parseSnapshot(data: string): AiSnapshot | null {
  if (!data) return null;
  try {
    const parsed = AiSnapshotSchema.safeParse(JSON.parse(data));
    return parsed.success ? (parsed.data as AiSnapshot) : null;
  } catch {
    return null;
  }
}

/** スナップショットを AnswerView で表示できる形に戻す */
export function snapshotToAnswer(s: AiSnapshot): AgentAnswer {
  return {
    status: "done",
    title: s.title,
    scenarioId: s.scenarioId,
    tools: [],
    text: s.text,
    spec: s.spec,
    patchCount: 0,
    startedAt: s.createdAt,
  };
}

/** BlockNote に挿入する AI 回答ブロック（PartialBlock） */
export function aiAnswerBlock(
  prompt: string,
  opts: { answer?: AgentAnswer; status?: AiBlockStatus; scenarioId?: string } = {},
) {
  return {
    type: "aiAnswer" as const,
    props: {
      prompt,
      scenarioId: opts.scenarioId ?? opts.answer?.scenarioId ?? "",
      status: opts.status ?? (opts.answer ? "done" : "draft"),
      data: opts.answer ? JSON.stringify(toSnapshot(opts.answer)) : "",
    },
  };
}
