"use client";

/**
 * チャットの回答を「エクストリームノート」に貼り付けるボタン。
 *
 * - ノート画面の AI パネル内では NoteInsertContext 経由で「このページに挿入」できる
 * - それ以外（フルページ/サイドバー）ではページを選んで末尾に追加する
 */
import { Anchor, Button, Menu, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { FilePlus2, NotebookPen } from "lucide-react";
import Link from "next/link";
import { createContext, useContext } from "react";
import type { AssistantMessage } from "@/hooks/use-agent-chat";
import { aiAnswerBlock } from "@/notes/ai-snapshot";
import { notesStore, useNotePages } from "@/notes/store";

export const NoteInsertContext = createContext<{
  pageTitle: string;
  insert: (blocks: unknown[]) => void;
} | null>(null);

function blocksFor(message: AssistantMessage) {
  return [aiAnswerBlock(message.prompt, { answer: message })];
}

function notifyAdded(pageId: string, title: string) {
  notifications.show({
    color: "ink",
    title: "ノートに追加しました",
    message: (
      <Text size="sm">
        「{title || "無題"}」の末尾に追加しました。{" "}
        <Anchor component={Link} href={`/notes/${pageId}`} size="sm">
          開く
        </Anchor>
      </Text>
    ),
  });
}

export function AddToNoteButton({ message }: { message: AssistantMessage }) {
  const ctx = useContext(NoteInsertContext);
  const pages = useNotePages();

  if (ctx) {
    return (
      <Button
        size="compact-xs"
        variant="light"
        leftSection={<NotebookPen size={12} />}
        onClick={() => {
          ctx.insert(blocksFor(message));
          notifications.show({ color: "ink", message: `「${ctx.pageTitle || "無題"}」に挿入しました` });
        }}
      >
        このページに挿入
      </Button>
    );
  }

  return (
    <Menu position="bottom-start" withinPortal shadow="md" width={260}>
      <Menu.Target>
        <Button size="compact-xs" variant="light" leftSection={<NotebookPen size={12} />}>
          ノートに追加
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>エクストリームノートに貼り付け</Menu.Label>
        {(pages ?? []).map((p) => (
          <Menu.Item
            key={p.id}
            leftSection={<span>{p.icon}</span>}
            onClick={() => {
              notesStore.appendBlocks(p.id, blocksFor(message));
              notifyAdded(p.id, p.title);
            }}
          >
            <Text size="sm" truncate>
              {p.title || "無題"}
            </Text>
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item
          leftSection={<FilePlus2 size={14} />}
          onClick={() => {
            const page = notesStore.create({
              title: message.title ?? message.prompt.slice(0, 30),
              icon: "📈",
              content: [
                { type: "paragraph", content: `Q. ${message.prompt}` },
                ...blocksFor(message),
              ],
            });
            notifyAdded(page.id, page.title);
          }}
        >
          新しいページに追加
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
