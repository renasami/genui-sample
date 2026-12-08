"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { streamAgent, type AgentAnswer } from "@/agent/client";
import type { ChatRequest } from "@/agent/protocol";

export type { ToolState } from "@/agent/client";

export type UserMessage = { id: string; role: "user"; text: string };
export type AssistantMessage = AgentAnswer & {
  id: string;
  role: "assistant";
  /** この回答を生んだ質問（ノートへの貼り付け時に使う） */
  prompt: string;
};
export type ChatMessage = UserMessage | AssistantMessage;

type SendInput = { prompt: string; scenarioId?: string };

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * チャット用のフック。送信は React Query の useMutation で管理し、isPending を「応答中」として扱う。
 * ストリームの読み取りと spec の組み立ては streamAgent に任せる。
 */
export function useAgentChat(options: { context?: ChatRequest["context"]; speed?: number }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const mutation = useMutation({
    mutationFn: async ({ prompt, scenarioId }: SendInput) => {
      const id = uid();
      setMessages((prev) => [...prev, { id: uid(), role: "user", text: prompt }]);

      const controller = new AbortController();
      abortRef.current = controller;
      const { context, speed } = optionsRef.current;

      await streamAgent({
        request: { message: prompt, scenarioId, context },
        speed: speed ?? 1,
        signal: controller.signal,
        onUpdate: (answer) =>
          setMessages((prev) => {
            const next: AssistantMessage = { ...answer, id, role: "assistant", prompt };
            return prev.some((m) => m.id === id)
              ? prev.map((m) => (m.id === id ? next : m))
              : [...prev, next];
          }),
      });
      abortRef.current = null;
    },
  });

  // send は参照を安定させ、生成UIのアクションハンドラが再生成されないようにする
  const { mutate, isPending } = mutation;
  const pendingRef = useRef(isPending);
  useEffect(() => {
    pendingRef.current = isPending;
  }, [isPending]);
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
