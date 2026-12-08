"use client";

import { ActionIcon, Button, Menu, Text, TextInput, Tooltip, UnstyledButton } from "@mantine/core";
import { modals } from "@mantine/modals";
import { clsx } from "clsx";
import { ChevronRight, FilePlus2, MoreHorizontal, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { notesStore, type NotePage } from "@/notes/store";

function TreeNode({
  page,
  childrenOf,
  depth,
  currentId,
  expanded,
  toggle,
}: {
  page: NotePage;
  childrenOf: Map<string | null, NotePage[]>;
  depth: number;
  currentId: string | undefined;
  expanded: Set<string>;
  toggle: (id: string, open?: boolean) => void;
}) {
  const router = useRouter();
  const kids = childrenOf.get(page.id) ?? [];
  const open = expanded.has(page.id);
  const active = currentId === page.id;

  const addChild = () => {
    const child = notesStore.create({ parentId: page.id });
    toggle(page.id, true);
    router.push(`/notes/${child.id}`);
  };

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: "ページを削除",
      children: (
        <Text size="sm">
          「{page.title || "無題"}」{kids.length > 0 && "とその子ページ"}を削除します。元に戻せません。
        </Text>
      ),
      labels: { confirm: "削除", cancel: "キャンセル" },
      confirmProps: { color: "red" },
      onConfirm: () => {
        notesStore.remove(page.id);
        if (active) router.push("/notes");
      },
    });

  return (
    <li>
      <div
        className={clsx(
          "group flex h-8 items-center gap-0.5 rounded-md pr-1 text-[13px]",
          active ? "bg-accent-soft text-ink" : "text-ink-2 hover:bg-surface-2",
        )}
        style={{ paddingLeft: 4 + depth * 14 }}
      >
        <ActionIcon
          size="xs"
          variant="subtle"
          color="gray"
          aria-label={open ? "折りたたむ" : "展開"}
          onClick={() => toggle(page.id)}
          style={{ visibility: kids.length ? "visible" : "hidden" }}
        >
          <ChevronRight size={12} className={clsx("transition-transform", open && "rotate-90")} />
        </ActionIcon>
        <UnstyledButton
          onClick={() => router.push(`/notes/${page.id}`)}
          className="flex min-w-0 flex-1 items-center gap-1.5"
        >
          <span className="shrink-0">{page.icon}</span>
          <span className={clsx("truncate", active && "font-medium")}>{page.title || "無題"}</span>
        </UnstyledButton>
        <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
          <Menu position="bottom-start" withinPortal>
            <Menu.Target>
              <ActionIcon size="sm" variant="subtle" color="gray" aria-label="ページの操作">
                <MoreHorizontal size={14} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<FilePlus2 size={14} />} onClick={addChild}>
                子ページを追加
              </Menu.Item>
              <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={confirmDelete}>
                削除
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
          <Tooltip label="子ページを追加" withinPortal>
            <ActionIcon size="sm" variant="subtle" color="gray" onClick={addChild} aria-label="子ページを追加">
              <Plus size={14} />
            </ActionIcon>
          </Tooltip>
        </div>
      </div>
      {open && kids.length > 0 && (
        <ul>
          {kids.map((k) => (
            <TreeNode
              key={k.id}
              page={k}
              childrenOf={childrenOf}
              depth={depth + 1}
              currentId={currentId}
              expanded={expanded}
              toggle={toggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

/** ページの階層ツリー（左サイドバー） */
export function PageTree({ pages, currentId }: { pages: NotePage[]; currentId?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  // 現在ページの祖先は最初から開いておく
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const s = new Set<string>();
    let cur = pages.find((p) => p.id === currentId);
    while (cur?.parentId) {
      s.add(cur.parentId);
      cur = pages.find((p) => p.id === cur!.parentId);
    }
    pages.filter((p) => pages.some((c) => c.parentId === p.id)).forEach((p) => s.add(p.id));
    return s;
  });

  const toggle = (id: string, open?: boolean) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });

  const childrenOf = useMemo(() => {
    const m = new Map<string | null, NotePage[]>();
    for (const p of pages) m.set(p.parentId, [...(m.get(p.parentId) ?? []), p]);
    return m;
  }, [pages]);

  const results = query.trim()
    ? pages.filter((p) => (p.title || "無題").toLowerCase().includes(query.trim().toLowerCase()))
    : null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-col gap-2 p-3">
        <TextInput
          size="xs"
          placeholder="ページを検索"
          leftSection={<Search size={12} />}
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
        <Button
          size="xs"
          variant="default"
          leftSection={<Plus size={14} />}
          justify="flex-start"
          onClick={() => router.push(`/notes/${notesStore.create().id}`)}
        >
          新規ページ
        </Button>
      </div>
      <nav className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-3">ページ</p>
        {results ? (
          <ul>
            {results.map((p) => (
              <li key={p.id}>
                <UnstyledButton
                  onClick={() => router.push(`/notes/${p.id}`)}
                  className="flex h-8 w-full items-center gap-1.5 rounded-md px-2 text-[13px] text-ink-2 hover:bg-surface-2"
                >
                  <span>{p.icon}</span>
                  <span className="truncate">{p.title || "無題"}</span>
                </UnstyledButton>
              </li>
            ))}
            {results.length === 0 && <p className="px-2 text-xs text-ink-3">見つかりません</p>}
          </ul>
        ) : (
          <ul>
            {(childrenOf.get(null) ?? []).map((p) => (
              <TreeNode
                key={p.id}
                page={p}
                childrenOf={childrenOf}
                depth={0}
                currentId={currentId}
                expanded={expanded}
                toggle={toggle}
              />
            ))}
          </ul>
        )}
      </nav>
      <div className="border-t border-line p-2">
        <Button
          size="compact-xs"
          variant="subtle"
          color="gray"
          leftSection={<RotateCcw size={12} />}
          onClick={() =>
            modals.openConfirmModal({
              title: "サンプルに戻す",
              children: <Text size="sm">すべてのページを削除し、初期のサンプルページに戻します。</Text>,
              labels: { confirm: "戻す", cancel: "キャンセル" },
              confirmProps: { color: "red" },
              onConfirm: () => {
                notesStore.reset();
                router.push("/notes");
              },
            })
          }
        >
          サンプルに戻す
        </Button>
      </div>
    </div>
  );
}
