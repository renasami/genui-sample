"use client";

import { clsx } from "clsx";
import { useEffect, useRef, type ReactNode } from "react";
import type { ChatMessage } from "@/hooks/use-agent-chat";
import type { GenUIHandlers } from "./genui-view";
import { MessageItem } from "./message-item";

/** メッセージ一覧。末尾付近を見ている間はストリーミングに合わせて自動スクロールする */
export function Thread({
  messages,
  handlers,
  compact,
  empty,
  className,
  innerClassName,
}: {
  messages: ChatMessage[];
  handlers: GenUIHandlers;
  compact?: boolean;
  empty?: ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <div
      ref={scrollRef}
      onScroll={(e) => {
        const el = e.currentTarget;
        stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
      }}
      className={clsx("scrollbar-thin min-h-0 flex-1 overflow-y-auto", className)}
    >
      <div className={clsx("flex flex-col", compact ? "gap-5 p-3" : "gap-7", innerClassName)}>
        {messages.length === 0
          ? empty
          : messages.map((m) => (
              <MessageItem key={m.id} message={m} handlers={handlers} compact={compact} />
            ))}
      </div>
    </div>
  );
}
