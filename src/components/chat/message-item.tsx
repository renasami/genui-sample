"use client";

import { clsx } from "clsx";
import { Braces, Check, Copy, Loader2, Wrench } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { AgentAnswer } from "@/agent/client";
import type { ChatMessage } from "@/hooks/use-agent-chat";
import { AddToNoteButton } from "@/components/notes/add-to-note";
import { RichText } from "@/genui/components/primitives";
import { GenUIView, type GenUIHandlers } from "./genui-view";

export function AgentMark({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-ink text-[11px] font-bold text-bg",
        className,
      )}
      aria-hidden
    >
      AI
    </span>
  );
}

function ToolSteps({ tools }: { tools: AgentAnswer["tools"] }) {
  if (tools.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {tools.map(({ step, status }) => (
        <li key={step.id} className="flex items-center gap-2 text-xs text-ink-3">
          {status === "running" ? (
            <Loader2 className="size-3.5 animate-spin text-accent" />
          ) : (
            <Check className="size-3.5 text-positive" />
          )}
          <code className="num rounded bg-surface-2 px-1 py-px text-[10px] text-ink-2">
            {step.name}
          </code>
          <span className="truncate">{step.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** 次の UI 要素が届くまでの「生成中」表示 */
function GeneratingSkeleton({ started }: { started: boolean }) {
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <p className="flex items-center gap-1.5 text-[11px] text-ink-3">
        <Loader2 className="size-3 animate-spin" />
        {started ? "UIを生成しています…" : "回答に使うUIを組み立てています…"}
      </p>
      <div className="genui-skeleton h-24 rounded-xl" />
    </div>
  );
}

function SpecInspector({ message }: { message: AgentAnswer }) {
  const [copied, setCopied] = useState(false);
  const json = JSON.stringify(message.spec, null, 2);
  return (
    <div className="relative mt-2 overflow-hidden rounded-lg border border-line bg-[#14141a] text-[11px] text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-slate-400">
        <span className="num">
          spec · {Object.keys(message.spec?.elements ?? {}).length} elements · {message.patchCount}{" "}
          patches
        </span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(json);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="inline-flex items-center gap-1 hover:text-white"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="scrollbar-thin max-h-80 overflow-auto p-3 font-mono leading-relaxed">{json}</pre>
    </div>
  );
}

/**
 * エージェントの回答（ツール実行・テキスト・生成UI）を表示する。
 * チャットのメッセージとノートの AI ブロックの両方で使う。
 */
export function AnswerView({
  answer: message,
  handlers,
  actions,
}: {
  answer: AgentAnswer;
  handlers: GenUIHandlers;
  /** フッターに並べる追加の操作（ノートに追加など） */
  actions?: ReactNode;
}) {
  const [showSpec, setShowSpec] = useState(false);
  const streaming = message.status === "streaming";
  const thinking = streaming && !message.text && message.tools.length === 0;
  const elapsed =
    message.finishedAt !== undefined
      ? ((message.finishedAt - message.startedAt) / 1000).toFixed(1)
      : null;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5">
      {thinking && (
        <p className="flex items-center gap-2 text-sm text-ink-3">
          <Loader2 className="size-4 animate-spin" />
          質問の意図を解析しています…
        </p>
      )}
      <ToolSteps tools={message.tools} />
      {message.text && (
        <p
          className={clsx(
            "text-sm leading-relaxed text-ink",
            streaming && !message.spec && "caret",
          )}
        >
          <RichText text={message.text} />
        </p>
      )}
      {message.spec && (
        <GenUIView spec={message.spec} loading={streaming} handlers={handlers} />
      )}
      {streaming && message.text && <GeneratingSkeleton started={!!message.spec?.root} />}
      {message.status === "error" && (
        <p className="rounded-lg border border-negative/30 bg-negative-soft px-3 py-2 text-sm text-negative">
          エラーが発生しました: {message.error}
        </p>
      )}
      {message.status === "stopped" && <p className="text-xs text-ink-3">（応答を停止しました）</p>}
      {!streaming && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-3">
          {message.title && (
            <span className="inline-flex items-center gap-1">
              <Wrench className="size-3" />
              {message.title}
            </span>
          )}
          {elapsed && <span className="num">{elapsed}s</span>}
          {message.spec && (
            <button
              type="button"
              onClick={() => setShowSpec((v) => !v)}
              className={clsx(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-surface-2",
                showSpec && "bg-surface-2 text-ink",
              )}
            >
              <Braces className="size-3" />
              {showSpec ? "spec を隠す" : "spec を見る"}
            </button>
          )}
          {actions}
        </div>
      )}
      {showSpec && <SpecInspector message={message} />}
    </div>
  );
}

export function MessageItem({
  message,
  handlers,
  compact,
}: {
  message: ChatMessage;
  handlers: GenUIHandlers;
  compact?: boolean;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p
          className={clsx(
            "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-2 text-sm text-bg",
          )}
        >
          {message.text}
        </p>
      </div>
    );
  }
  return (
    <div className={clsx("flex min-w-0", compact ? "gap-0" : "gap-3")}>
      {!compact && <AgentMark className="mt-0.5" />}
      <AnswerView
        answer={message}
        handlers={handlers}
        actions={message.status === "done" && <AddToNoteButton message={message} />}
      />
    </div>
  );
}
