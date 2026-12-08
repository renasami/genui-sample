"use client";

/**
 * BlockNote の独自ブロック「AI 回答」。
 *
 * - draft  : 質問入力欄（「/AI」で挿入した直後）
 * - queued : 表示されたら自動で質問を実行（サンプルページ用）
 * - done   : 回答（テキスト + 生成UI）を表示。グラフやスライダーはそのまま操作できる
 */
import { createReactBlockSpec } from "@blocknote/react";
import { ActionIcon, Badge, Button, Group, Menu, Paper, Text, TextInput, Tooltip } from "@mantine/core";
import { MoreHorizontal, RefreshCw, Send, Sparkles, Square, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { streamAgent, type AgentAnswer } from "@/agent/client";
import type { GenUIHandlers } from "@/components/chat/genui-view";
import { AnswerView } from "@/components/chat/message-item";
import { StaticGenUI } from "@/genui/motion";
import { aiAnswerBlock, parseSnapshot, snapshotToAnswer, toSnapshot } from "@/notes/ai-snapshot";

const QUICK_PROMPTS = [
  "3社の営業利益率の推移を比較して",
  "ミナトクラウドを競合のソラリス会計と比較して",
  "ソラリス会計の配当の推移と配当性向を教えて",
  "条件で3社をスクリーニングしたい",
];

type BlockProps = { prompt: string; scenarioId: string; status: string; data: string };

/**
 * 実行中の質問はブロックのコンポーネントから切り離して管理する。
 * BlockNote はブロック更新時に React のノードビューを作り直すことがあるため、
 * コンポーネントのライフサイクルに紐づけるとストリームが途中で切れてしまう。
 */
type Run = { answer: AgentAnswer | null; controller: AbortController };
const runs = new Map<string, Run>();
const runListeners = new Set<() => void>();
const emitRuns = () => runListeners.forEach((l) => l());

function useRun(blockId: string): Run | undefined {
  return useSyncExternalStore(
    (l) => {
      runListeners.add(l);
      return () => runListeners.delete(l);
    },
    () => runs.get(blockId),
    () => undefined,
  );
}

function startRun(
  blockId: string,
  question: string,
  scenarioId: string | undefined,
  onDone: (answer: AgentAnswer) => void,
) {
  runs.get(blockId)?.controller.abort();
  const run: Run = { answer: null, controller: new AbortController() };
  runs.set(blockId, run);
  emitRuns();
  void streamAgent({
    request: { message: question, scenarioId: scenarioId || undefined },
    signal: run.controller.signal,
    onUpdate: (answer) => {
      if (runs.get(blockId) !== run) return;
      runs.set(blockId, { ...run, answer });
      emitRuns();
    },
  }).then((answer) => {
    if (runs.get(blockId)?.controller !== run.controller) return;
    if (answer.status === "done") {
      onDone(answer);
      runs.delete(blockId);
      emitRuns();
    }
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEditor = any;

function AiAnswerBlock({
  block,
  editor,
}: {
  block: { id: string; props: BlockProps };
  editor: AnyEditor;
}) {
  const router = useRouter();
  const { prompt, scenarioId, status, data } = block.props;
  const [draft, setDraft] = useState(prompt);
  const run = useRun(block.id);
  const live = run?.answer ?? null;

  const snapshot = useMemo(() => parseSnapshot(data), [data]);
  const running = !!run;

  const update = (props: Partial<BlockProps>) => {
    // ページを離れた後に完了した場合などはエディタが破棄されていることがある
    try {
      editor.updateBlock(block.id, { props });
    } catch {
      /* noop */
    }
  };

  const execute = (q: string, scenario?: string) =>
    startRun(block.id, q, scenario, (answer) =>
      update({
        prompt: q,
        status: "done",
        scenarioId: answer.scenarioId ?? "",
        data: JSON.stringify(toSnapshot(answer)),
      }),
    );
  const ask = (question: string, scenario?: string) => {
    const q = question.trim();
    if (!q) return;
    setDraft(q);
    execute(q, scenario);
  };
  const stop = () => {
    runs.get(block.id)?.controller.abort();
    runs.delete(block.id);
    emitRuns();
  };

  // queued のブロックは初回表示時に自動実行（再マウントされても二重実行しない）
  useEffect(() => {
    if (status === "queued" && prompt.trim() && !runs.has(block.id)) execute(prompt.trim(), scenarioId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // 回答内の「次に聞いてみる」は、このブロックの下に新しい AI ブロックとして挿入する
  const handlers: GenUIHandlers = useMemo(
    () => ({
      ask: (p) => editor.insertBlocks([aiAnswerBlock(p, { status: "queued" })], block.id, "after"),
      openCompany: (id) => router.push(`/workspace?company=${id}`),
    }),
    [editor, block.id, router],
  );

  const answer = live ?? (snapshot ? snapshotToAnswer(snapshot) : null);
  const shownPrompt = running ? (live ? prompt : draft) : prompt;

  return (
    <Paper
      withBorder
      radius="lg"
      p="md"
      w="100%"
      my={4}
      contentEditable={false}
      // エディタのキー操作（Backspace でブロック削除など）が入力欄に干渉しないようにする
      onKeyDown={(e) => e.stopPropagation()}
      onPaste={(e) => e.stopPropagation()}
      className="genui-scope"
      style={{ background: "var(--surface)" }}
    >
      <Group justify="space-between" wrap="nowrap" mb="xs" gap="xs">
        <Group gap={8} wrap="nowrap" style={{ minWidth: 0 }}>
          <Badge
            variant="light"
            radius="sm"
            leftSection={<Sparkles size={12} />}
            styles={{ root: { flexShrink: 0 } }}
          >
            AI回答
          </Badge>
          {(answer || running) && (
            <Text size="sm" fw={600} truncate>
              {shownPrompt}
            </Text>
          )}
        </Group>
        <Group gap={4} wrap="nowrap">
          {running ? (
            <Tooltip label="停止">
              <ActionIcon variant="subtle" color="gray" onClick={stop}>
                <Square size={14} />
              </ActionIcon>
            </Tooltip>
          ) : (
            answer && (
              <Tooltip label="もう一度質問する">
                <ActionIcon variant="subtle" color="gray" onClick={() => ask(prompt, scenarioId)}>
                  <RefreshCw size={14} />
                </ActionIcon>
              </Tooltip>
            )
          )}
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon variant="subtle" color="gray" aria-label="ブロックの操作">
                <MoreHorizontal size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<RefreshCw size={14} />}
                onClick={() => {
                  stop();
                  update({ status: "draft", data: "" });
                }}
              >
                質問を編集
              </Menu.Item>
              <Menu.Item
                color="red"
                leftSection={<Trash2 size={14} />}
                onClick={() => editor.removeBlocks([block.id])}
              >
                削除
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>

      {answer ? (
        running ? (
          <AnswerView answer={answer} handlers={handlers} />
        ) : (
          // 保存済みの回答は読み返す用途なので、チャート等はアニメーションせず即座に表示する
          <StaticGenUI>
            <AnswerView answer={answer} handlers={handlers} />
          </StaticGenUI>
        )
      ) : running ? (
        <Text size="sm" c="dimmed">
          質問を送信しています…
        </Text>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <Group gap="xs" wrap="nowrap" align="flex-start">
            <TextInput
              autoFocus
              flex={1}
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              placeholder="財務データについて AI に質問…（例: ハルカHRの財務は健全？）"
              leftSection={<Sparkles size={14} />}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.nativeEvent.isComposing) e.preventDefault();
              }}
            />
            <Button type="submit" leftSection={<Send size={14} />} disabled={!draft.trim()}>
              質問
            </Button>
          </Group>
          <Group gap={6} mt="xs">
            {QUICK_PROMPTS.map((q) => (
              <Button key={q} size="compact-xs" variant="default" radius="xl" onClick={() => ask(q)}>
                {q}
              </Button>
            ))}
          </Group>
        </form>
      )}
    </Paper>
  );
}

export const createAiAnswerBlock = createReactBlockSpec(
  {
    type: "aiAnswer",
    propSchema: {
      prompt: { default: "" },
      scenarioId: { default: "" },
      status: { default: "draft", values: ["draft", "queued", "done"] as const },
      data: { default: "" },
    },
    content: "none",
  },
  {
    render: ({ block, editor }) => (
      <AiAnswerBlock block={block as unknown as { id: string; props: BlockProps }} editor={editor} />
    ),
  },
);
