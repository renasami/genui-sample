"use client";

import { MessageSquarePlus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { Composer } from "@/components/chat/composer";
import type { GenUIHandlers } from "@/components/chat/genui-view";
import { AgentMark } from "@/components/chat/message-item";
import { SampleCards, SampleList } from "@/components/chat/sample-list";
import { Thread } from "@/components/chat/thread";
import { SpeedToggle } from "@/components/speed-toggle";
import { useScenarios } from "@/hooks/queries";
import { useAgentChat } from "@/hooks/use-agent-chat";

/**
 * フルページ型: ChatGPT のような全画面チャット。
 * 生成UIを広い幅で表示できるため、表やチャートを並べた「レポート型」の回答に向く。
 */
export function FullPageChat() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialScenarioId = searchParams.get("scenario") ?? undefined;
  const initialPrompt = searchParams.get("q") ?? undefined;
  const [speed, setSpeed] = useState(1);
  const chat = useAgentChat({ context: { surface: "fullpage" }, speed });
  const { send } = chat;
  const { data: scenarios } = useScenarios();

  // URL で指定されたサンプルを一度だけ自動送信する
  const bootRef = useRef(false);
  useEffect(() => {
    if (bootRef.current) return;
    if (initialPrompt) {
      bootRef.current = true;
      send(initialPrompt);
    } else if (initialScenarioId && scenarios) {
      bootRef.current = true;
      const s = scenarios.find((x) => x.id === initialScenarioId);
      if (s) send(s.samplePrompt, s.id);
    }
  }, [initialPrompt, initialScenarioId, scenarios, send]);

  const handlers: GenUIHandlers = useMemo(
    () => ({
      ask: (p) => send(p),
      openCompany: (id) => router.push(`/workspace?company=${id}`),
    }),
    [send, router],
  );

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader active="/chat" right={<SpeedToggle value={speed} onChange={setSpeed} />} />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-surface lg:flex">
          <div className="p-3">
            <button
              type="button"
              onClick={chat.reset}
              className="flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm hover:bg-surface-2"
            >
              <MessageSquarePlus className="size-4" />
              新しいチャット
            </button>
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-2 pb-4">
            <p className="px-2 pb-2 text-[11px] text-ink-3">サンプル質問</p>
            <SampleList
              disabled={chat.isStreaming}
              onPick={(s) => chat.send(s.samplePrompt, s.id)}
            />
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <Thread
            messages={chat.messages}
            handlers={handlers}
            innerClassName="mx-auto w-full max-w-4xl px-4 py-8 md:px-8"
            empty={
              <div className="flex flex-col gap-6 pt-6">
                <div className="flex items-center gap-3">
                  <AgentMark className="size-10 text-sm" />
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">財務データについて質問してみましょう</h1>
                    <p className="text-sm text-ink-3">
                      回答はテキストに加えて、グラフ・表・操作可能なUIで返ってきます（モック応答）。
                    </p>
                  </div>
                </div>
                <SampleCards onPick={(s) => chat.send(s.samplePrompt, s.id)} columns={2} />
              </div>
            }
          />
          <div className="mx-auto w-full max-w-4xl px-4 pb-4 md:px-8">
            <Composer onSend={chat.send} onStop={chat.stop} streaming={chat.isStreaming} />
            <p className="mt-1.5 text-center text-[11px] text-ink-3">
              架空企業3社の架空データによるデモです。AIは呼び出していません。
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
