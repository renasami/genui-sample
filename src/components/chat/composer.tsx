"use client";

import { clsx } from "clsx";
import { ArrowUp, Square } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

export function Composer({
  onSend,
  onStop,
  streaming,
  placeholder = "企業の財務について質問する…",
  compact,
}: {
  onSend: (text: string) => void;
  onStop: () => void;
  streaming: boolean;
  placeholder?: string;
  compact?: boolean;
}) {
  const [value, setValue] = useState("");

  const submit = () => {
    if (!value.trim() || streaming) return;
    onSend(value);
    setValue("");
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // IME 変換中の Enter では送信しない
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 shadow-[0_2px_12px_rgba(0,0,0,0.04)] focus-within:border-accent/40"
    >
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={compact ? 1 : 2}
        aria-label="メッセージ"
        className="scrollbar-thin max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-ink-3"
      />
      {streaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="停止"
          className="inline-flex size-9 items-center justify-center rounded-xl bg-surface-2 text-ink hover:bg-line"
        >
          <Square className="size-3.5 fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          aria-label="送信"
          disabled={!value.trim()}
          className={clsx(
            "inline-flex size-9 items-center justify-center rounded-xl transition-colors",
            value.trim() ? "bg-ink text-bg hover:bg-ink/85" : "bg-surface-2 text-ink-3",
          )}
        >
          <ArrowUp className="size-4" />
        </button>
      )}
    </form>
  );
}
