"use client";

import { clsx } from "clsx";
import { Building2, PanelRightClose, PanelRightOpen, RotateCcw, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState, type PointerEvent } from "react";
import { AppHeader } from "@/components/app-header";
import { Composer } from "@/components/chat/composer";
import type { GenUIHandlers } from "@/components/chat/genui-view";
import { AgentMark } from "@/components/chat/message-item";
import { Thread } from "@/components/chat/thread";
import { SpeedToggle } from "@/components/speed-toggle";
import { CompanyIdSchema, type CompanyId } from "@/domain/schema";
import { useCompanies } from "@/hooks/queries";
import { useAgentChat } from "@/hooks/use-agent-chat";
import { formatValue } from "@/lib/format";
import { CompanyPage } from "./company-page";

const MIN_W = 320;
const MAX_W = 760;

/** 閲覧中の企業に合わせた質問候補（社名を含めず、閲覧中の企業がコンテキストとして使われる） */
const CONTEXT_PROMPTS: { prompt: string; scenarioId: string }[] = [
  { prompt: "この会社の概要を教えて", scenarioId: "overview" },
  { prompt: "財務は健全？", scenarioId: "financial-health" },
  { prompt: "競合と比較して", scenarioId: "competitor" },
  { prompt: "ROEを分解して", scenarioId: "dupont" },
  { prompt: "配当の推移は？", scenarioId: "dividend" },
  { prompt: "セグメント別の売上と利益は？", scenarioId: "segments" },
];

function Explorer({
  current,
  onSelect,
}: {
  current: CompanyId;
  onSelect: (id: CompanyId) => void;
}) {
  const { data } = useCompanies();
  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-surface md:flex">
      <p className="flex items-center gap-1.5 px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
        <Building2 className="size-3.5" />
        企業
      </p>
      <ul className="px-2">
        {(data ?? []).map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              className={clsx(
                "flex w-full flex-col rounded-md px-2 py-1.5 text-left",
                current === c.id ? "bg-accent-soft" : "hover:bg-surface-2",
              )}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-medium">
                <span className="size-2 rounded-full" style={{ background: c.color }} />
                {c.shortName}
                <span className="num ml-auto text-[10px] text-ink-3">{c.code}</span>
              </span>
              <span className="num pl-3.5 text-[11px] text-ink-3">
                {c.role} · {formatValue(c.stockPrice, "yen")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/**
 * サイドバー型: 企業ページ（左）を見ながら右パネルでエージェントに質問する。
 * 閲覧中の企業が context として送られるため、「財務は健全？」のように社名を省略できる。
 * パネル幅が狭いため、生成UIはコンテナクエリで1〜2列に詰めて表示される。
 */
export function Workspace() {
  const searchParams = useSearchParams();
  const [companyId, setCompanyId] = useState<CompanyId>(() => {
    const parsed = CompanyIdSchema.safeParse(searchParams.get("company"));
    return parsed.success ? parsed.data : "minato";
  });
  const [panelOpen, setPanelOpen] = useState(true);
  const [width, setWidth] = useState(420);
  const [speed, setSpeed] = useState(1);
  const chat = useAgentChat({ context: { surface: "sidebar", companyId }, speed });
  const { send } = chat;
  const { data: companies } = useCompanies();
  const current = companies?.find((c) => c.id === companyId);

  const selectCompany = useCallback((id: CompanyId) => {
    setCompanyId(id);
    window.history.replaceState(null, "", `/workspace?company=${id}`);
  }, []);

  const handlers: GenUIHandlers = useMemo(
    () => ({
      ask: (p) => send(p),
      openCompany: (id) => {
        const parsed = CompanyIdSchema.safeParse(id);
        if (parsed.success) selectCompany(parsed.data);
      },
    }),
    [send, selectCompany],
  );

  const ask = useCallback(
    (prompt: string, scenarioId?: string) => {
      setPanelOpen(true);
      send(prompt, scenarioId);
    },
    [send],
  );

  // パネル幅のドラッグ変更
  const dragRef = useRef<{ startX: number; startW: number } | null>(null);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragRef.current = { startX: e.clientX, startW: width };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const next = dragRef.current.startW + (dragRef.current.startX - e.clientX);
    setWidth(Math.max(MIN_W, Math.min(MAX_W, next)));
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader
        active="/workspace"
        right={
          <>
            <SpeedToggle value={speed} onChange={setSpeed} />
            <button
              type="button"
              onClick={() => setPanelOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs hover:bg-surface-2"
              aria-label="AIパネルの表示切替"
            >
              {panelOpen ? <PanelRightClose className="size-3.5" /> : <PanelRightOpen className="size-3.5" />}
              AI
            </button>
          </>
        }
      />
      <div className="relative flex min-h-0 flex-1">
        <Explorer current={companyId} onSelect={selectCompany} />

        <main className="scrollbar-thin min-w-0 flex-1 overflow-y-auto">
          <CompanyPage companyId={companyId} onAsk={ask} />
        </main>

        {panelOpen && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className="group relative hidden w-1 shrink-0 cursor-col-resize bg-line hover:bg-accent/40 lg:block"
            />
            <aside
              style={{ "--panel-w": `${width}px` } as React.CSSProperties}
              className="absolute inset-y-0 right-0 z-10 flex w-full max-w-md flex-col border-l border-line bg-bg shadow-2xl lg:static lg:w-[var(--panel-w)] lg:max-w-none lg:shadow-none"
            >
              <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
                <AgentMark className="size-5 rounded-md text-[9px]" />
                <span className="text-[13px] font-semibold">AIアシスタント</span>
                <div className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={chat.reset}
                    title="会話をリセット"
                    className="rounded p-1 text-ink-3 hover:bg-surface-2 hover:text-ink"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(false)}
                    title="閉じる"
                    className="rounded p-1 text-ink-3 hover:bg-surface-2 hover:text-ink"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              <Thread
                compact
                messages={chat.messages}
                handlers={handlers}
                empty={
                  <div className="flex flex-col gap-3 pt-2">
                    <p className="text-sm text-ink-2">
                      閲覧中の企業について質問できます。社名を省略すると
                      <strong className="font-semibold text-ink">{current?.shortName ?? "閲覧中の企業"}</strong>
                      が対象になります。
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {CONTEXT_PROMPTS.map((p) => (
                        <button
                          key={p.scenarioId}
                          type="button"
                          onClick={() => send(p.prompt, p.scenarioId)}
                          className="rounded-lg border border-line bg-surface px-3 py-2 text-left text-[13px] hover:border-accent/40 hover:bg-accent-soft/40"
                        >
                          {p.prompt}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-ink-3">
                      他にも「3社の営業利益率を比較して」「条件で3社をスクリーニングしたい」なども試せます。
                    </p>
                  </div>
                }
              />

              <div className="shrink-0 border-t border-line bg-surface p-2">
                {current && (
                  <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] text-ink-3">
                    <span className="size-1.5 rounded-full" style={{ background: current.color }} />
                    コンテキスト: <span className="font-medium text-ink-2">{current.shortName}</span>
                  </p>
                )}
                <Composer
                  compact
                  onSend={send}
                  onStop={chat.stop}
                  streaming={chat.isStreaming}
                  placeholder={`${current?.shortName ?? "この会社"}について質問…`}
                />
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
