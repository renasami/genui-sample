/**
 * Generative UI のコンポーネントカタログ。
 *
 * ここで定義した型（Zod）と説明文が、AI に渡す「使ってよいUI部品の一覧」になる。
 * 実際の LLM 連携時は `catalog.prompt()` をシステムプロンプトに含め、
 * LLM が出力した spec を `catalog.validate()` 相当で検証してから描画する想定。
 * このファイルは React に依存しないため、サーバー（モックエージェント）からも参照できる。
 */
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { z } from "zod";

const Tone = z.enum(["neutral", "info", "positive", "warning", "negative"]);
const ValueFormat = z.enum(["number", "million", "percent", "yen", "times", "count"]);

const Cell = z.union([z.string(), z.number(), z.null()]);
const Row = z.record(z.string(), Cell);
const Rows = z.array(Row);

const Series = z.object({
  key: z.string().describe("data 行のキー"),
  label: z.string(),
  color: z.string().optional(),
});

export const catalog = defineCatalog(schema, {
  components: {
    // ---------- レイアウト ----------
    Stack: {
      props: z.object({
        direction: z.enum(["vertical", "horizontal"]).optional(),
        gap: z.enum(["sm", "md", "lg"]).optional(),
      }),
      description: "子要素を縦または横に並べるコンテナ。回答全体のルートに使う。",
    },
    Grid: {
      props: z.object({
        columns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
      }),
      description:
        "子要素をグリッドに並べる。表示幅が狭い（サイドバー）場合は自動で列数が減る。KPIカードの並びに使う。",
    },
    Card: {
      props: z.object({
        title: z.string().optional(),
        subtitle: z.string().optional(),
      }),
      description: "タイトル付きの枠。チャートや表をまとめる。",
    },
    Heading: {
      props: z.object({ text: z.string(), level: z.enum(["h2", "h3"]).optional() }),
      description: "見出し",
    },
    Text: {
      props: z.object({
        text: z.string().describe("**太字** を使える短い文章"),
        tone: z.enum(["default", "muted"]).optional(),
      }),
      description: "短い説明文",
    },
    Badge: {
      props: z.object({ label: z.string(), tone: Tone.optional() }),
      description: "小さなラベル",
    },
    Callout: {
      props: z.object({
        tone: Tone,
        title: z.string(),
        body: z.string(),
      }),
      description: "注目すべきポイント・注意喚起を強調表示する",
    },
    SourceNote: {
      props: z.object({ text: z.string() }),
      description: "データ出典や注記。回答の最後に置く。",
    },

    // ---------- 企業・指標 ----------
    CompanyHeader: {
      props: z.object({
        companyId: z.string(),
        name: z.string(),
        code: z.string(),
        market: z.string(),
        industry: z.string(),
        role: z.string().optional(),
        feature: z.string().optional(),
        stockPrice: z.number().nullable().optional(),
        marketCap: z.number().nullable().optional(),
        per: z.number().nullable().optional(),
        pbr: z.number().nullable().optional(),
        color: z.string().optional(),
      }),
      description:
        "企業の基本情報ヘッダー。社名・コード・市場・特色・株価指標を表示し、企業ページを開くボタン（openCompany アクション）を持つ。",
    },
    KpiCard: {
      props: z.object({
        label: z.string(),
        value: z.number().nullable(),
        format: ValueFormat.optional(),
        delta: z.number().nullable().optional().describe("前期比など（%ポイントではなく%）"),
        deltaUnit: z.enum(["%", "pt", "回", "倍"]).optional().describe("delta の単位。既定は %"),
        deltaLabel: z.string().optional(),
        trend: z.array(z.number()).optional().describe("スパークライン用の時系列"),
        tone: Tone.optional(),
      }),
      description: "単一の指標を大きく表示するカード。前期比とスパークラインを添えられる。",
    },
    ProgressMeter: {
      props: z.object({
        label: z.string(),
        value: z.number(),
        max: z.number(),
        format: ValueFormat.optional(),
        benchmark: z.number().optional().describe("目安ライン"),
        benchmarkLabel: z.string().optional(),
        tone: Tone.optional(),
      }),
      description: "比率系指標（自己資本比率など）をバーで表示。目安ラインを引ける。",
    },

    // ---------- チャート ----------
    LineChart: {
      props: z.object({
        data: Rows,
        xKey: z.string(),
        series: z.array(Series),
        format: ValueFormat.optional(),
        height: z.number().optional(),
        referenceY: z.number().optional().describe("水平の基準線"),
      }),
      description: "時系列の折れ線グラフ。複数社の比較にも使う。",
    },
    BarChart: {
      props: z.object({
        data: Rows,
        xKey: z.string(),
        series: z.array(Series),
        format: ValueFormat.optional(),
        stacked: z.boolean().optional(),
        horizontal: z.boolean().optional(),
        height: z.number().optional(),
      }),
      description: "棒グラフ。積み上げ・横向きにも対応。マイナス値も表示できる。",
    },
    ComboChart: {
      props: z.object({
        data: Rows,
        xKey: z.string(),
        bars: z.array(Series),
        lines: z.array(Series),
        barFormat: ValueFormat.optional(),
        lineFormat: ValueFormat.optional(),
        height: z.number().optional(),
      }),
      description: "棒（左軸）と折れ線（右軸）の複合グラフ。売上高と利益率、配当と配当性向など。",
    },
    DonutChart: {
      props: z.object({
        data: z.array(z.object({ name: z.string(), value: z.number() })),
        format: ValueFormat.optional(),
        centerLabel: z.string().optional(),
      }),
      description: "構成比のドーナツグラフ。セグメント別売上など。",
    },
    RadarChart: {
      props: z.object({
        data: Rows.describe("各行が1つの評価軸。axis キーに軸名"),
        series: z.array(Series),
        max: z.number().optional(),
      }),
      description: "複数の評価軸で企業を比較するレーダーチャート（0-100のスコア）。",
    },

    // ---------- 表・リスト ----------
    DataTable: {
      props: z.object({
        columns: z.array(
          z.object({
            key: z.string(),
            label: z.string(),
            format: ValueFormat.optional(),
            align: z.enum(["left", "right"]).optional(),
            highlight: z.enum(["max", "min"]).optional().describe("列内の最良値を強調"),
          }),
        ),
        rows: Rows,
        caption: z.string().optional(),
        highlightLastRow: z.boolean().optional(),
      }),
      description: "数値表。列ごとに書式と最良値ハイライトを指定できる。横スクロール対応。",
    },
    RankingBars: {
      props: z.object({
        items: z.array(
          z.object({
            label: z.string(),
            value: z.number(),
            sub: z.string().optional(),
            color: z.string().optional(),
          }),
        ),
        format: ValueFormat.optional(),
      }),
      description: "順位付きの横棒リスト。成長率ランキングなど。",
    },
    Timeline: {
      props: z.object({
        items: z.array(
          z.object({
            period: z.string(),
            title: z.string(),
            description: z.string().optional(),
            tone: Tone.optional(),
          }),
        ),
      }),
      description: "出来事の時系列。業績の転換点などを示す。",
    },

    // ---------- インタラクション ----------
    SegmentedControl: {
      props: z.object({
        options: z.array(z.object({ value: z.string(), label: z.string() })),
        value: z.string().nullable().describe('{"$bindState": "/path"} で状態と双方向バインド'),
      }),
      description:
        "選択肢の切替。状態にバインドし、他要素の visible 条件と組み合わせて表示を切り替える。",
    },
    Slider: {
      props: z.object({
        label: z.string(),
        min: z.number(),
        max: z.number(),
        step: z.number().optional(),
        value: z.number().nullable().describe('{"$bindState": "/path"} でバインド'),
        format: ValueFormat.optional(),
      }),
      description: "数値の閾値を指定するスライダー。スクリーニング条件に使う。",
    },
    ScreeningTable: {
      props: z.object({
        rows: Rows,
        columns: z.array(
          z.object({ key: z.string(), label: z.string(), format: ValueFormat.optional() }),
        ),
        minValues: z
          .record(z.string(), z.number())
          .nullable()
          .describe('列キー→下限値。{"$state": "/filters"} で状態から渡す'),
      }),
      description: "条件（下限値）を満たす行だけを強調表示する表。Slider と組み合わせる。",
    },
    FollowUps: {
      props: z.object({ items: z.array(z.string()) }),
      description: "次に聞くと良い質問の候補。押すと ask アクションで送信される。回答の最後に置く。",
    },
  },
  actions: {
    ask: {
      params: z.object({ prompt: z.string() }),
      description: "エージェントに追加の質問を送る",
    },
    openCompany: {
      params: z.object({ companyId: z.string() }),
      description: "企業の詳細ページを開く",
    },
  },
});

export type Catalog = typeof catalog;
