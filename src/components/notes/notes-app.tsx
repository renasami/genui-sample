"use client";

import { ActionIcon, Breadcrumbs, Button, Popover, SimpleGrid, Skeleton, Text, Textarea, Tooltip, UnstyledButton } from "@mantine/core";
import { PanelRightClose, PanelRightOpen, RotateCcw, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppHeader } from "@/components/app-header";
import { Composer } from "@/components/chat/composer";
import type { GenUIHandlers } from "@/components/chat/genui-view";
import { AgentMark } from "@/components/chat/message-item";
import { Thread } from "@/components/chat/thread";
import { useAgentChat } from "@/hooks/use-agent-chat";
import { notesStore, useNotePages, type NotePage } from "@/notes/store";
import { NoteInsertContext } from "./add-to-note";
import type { NoteEditorHandle } from "./note-editor";
import { PageTree } from "./page-tree";

// BlockNote は DOM 前提のためクライアントでのみ読み込む
const NoteEditor = dynamic(() => import("./note-editor"), {
  ssr: false,
  loading: () => <EditorSkeleton />,
});

const ICONS = ["📄", "📊", "📈", "📉", "💹", "🏢", "🔍", "📝", "✅", "💡", "⚔️", "🎯", "🧾", "💰", "🗂️", "⭐"];

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-[54px]">
      <Skeleton h={18} w="70%" />
      <Skeleton h={18} w="90%" />
      <Skeleton h={160} radius="lg" />
    </div>
  );
}

function PageHeader({ page, pages }: { page: NotePage; pages: NotePage[] }) {
  const trail: NotePage[] = [];
  let cur = pages.find((p) => p.id === page.parentId);
  while (cur) {
    trail.unshift(cur);
    const parentId: string | null = cur.parentId;
    cur = pages.find((p) => p.id === parentId);
  }
  const [title, setTitle] = useState(page.title);
  const [iconOpen, setIconOpen] = useState(false);

  return (
    <div className="flex flex-col gap-2 px-[54px] pb-2 pt-10">
      {trail.length > 0 && (
        <Breadcrumbs separator="/" separatorMargin={6} className="text-xs">
          {trail.map((p) => (
            <Link key={p.id} href={`/notes/${p.id}`} className="text-xs text-ink-3 hover:text-ink">
              {p.icon} {p.title || "無題"}
            </Link>
          ))}
        </Breadcrumbs>
      )}
      <Popover opened={iconOpen} onChange={setIconOpen} position="bottom-start" withinPortal shadow="md">
        <Popover.Target>
          <UnstyledButton
            onClick={() => setIconOpen((v) => !v)}
            className="w-fit rounded-lg p-1 text-5xl leading-none hover:bg-surface-2"
            aria-label="アイコンを変更"
          >
            {page.icon}
          </UnstyledButton>
        </Popover.Target>
        <Popover.Dropdown>
          <SimpleGrid cols={8} spacing={4}>
            {ICONS.map((i) => (
              <UnstyledButton
                key={i}
                onClick={() => {
                  notesStore.update(page.id, { icon: i });
                  setIconOpen(false);
                }}
                className="rounded p-1 text-xl hover:bg-surface-2"
              >
                {i}
              </UnstyledButton>
            ))}
          </SimpleGrid>
        </Popover.Dropdown>
      </Popover>
      <Textarea
        variant="unstyled"
        autosize
        minRows={1}
        placeholder="無題"
        value={title}
        onChange={(e) => {
          setTitle(e.currentTarget.value);
          notesStore.update(page.id, { title: e.currentTarget.value });
        }}
        styles={{ input: { fontSize: 36, fontWeight: 700, lineHeight: 1.25, padding: 0, letterSpacing: "-0.01em" } }}
        aria-label="ページタイトル"
      />
      <Text size="xs" c="dimmed">
        最終更新 {new Date(page.updatedAt).toLocaleString("ja-JP")}
      </Text>
    </div>
  );
}

function AiPanel({
  page,
  editorRef,
  onClose,
}: {
  page: NotePage;
  editorRef: React.RefObject<NoteEditorHandle | null>;
  onClose: () => void;
}) {
  const router = useRouter();
  const chat = useAgentChat({ context: { surface: "sidebar" } });
  const { send } = chat;
  const handlers: GenUIHandlers = useMemo(
    () => ({ ask: (p) => send(p), openCompany: (id) => router.push(`/workspace?company=${id}`) }),
    [send, router],
  );
  const ctx = useMemo(
    () => ({ pageTitle: page.title, insert: (b: unknown[]) => editorRef.current?.insertBlocks(b) }),
    [page.title, editorRef],
  );

  return (
    <aside className="flex w-[400px] shrink-0 flex-col border-l border-line bg-bg">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
        <AgentMark className="size-5 rounded-md text-[9px]" />
        <span className="text-[13px] font-semibold">AIアシスタント</span>
        <div className="ml-auto flex items-center gap-1">
          <Tooltip label="会話をリセット">
            <ActionIcon variant="subtle" color="gray" size="sm" onClick={chat.reset}>
              <RotateCcw size={14} />
            </ActionIcon>
          </Tooltip>
          <ActionIcon variant="subtle" color="gray" size="sm" onClick={onClose} aria-label="閉じる">
            <X size={14} />
          </ActionIcon>
        </div>
      </div>
      <NoteInsertContext.Provider value={ctx}>
        <Thread
          compact
          messages={chat.messages}
          handlers={handlers}
          empty={
            <div className="flex flex-col gap-2 pt-2">
              <Text size="sm" c="dimmed">
                質問すると、回答の下の「このページに挿入」でグラフごとノートに貼り付けられます。
              </Text>
              {["3社の営業利益率の推移を比較して", "ハルカHRの財務は健全？倒産リスクはない？", "3社を成長性・収益性・安全性などで総合評価して"].map(
                (q) => (
                  <Button key={q} variant="default" justify="flex-start" size="xs" onClick={() => send(q)}>
                    {q}
                  </Button>
                ),
              )}
            </div>
          }
        />
      </NoteInsertContext.Provider>
      <div className="shrink-0 border-t border-line bg-surface p-2">
        <Composer compact onSend={send} onStop={chat.stop} streaming={chat.isStreaming} />
      </div>
    </aside>
  );
}

/**
 * エクストリームノート: ブロックエディタ + AI 回答の貼り付け。
 * 左にページツリー、中央にエディタ、右に AI パネル。
 */
export function NotesApp() {
  const router = useRouter();
  const params = useParams<{ pageId?: string }>();
  const pages = useNotePages();
  const [panelOpen, setPanelOpen] = useState(false);
  const editorRef = useRef<NoteEditorHandle | null>(null);

  const page = pages?.find((p) => p.id === params.pageId);

  // /notes や存在しないページは先頭ページへ
  useEffect(() => {
    if (pages && !page && pages.length > 0) router.replace(`/notes/${pages[0].id}`);
  }, [pages, page, router]);

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader
        active="/notes"
        right={
          <Button
            size="xs"
            variant={panelOpen ? "light" : "default"}
            leftSection={panelOpen ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
            onClick={() => setPanelOpen((v) => !v)}
          >
            AI
          </Button>
        }
      />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-line bg-surface md:block">
          {pages ? (
            <PageTree key={pages.length} pages={pages} currentId={page?.id} />
          ) : (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} h={24} />
              ))}
            </div>
          )}
        </aside>

        <main className="scrollbar-thin min-w-0 flex-1 overflow-y-auto bg-surface">
          {page ? (
            <div key={page.id} className="mx-auto w-full max-w-4xl pb-40">
              <PageHeader page={page} pages={pages!} />
              <NoteEditor
                handleRef={editorRef}
                initialContent={page.content}
                onChange={(content) => notesStore.update(page.id, { content })}
              />
            </div>
          ) : pages && pages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3">
              <Text c="dimmed">ページがありません</Text>
              <Button onClick={() => router.push(`/notes/${notesStore.create().id}`)}>新規ページ</Button>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl pt-10">
              <EditorSkeleton />
            </div>
          )}
        </main>

        {panelOpen && page && (
          <AiPanel page={page} editorRef={editorRef} onClose={() => setPanelOpen(false)} />
        )}
      </div>
    </div>
  );
}
