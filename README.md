# GenUI Finance Sandbox

企業の財務データに回答する AI エージェントの **Generative UI（生成UI）** を試すためのモックアプリです。
エージェントは質問に対してテキストと一緒に [json-render](https://github.com/vercel-labs/json-render) の UI spec を返し、
クライアントがチャート・表・操作可能な UI として描画します。

- **AI は呼び出していません。** 質問の意図推定と UI spec の生成はモック（ルールベース）です。
- 収録データは **架空の3社 × 10期（2017/03〜2026/03）** で、実在の企業とは関係ありません。

## 画面

| パス | 内容 |
| --- | --- |
| `/` | トップ。2つの UI 形態・収録企業・サンプル質問 |
| `/chat` | **フルページ型**。全画面チャット。`?scenario=<id>` や `?q=<質問>` で自動再生 |
| `/workspace` | **サイドバー型**。企業ページを見ながら右パネルで質問（`?company=minato\|solaris\|haruka`） |
| `/notes` | **エクストリームノート**。AI の回答をグラフごと貼り付けられるブロックエディタ（下記） |

回答の下の「spec を見る」で、生成された json-render spec（JSON）とパッチ数を確認できます。
ヘッダーの「応答速度」でモックのストリーミング速度を切り替えられます。
モックは実際の LLM に近い体感になるよう、データ量の多い要素（チャート・表）ほど届くまでに時間をかけ、
チャートは届いた時点で描画アニメーションを再生します。

## エクストリームノート

Notion のようなページ型ノートに、生成UI付きの AI 回答をブロックとして埋め込めます。

- **ページ**: 左のツリーで作成・入れ子・検索・削除。アイコン（絵文字）とタイトルを編集可能
- **ブロック編集**: `/` でブロック追加、Markdown 記法（`#` `-` `[]`）、ドラッグで並べ替え
- **AI 回答ブロック**: `/AI` で挿入して質問すると、その場でストリーミング生成。完成した回答（テキスト＋spec）はスナップショットとして保存され、再表示してもチャートやスライダーはそのまま操作可能。再実行・質問の編集もできる
- **貼り付け経路**: チャット（`/chat` `/workspace`）の回答下「ノートに追加」→ 既存ページ or 新しいページ。ノート画面右上「AI」パネルの回答は「このページに挿入」
- **保存先**: ブラウザの localStorage（`extreme-note:v1`）。サーバーには保存しません。「サンプルに戻す」で初期状態に戻せます

エディタは [BlockNote](https://www.blocknotejs.org/)（Mantine 版）、ノート周りの UI は [Mantine](https://mantine.dev/) を使用しています。
AI 回答ブロックは BlockNote のカスタムブロック（`aiAnswer`）で、中身は他画面と同じ json-render の Renderer です。

## 収録企業（架空）

| コード | 社名 | 位置づけ | 特徴 |
| --- | --- | --- | --- |
| F101 | ミナトクラウド | 主対象 | 中小企業向けクラウド会計 SaaS。赤字→黒字化→初配当 |
| F102 | ソラリス会計システム | 競合 | 老舗の会計パッケージ。安定収益・連続増配 |
| F103 | ハルカHRテック | 類似ドメイン | クラウド人事労務 SaaS。長い先行投資期間を経て黒字化 |

## サンプル質問（18件）

| # | シナリオ | 質問例 | 主な UI |
| --- | --- | --- | --- |
| 1 | 企業の概要 | ミナトクラウドってどんな会社？ | 企業ヘッダー / KPI / ドーナツ |
| 2 | 売上・利益の10年推移 | ミナトクラウドの売上高と営業利益の10年推移を見せて | 複合グラフ / 業績表 |
| 3 | 直近決算のハイライト | ハルカHRの直近決算のハイライトと今期の会社予想は？ | KPI / 実績・予想表 |
| 4 | セグメント構成 | ソラリス会計の事業セグメント別の売上と利益は？ | ドーナツ / 横棒 |
| 5 | 財務健全性チェック | ハルカHRの財務は健全？倒産リスクはない？ | メーター（目安線） |
| 6 | キャッシュフロー分析 | ミナトクラウドのキャッシュフローの状況は？ | CF棒+現金残高線 |
| 7 | 配当と株主還元 | ソラリス会計の配当の推移と配当性向を教えて | 複合グラフ / バッジ |
| 8 | ROEのデュポン分解 | ミナトクラウドのROEをデュポン分析で分解して | KPI / 表 / 折れ線 |
| 9 | 業績の転換点 | ハルカHRの赤字から黒字化までの経緯を教えて | タイムライン / 正負の棒 |
| 10 | 競合との比較 | ミナトクラウドを競合のソラリス会計と比較して | 優位値ハイライト表 |
| 11 | 3社の利益率比較 | 3社の営業利益率の推移を比較して | 折れ線 / ランキング |
| 12 | 成長率ランキング | 3社で売上成長率が一番高いのはどこ？ | ランキング / 棒 |
| 13 | バリュエーション | 3社のバリュエーションは割高？PERとPBRで見たい | 表（PEG） / 折れ線 |
| 14 | 3社の総合評価 | 3社を成長性・収益性・安全性などで総合評価して | レーダーチャート |
| 15 | 条件スクリーニング | 条件で3社をスクリーニングしたい | スライダー × 状態バインド |
| 16 | 指標切替チャート | 指標を切り替えて3社を比較できるチャートを作って | タブ × visible 条件 |
| 17 | できること | 何ができるの？ | 機能カード |
| 18 | 該当なし | トヨタの業績は？ | 範囲外の案内 |

自由入力も可能です（重み付きキーワードで最も近いシナリオを選択）。サイドバー型では社名を省略すると閲覧中の企業が対象になります。

## 技術構成

Next.js 16 (App Router) / TypeScript / Zod / TanStack Query / Tailwind CSS v4 / json-render / Recharts / Mantine + BlockNote（ノート）

```
src/
├── domain/              # 財務データとスキーマ
│   ├── schema.ts        #   Zod スキーマ（企業・年次データ・指標）
│   ├── data/companies.ts#   架空3社の生データ（列指向で記述）
│   └── metrics.ts       #   ROE/EPS/PER/FCF などの指標計算
├── genui/               # 生成UI（json-render）
│   ├── catalog.ts       #   AI が使えるコンポーネントの型と説明（React非依存）
│   ├── registry.tsx     #   カタログ → React 実装の対応
│   └── components/      #   KPI・チャート・表・スライダー等の実装
├── agent/               # モックエージェント
│   ├── protocol.ts      #   /api/chat のリクエスト・ストリームの Zod スキーマ
│   ├── mock-agent.ts    #   意図推定 → spec 生成 → 検証 → チャンク化
│   ├── spec-builder.ts  #   spec ビルダーと JSON Patch への分解
│   ├── data-tools.ts    #   エージェントが使う「ツール」相当のデータ関数
│   └── scenarios/       #   18 シナリオの定義
├── hooks/               # React Query フック / useAgentChat（ストリーム読取）
├── notes/               # ノートの保存（localStorage + Zod）・初期データ・AI 回答スナップショット
├── components/          # チャット UI・フルページ・ワークスペース・ノート（notes/）
└── app/                 # ページと API ルート
```

### データの流れ

```
[Client] useAgentChat ──POST /api/chat──▶ [Server] mock-agent
                                             1. 意図推定（シナリオ選択）+ 企業特定
                                             2. データ取得 → SpecBuilder で spec 生成
                                             3. catalog.validate / validateSpec で検証
   ◀── NDJSON stream ─────────────────────── 4. meta → tool → text-delta → patch → done
applySpecStreamPatch で spec を逐次構築
JSONUIProvider + Renderer で描画（state / $bindState / visible / actions）
```

`patch` は json-render の SpecStream と同じ RFC 6902 JSON Patch です。`state` → `root` → 親要素 → 子要素の順に流すため、
UI が上から組み上がっていく様子を再現しています。

### 本物の LLM に置き換えるには

ストリーム形式（`src/agent/protocol.ts`）とクライアントはそのまま使えます。置き換えるのは `planResponse` の中身です。

1. `catalog.prompt()` をシステムプロンプトに含め、`data-tools.ts` の関数をツールとして公開する
2. LLM の出力（JSONL の JSON Patch）を `patch` チャンクとしてそのまま中継する
3. 完了時に `catalog.validate()` で検証し、失敗時はフォールバック UI を返す

### API

| メソッド | パス | 説明 |
| --- | --- | --- |
| POST | `/api/chat?speed=1` | エージェント応答（NDJSON）。`speed=0` でウェイトなし |
| GET | `/api/companies` | 企業一覧 |
| GET | `/api/companies/:id` | 企業詳細（10期分の指標付き） |
| GET | `/api/scenarios` | サンプル質問一覧 |

## ローカル開発

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm lint
pnpm build
```

Node.js 20 以上、pnpm 10 を想定しています。

## デプロイ（Vercel / 無料の Hobby プラン）

環境変数やデータベースは不要です。

1. GitHub にリポジトリを作成して push する
2. [Vercel](https://vercel.com/new) で「Import Git Repository」→ このリポジトリを選択
3. Framework Preset が **Next.js** になっていることを確認して Deploy（設定変更は不要）

以降は push するたびに自動デプロイされます。CLI を使う場合は `pnpm dlx vercel` → `pnpm dlx vercel --prod` でも可能です。

> `/api/chat` は1回の応答で最長12秒ほど（基準速度）ストリーミングしますが、Hobby プランの関数実行時間の上限内に収まります。

## 注意

掲載している企業・人物・数値はすべて架空のものです。投資判断を目的としたものではありません。
