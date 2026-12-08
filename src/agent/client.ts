/**
 * /api/chat のストリームを読み、回答（ツール実行・テキスト・UI spec）を組み立てるクライアント。
 * チャット画面とノートの AI ブロックの両方から使う。
 */
import type { Spec } from "@json-render/core";
import { applyPatchImmutable } from "@/lib/immutable-patch";
import { ChunkSchema, type ChatRequest, type Chunk, type ToolStep } from "./protocol";

export type ToolState = { step: ToolStep; status: "running" | "done" };

export type AgentAnswer = {
  status: "streaming" | "done" | "error" | "stopped";
  scenarioId?: string;
  title?: string;
  tools: ToolState[];
  text: string;
  spec: Spec | null;
  patchCount: number;
  startedAt: number;
  finishedAt?: number;
  error?: string;
};

export const emptyAnswer = (): AgentAnswer => ({
  status: "streaming",
  tools: [],
  text: "",
  spec: null,
  patchCount: 0,
  startedAt: Date.now(),
});

/** チャンク1つを回答に反映する（純粋関数） */
export function reduceChunk(a: AgentAnswer, chunk: Chunk): AgentAnswer {
  switch (chunk.type) {
    case "meta":
      return { ...a, scenarioId: chunk.scenarioId, title: chunk.title };
    case "tool": {
      const state: ToolState = {
        step: chunk.step,
        status: chunk.status === "start" ? "running" : "done",
      };
      const idx = a.tools.findIndex((t) => t.step.id === chunk.step.id);
      return {
        ...a,
        tools: idx < 0 ? [...a.tools, state] : a.tools.map((t, i) => (i === idx ? state : t)),
      };
    }
    case "text-delta":
      return { ...a, text: a.text + chunk.delta };
    case "patch":
      // 構造共有でパッチを当てる（変更のない要素は参照が変わらず再描画・再アニメーションされない）
      return {
        ...a,
        spec: applyPatchImmutable((a.spec ?? {}) as Spec, chunk.patch),
        patchCount: a.patchCount + 1,
      };
    case "done":
      return { ...a, status: "done", finishedAt: Date.now() };
    case "error":
      return { ...a, status: "error", error: chunk.message, finishedAt: Date.now() };
  }
}

/**
 * エージェントに質問し、チャンクを受け取るたびに onUpdate で途中経過を通知する。
 * 中断（signal）時は status: "stopped" で終わる。
 */
export async function streamAgent({
  request,
  speed = 1,
  signal,
  onUpdate,
}: {
  request: ChatRequest;
  speed?: number;
  signal?: AbortSignal;
  onUpdate: (answer: AgentAnswer) => void;
}): Promise<AgentAnswer> {
  let answer = emptyAnswer();
  onUpdate(answer);
  try {
    const res = await fetch(`/api/chat?speed=${speed}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        answer = reduceChunk(answer, ChunkSchema.parse(JSON.parse(line)));
        onUpdate(answer);
      }
    }
    if (answer.status === "streaming") {
      answer = { ...answer, status: "done", finishedAt: Date.now() };
      onUpdate(answer);
    }
  } catch (e) {
    answer = {
      ...answer,
      status: signal?.aborted ? "stopped" : "error",
      error: signal?.aborted ? undefined : e instanceof Error ? e.message : String(e),
      finishedAt: Date.now(),
    };
    onUpdate(answer);
  }
  return answer;
}
