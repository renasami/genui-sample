"use client";

import "@blocknote/mantine/style.css";
import { BlockNoteSchema, defaultBlockSpecs, filterSuggestionItems, insertOrUpdateBlockForSlashMenu } from "@blocknote/core";
import { ja } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import {
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from "@blocknote/react";
import { Sparkles } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { createAiAnswerBlock } from "./ai-block";

export const noteSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    aiAnswer: createAiAnswerBlock(),
  },
});

export type NoteEditorHandle = {
  /** カーソル位置（なければ末尾）の後ろにブロックを挿入する */
  insertBlocks: (blocks: unknown[]) => void;
};

/**
 * エクストリームノートのエディタ本体（BlockNote + Mantine UI）。
 * 変更はデバウンスして onChange で親に渡す。
 */
export default function NoteEditor({
  initialContent,
  onChange,
  handleRef,
}: {
  initialContent: unknown[];
  onChange: (content: unknown[]) => void;
  /** next/dynamic 越しに ref を渡すため通常の prop で受け取る */
  handleRef?: Ref<NoteEditorHandle>;
}) {
  const editor = useCreateBlockNote({
    schema: noteSchema,
    dictionary: {
      ...ja,
      placeholders: {
        ...ja.placeholders,
        default: "「/」でコマンド、「/AI」で AI に質問",
      },
    },
    // BlockNote は空配列を受け付けないため、空ページは undefined（空の段落1つ）にする
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    initialContent: initialContent.length ? (initialContent as any) : undefined,
  });

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // 入力のたびに localStorage へ書くと重いのでまとめて保存する
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = false;
    const flush = () => {
      pending = false;
      onChangeRef.current(editor.document);
    };
    const unsubscribe = editor.onChange(() => {
      pending = true;
      clearTimeout(timer);
      timer = setTimeout(flush, 400);
    });
    return () => {
      clearTimeout(timer);
      // ページ切替時に未保存の変更があれば書き出す
      if (pending) flush();
      unsubscribe?.();
    };
  }, [editor]);

  useImperativeHandle(
    handleRef,
    () => ({
      insertBlocks: (blocks) => {
        const doc = editor.document;
        const anchor = editor.getTextCursorPosition()?.block ?? doc[doc.length - 1];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const inserted = editor.insertBlocks(blocks as any, anchor, "after");
        const last = inserted[inserted.length - 1];
        if (last) {
          requestAnimationFrame(() =>
            document
              .querySelector(`[data-id="${last.id}"]`)
              ?.scrollIntoView({ behavior: "smooth", block: "center" }),
          );
        }
      },
    }),
    [editor],
  );

  return (
    <BlockNoteView editor={editor} theme="light" slashMenu={false} className="extreme-note">
      <SuggestionMenuController
        triggerCharacter="/"
        getItems={async (query) =>
          filterSuggestionItems(
            [
              {
                title: "AIに質問",
                subtext: "財務データについて質問し、グラフ付きの回答を挿入",
                aliases: ["ai", "えーあい", "しつもん", "質問", "グラフ", "chart"],
                group: "AI",
                icon: <Sparkles size={18} />,
                onItemClick: () =>
                  insertOrUpdateBlockForSlashMenu(editor, {
                    type: "aiAnswer",
                    props: { status: "draft" },
                  }),
              },
              ...getDefaultReactSlashMenuItems(editor),
            ],
            query,
          )
        }
      />
    </BlockNoteView>
  );
}
