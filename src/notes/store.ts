"use client";

/**
 * エクストリームノートのページストア。
 * サーバー不要で動かすため localStorage に保存する（Zod で検証して読み込む）。
 * React からは useSyncExternalStore で購読する。
 */
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { createSeedPages } from "./seed";

export const NotePageSchema = z.object({
  id: z.string(),
  title: z.string(),
  icon: z.string(),
  parentId: z.string().nullable(),
  /** BlockNote のブロック配列（スキーマは BlockNote 側で保証） */
  content: z.array(z.any()),
  createdAt: z.number(),
  updatedAt: z.number(),
});
export type NotePage = z.infer<typeof NotePageSchema>;

const StoreSchema = z.object({ version: z.literal(1), pages: z.array(NotePageSchema) });

const KEY = "extreme-note:v1";

type State = { pages: NotePage[] };

let state: State | null = null;
const listeners = new Set<() => void>();

const uid = () => Math.random().toString(36).slice(2, 10);

function load(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = StoreSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return { pages: parsed.data.pages };
    }
  } catch {
    // 壊れたデータは無視して初期化する
  }
  return { pages: createSeedPages() };
}

function ensure(): State {
  if (!state) {
    state = load();
    persist();
  }
  return state;
}

function persist() {
  if (!state) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ version: 1, pages: state.pages }));
  } catch (e) {
    console.warn("[notes] failed to save", e);
  }
}

function set(next: State) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

// 別タブでの変更を反映する
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    state = null;
    listeners.forEach((l) => l());
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** サーバー描画時・ハイドレーション前は null（localStorage が読めないため） */
export function useNotePages(): NotePage[] | null {
  return useSyncExternalStore(
    subscribe,
    () => ensure().pages,
    () => null,
  );
}

export const notesStore = {
  get pages() {
    return ensure().pages;
  },

  get(id: string) {
    return ensure().pages.find((p) => p.id === id);
  },

  create(input: Partial<Pick<NotePage, "title" | "icon" | "parentId" | "content">> = {}): NotePage {
    const now = Date.now();
    const page: NotePage = {
      id: uid(),
      title: input.title ?? "",
      icon: input.icon ?? "📄",
      parentId: input.parentId ?? null,
      content: input.content ?? [],
      createdAt: now,
      updatedAt: now,
    };
    set({ pages: [...ensure().pages, page] });
    return page;
  },

  update(id: string, patch: Partial<Pick<NotePage, "title" | "icon" | "content" | "parentId">>) {
    set({
      pages: ensure().pages.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p,
      ),
    });
  },

  /** ページ末尾にブロックを追加する（チャット画面から貼り付けるとき用） */
  appendBlocks(id: string, blocks: unknown[]) {
    const page = this.get(id);
    if (!page) return;
    this.update(id, { content: [...page.content, ...blocks] });
  },

  /** 子孫ページもまとめて削除する */
  remove(id: string) {
    const pages = ensure().pages;
    const doomed = new Set<string>([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const p of pages) {
        if (p.parentId && doomed.has(p.parentId) && !doomed.has(p.id)) {
          doomed.add(p.id);
          grew = true;
        }
      }
    }
    set({ pages: pages.filter((p) => !doomed.has(p.id)) });
  },

  /** 初期状態（サンプルページ）に戻す */
  reset() {
    set({ pages: createSeedPages() });
  },
};
