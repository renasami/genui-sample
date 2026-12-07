"use client";

import { applySpecStreamPatch, type Spec } from "@json-render/core";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { ChunkSchema, type ChatRequest, type ToolStep } from "@/agent/protocol";

export type ToolState = { step: ToolStep; status: "running" | "done" };

export type UserMessage = { id: string; role: "user"; text: string };
export type AssistantMessage = {
  id: string;
  role: "assistant";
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
export type ChatMessage = UserMessage | AssistantMessage;

type SendInput = { prompt: string; scenarioId?: string };

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * /api/chat の NDJSON ストリームを読み、メッセージ（テキスト・ツール実行・UI spec）を組み立てるフック。
 * 送信は React Query の useMutation で管理し、isPending を「応答中」として扱う。
 */
export function useAgentChat(options: {
  context?: ChatRequest["context"];
  speed?: number;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const contextRef = useRef(options.context);
  contextRef.current = options.context;

  const update = useCallback((id: string, fn: (m: AssistantMessage) => AssistantMessage) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id && m.role === "assistant" ? fn(m) : m)),
    );
  }, []);

  const mutation = useMutation({
    mutationFn: async ({ prompt, scenarioId }: SendInput) => {
      const assistantId = uid();
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "user", text: prompt },
        {
          id: assistantId,
          role: "assistant",
          status: "streaming",
          tools: [],
          text: "",
          spec: null,
          patchCount: 0,
          startedAt: Date.now(),
        },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;
      const body: ChatRequest = { message: prompt, scenarioId, context: contextRef.current };
      const speed = options.speed ?? 1;

      // spec はパッチを当てるたびに複製し、React に変更を検知させる
      let spec: Record<string, unknown> = {};

      try {
        const res = await fetch(`/api/chat?speed=${speed}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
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
            const chunk = ChunkSchema.parse(JSON.parse(line));
            switch (chunk.type) {
              case "meta":
                update(assistantId, (m) => ({ ...m, scenarioId: chunk.scenarioId, title: chunk.title }));
                break;
              case "tool":
                update(assistantId, (m) => {
                  const state: ToolState = {
                    step: chunk.step,
                    status: chunk.status === "start" ? "running" : "done",
                  };
                  const idx = m.tools.findIndex((t) => t.step.id === chunk.step.id);
                  return {
                    ...m,
                    tools:
                      idx < 0 ? [...m.tools, state] : m.tools.map((t, i) => (i === idx ? state : t)),
                  };
                });
                break;
              case "text-delta":
                update(assistantId, (m) => ({ ...m, text: m.text + chunk.delta }));
                break;
              case "patch": {
                spec = structuredClone(spec);
                applySpecStreamPatch(spec, chunk.patch as Parameters<typeof applySpecStreamPatch>[1]);
                const snapshot = spec as unknown as Spec;
                update(assistantId, (m) => ({ ...m, spec: snapshot, patchCount: m.patchCount + 1 }));
                break;
              }
              case "error":
                throw new Error(chunk.message);
              case "done":
                update(assistantId, (m) => ({ ...m, status: "done", finishedAt: Date.now() }));
                break;
            }
          }
        }
      } catch (e) {
        const aborted = controller.signal.aborted;
        update(assistantId, (m) => ({
          ...m,
          status: aborted ? "stopped" : "error",
          error: aborted ? undefined : e instanceof Error ? e.message : String(e),
          finishedAt: Date.now(),
        }));
      } finally {
        abortRef.current = null;
      }
    },
  });

  // send は参照を安定させ、生成UIのアクションハンドラが再生成されないようにする
  const { mutate, isPending } = mutation;
  const pendingRef = useRef(isPending);
  pendingRef.current = isPending;
  const send = useCallback(
    (prompt: string, scenarioId?: string) => {
      const text = prompt.trim();
      if (!text || pendingRef.current) return;
      pendingRef.current = true;
      mutate({ prompt: text, scenarioId });
    },
    [mutate],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
  }, []);

  return { messages, send, stop, reset, isStreaming: isPending };
}
