import type { NotePage } from "./store";

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * 初回訪問時に作るサンプルページ。
 * AI ブロックは status: "queued" にしておき、初めて表示されたときに自動で質問を実行する。
 */
export function createSeedPages(): NotePage[] {
  const now = Date.now();
  const welcome = uid();
  const memo = uid();
  const child = uid();
  return [
    {
      id: welcome,
      title: "はじめに",
      icon: "👋",
      parentId: null,
      createdAt: now,
      updatedAt: now,
      content: [
        {
          type: "paragraph",
          content: "エクストリームノートは、AI の回答をグラフや表ごと貼り付けられるブロックエディタです。",
        },
        { type: "heading", props: { level: 2 }, content: "使い方" },
        { type: "bulletListItem", content: "「/」でブロックを追加。「/AI」でその場で AI に質問できます" },
        { type: "bulletListItem", content: "「# 」「- 」「[] 」などの Markdown 記法で見出し・リスト・ToDo に変換" },
        { type: "bulletListItem", content: "ブロック左の ⋮⋮ をドラッグして並べ替え" },
        { type: "bulletListItem", content: "チャット画面の回答から「ノートに追加」で貼り付け" },
        { type: "bulletListItem", content: "右上の「AI」ボタンでパネルを開き、回答をこのページに挿入" },
        { type: "heading", props: { level: 2 }, content: "例：3社の営業利益率" },
        {
          type: "aiAnswer",
          props: {
            prompt: "3社の営業利益率の推移を比較して",
            scenarioId: "margin-compare",
            status: "queued",
            data: "",
          },
        },
        {
          type: "paragraph",
          content: "↑ 貼り付けた回答もチャットと同じように操作できます（ツールチップ・タブ・スライダーなど）。",
        },
      ],
    },
    {
      id: memo,
      title: "ミナトクラウド 調査メモ",
      icon: "📊",
      parentId: null,
      createdAt: now,
      updatedAt: now,
      content: [
        { type: "heading", props: { level: 2 }, content: "確認すること" },
        { type: "checkListItem", props: { checked: true }, content: "事業内容と特色" },
        { type: "checkListItem", props: { checked: false }, content: "財務の健全性" },
        { type: "checkListItem", props: { checked: false }, content: "競合（ソラリス会計）との比較" },
        { type: "heading", props: { level: 2 }, content: "財務の健全性" },
        {
          type: "aiAnswer",
          props: {
            prompt: "ミナトクラウドの財務は健全？",
            scenarioId: "financial-health",
            status: "queued",
            data: "",
          },
        },
        { type: "quote", content: "ネットキャッシュが厚く、短期的な資金繰りの懸念は小さい。" },
      ],
    },
    {
      id: child,
      title: "競合比較",
      icon: "⚔️",
      parentId: memo,
      createdAt: now,
      updatedAt: now,
      content: [
        { type: "paragraph", content: "ここに比較結果を貼り付けていく。「/AI」で質問してみてください。" },
      ],
    },
  ];
}
