/**
 * 複数社の比較・ランキング・インタラクティブUIのシナリオ群。
 */
import type { CompanyId } from "@/domain/schema";
import { formatValue } from "@/lib/format";
import {
  COMPANIES,
  SOURCE,
  cagr,
  companySeries,
  crossSeries,
  getCompany,
  latest,
  score,
  type NumericKey,
} from "../data-tools";
import { SpecBuilder } from "../spec-builder";
import type { Scenario } from "./types";

const followUps = (b: SpecBuilder, items: string[]) => b.el("FollowUps", { items });
const source = (b: SpecBuilder) => b.el("SourceNote", { text: SOURCE });

const RIVAL: Record<CompanyId, CompanyId> = {
  minato: "solaris",
  solaris: "minato",
  haruka: "minato",
};

export const competitor: Scenario = {
  id: "competitor",
  title: "競合との比較",
  category: "比較・ランキング",
  samplePrompt: "ミナトクラウドを競合のソラリス会計と比較して",
  uiHint: "2社の主要指標表（優位側を強調）+ 売上・利益率の重ね合わせ",
  keywords: [
    ["競合", 5],
    ["比較", 3],
    ["ライバル", 5],
    ["vs", 4],
    ["違い", 3],
    ["どっち", 3],
  ],
  defaultCompany: "minato",
  build: ({ company, mentioned }) => {
    const a = company;
    const bId = mentioned.find((id) => id !== a.id) ?? RIVAL[a.id];
    const c2 = getCompany(bId);
    const pair = [a, c2];
    const b = new SpecBuilder();
    const row = (c: typeof a) => {
      const l = latest(c);
      return {
        name: c.shortName,
        revenue: l.revenue,
        revenueCagr: cagr(c.annuals[4].revenue, l.revenue, 5),
        operatingMargin: l.operatingMargin,
        roe: l.roe,
        equityRatio: l.equityRatio,
        per: l.per,
        marketCap: l.marketCap,
      };
    };
    const la = latest(a);
    const lb = latest(c2);
    const root = b.el("Stack", { gap: "md" }, [
      b.el("DataTable", {
        columns: [
          { key: "name", label: "企業" },
          { key: "revenue", label: "売上高", format: "million", highlight: "max" },
          { key: "revenueCagr", label: "5年成長率", format: "percent", highlight: "max" },
          { key: "operatingMargin", label: "営業利益率", format: "percent", highlight: "max" },
          { key: "roe", label: "ROE", format: "percent", highlight: "max" },
          { key: "equityRatio", label: "自己資本比率", format: "percent", highlight: "max" },
          { key: "per", label: "PER", format: "times", highlight: "min" },
          { key: "marketCap", label: "時価総額", format: "million", highlight: "max" },
        ],
        rows: pair.map(row),
        caption: `${la.fiscalYear}期。緑は2社のうち優位な値（PERは低い方）。`,
      }),
      b.el("Grid", { columns: 2 }, [
        b.el("Card", { title: "売上高" }, [
          b.el("LineChart", {
            data: crossSeries(pair, "revenue"),
            xKey: "fiscalYear",
            series: companySeries(pair),
            format: "million",
            height: 200,
          }),
        ]),
        b.el("Card", { title: "営業利益率" }, [
          b.el("LineChart", {
            data: crossSeries(pair, "operatingMargin"),
            xKey: "fiscalYear",
            series: companySeries(pair),
            format: "percent",
            height: 200,
            referenceY: 0,
          }),
        ]),
      ]),
      b.el("Grid", { columns: 2 }, [
        b.el("Callout", {
          tone: "positive",
          title: `${a.shortName}の強み`,
          body:
            la.revenueGrowth! > (lb.revenueGrowth ?? 0)
              ? `増収率**${la.revenueGrowth}%**と成長スピードで上回る。${a.topics}`
              : `営業利益率**${la.operatingMargin}%**と収益性で上回る。${a.topics}`,
        }),
        b.el("Callout", {
          tone: "warning",
          title: `${c2.shortName}の強み`,
          body:
            lb.operatingMargin > la.operatingMargin
              ? `営業利益率**${lb.operatingMargin}%**と収益性が高く、${c2.feature.split("。")[1] ?? ""}`
              : `増収率**${lb.revenueGrowth}%**。${c2.feature.split("。")[0]}。`,
        }),
      ]),
      source(b),
      followUps(b, ["3社の営業利益率を比較して", "3社を総合評価して"]),
    ]);
    return {
      text: `**${a.shortName}**と**${c2.shortName}**を主要指標で比較しました。規模は${la.revenue > lb.revenue ? a.shortName : c2.shortName}が大きく、成長率は${(la.revenueGrowth ?? 0) > (lb.revenueGrowth ?? 0) ? a.shortName : c2.shortName}が上回ります。`,
      tools: [
        { name: "find_peers", label: `競合企業を特定: ${a.shortName} → ${c2.shortName}` },
        { name: "get_financials", label: `財務データを取得: ${pair.map((c) => c.shortName).join("・")}` },
      ],
      spec: b.build(root),
    };
  },
};

export const marginCompare: Scenario = {
  id: "margin-compare",
  title: "3社の利益率比較",
  category: "比較・ランキング",
  samplePrompt: "3社の営業利益率の推移を比較して",
  uiHint: "3社の折れ線（ゼロライン付き）+ 直近ランキング",
  keywords: [
    ["利益率", 5],
    ["3社", 3],
    ["収益性", 4],
    ["マージン", 4],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    const ranked = [...COMPANIES].sort((x, y) => latest(y).operatingMargin - latest(x).operatingMargin);
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "営業利益率の推移", subtitle: "破線は0%ライン" }, [
        b.el("LineChart", {
          data: crossSeries(COMPANIES, "operatingMargin"),
          xKey: "fiscalYear",
          series: companySeries(COMPANIES),
          format: "percent",
          referenceY: 0,
          height: 280,
        }),
      ]),
      b.el("Card", { title: `直近（${latest(COMPANIES[0]).fiscalYear}期）の営業利益率` }, [
        b.el("RankingBars", {
          items: ranked.map((c) => ({
            label: c.shortName,
            value: latest(c).operatingMargin,
            sub: `${c.role}・前期 ${formatValue(c.annuals[8].operatingMargin, "percent")}`,
            color: c.color,
          })),
          format: "percent",
        }),
      ]),
      b.el("Callout", {
        tone: "info",
        title: "SaaS 2社が利益率で老舗に追いつく",
        body: "先行投資で赤字だったSaaS 2社は売上拡大とともに利益率が急上昇。ミナトクラウドは直近で**ソラリス会計を上回りました**。",
      }),
      source(b),
      followUps(b, ["ミナトクラウドのROEをデュポン分析で分解して", "指標を切り替えて3社を比較できるチャートを作って"]),
    ]);
    return {
      text: "3社の営業利益率を10期分重ねて表示します。成長段階の違いがはっきり表れています。",
      tools: [{ name: "get_financials", label: "財務データを取得: 3社 × 10期" }],
      spec: b.build(root),
    };
  },
};

export const growthRanking: Scenario = {
  id: "growth-ranking",
  title: "成長率ランキング",
  category: "比較・ランキング",
  samplePrompt: "3社で売上成長率が一番高いのはどこ？",
  uiHint: "CAGRランキング + 年次増収率の棒グラフ",
  keywords: [
    ["成長率", 5],
    ["ランキング", 5],
    ["一番", 3],
    ["伸び", 4],
    ["cagr", 6],
    ["成長", 2],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    const ranked = COMPANIES.map((c) => ({
      c,
      g5: cagr(c.annuals[4].revenue, latest(c).revenue, 5) ?? 0,
      g9: cagr(c.annuals[0].revenue, latest(c).revenue, 9) ?? 0,
    })).sort((x, y) => y.g5 - x.g5);
    const top = ranked[0];
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "売上高 年平均成長率（直近5年）" }, [
        b.el("RankingBars", {
          items: ranked.map(({ c, g5, g9 }) => ({
            label: c.shortName,
            value: g5,
            sub: `9年CAGR ${formatValue(g9, "percent")}・${c.role}`,
            color: c.color,
          })),
          format: "percent",
        }),
      ]),
      b.el("Card", { title: "年次の増収率" }, [
        b.el("BarChart", {
          data: crossSeries(COMPANIES, "revenueGrowth").slice(1),
          xKey: "fiscalYear",
          series: companySeries(COMPANIES),
          format: "percent",
        }),
      ]),
      b.el("Callout", {
        tone: "positive",
        title: `1位は${top.c.shortName}`,
        body: `直近5年の売上高は年平均**${top.g5}%**成長。ただし規模が小さいほど成長率は高く出やすい点に注意。`,
      }),
      source(b),
      followUps(b, ["バリュエーションは割高？", "条件で3社をスクリーニングしたい"]),
    ]);
    return {
      text: `直近5年の売上高CAGRでは**${top.c.shortName}（${top.g5}%）**が最も高い成長率です。`,
      tools: [
        { name: "get_financials", label: "財務データを取得: 3社 × 10期" },
        { name: "calc_cagr", label: "年平均成長率を計算" },
      ],
      spec: b.build(root),
    };
  },
};

export const valuation: Scenario = {
  id: "valuation",
  title: "バリュエーション",
  category: "比較・ランキング",
  samplePrompt: "3社のバリュエーションは割高？PERとPBRで見たい",
  uiHint: "PER推移の折れ線 + PER/PBR/ROE表 + PEG注記",
  keywords: [
    ["バリュエーション", 6],
    ["割高", 5],
    ["割安", 5],
    ["per", 5],
    ["pbr", 5],
    ["株価", 3],
    ["時価総額", 3],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    const rows = COMPANIES.map((c) => {
      const l = latest(c);
      const g = cagr(c.annuals[6].eps > 0 ? c.annuals[6].eps : 1, l.eps, 3);
      return {
        name: c.shortName,
        stockPrice: l.stockPrice,
        marketCap: l.marketCap,
        per: l.per,
        pbr: l.pbr,
        roe: l.roe,
        epsGrowth: g,
        peg: l.per && g ? Math.round((l.per / g) * 100) / 100 : null,
      };
    });
    const root = b.el("Stack", { gap: "md" }, [
      b.el("DataTable", {
        columns: [
          { key: "name", label: "企業" },
          { key: "stockPrice", label: "株価", format: "yen" },
          { key: "marketCap", label: "時価総額", format: "million" },
          { key: "per", label: "PER", format: "times", highlight: "min" },
          { key: "pbr", label: "PBR", format: "times", highlight: "min" },
          { key: "roe", label: "ROE", format: "percent", highlight: "max" },
          { key: "epsGrowth", label: "EPS成長(3年)", format: "percent", highlight: "max" },
          { key: "peg", label: "PEG", format: "number", highlight: "min" },
        ],
        rows,
        caption: "期末株価ベース。PEG = PER ÷ EPS年平均成長率。1倍前後が目安。",
      }),
      b.el("Card", { title: "PERの推移", subtitle: "赤字期は表示なし" }, [
        b.el("LineChart", {
          data: crossSeries(COMPANIES, "per").slice(3).map((r) => ({
            ...r,
            // 黒字化直後の極端な値はグラフを潰すため上限を設ける
            ...Object.fromEntries(
              COMPANIES.map((c) => [c.id, typeof r[c.id] === "number" && (r[c.id] as number) > 150 ? null : r[c.id]]),
            ),
          })),
          xKey: "fiscalYear",
          series: companySeries(COMPANIES),
          format: "times",
        }),
      ]),
      b.el("Callout", {
        tone: "warning",
        title: "PERだけで割高と判断しない",
        body: "SaaS 2社のPERは老舗の2倍以上ですが、EPS成長率も高いため**PEGで見ると差は縮まります**。成長が鈍化した場合の下落リスクには注意が必要です。",
      }),
      source(b),
      followUps(b, ["3社を総合評価して", "ソラリス会計の配当の推移と配当性向を教えて"]),
    ]);
    return {
      text: "3社のPER・PBRを成長率と並べて比較しました。単純なPERでは成長企業が割高に見えますが、成長率を加味すると印象が変わります。",
      tools: [
        { name: "get_stock_price", label: "期末株価を取得: 3社" },
        { name: "calc_valuation", label: "PER / PBR / PEG を計算" },
      ],
      spec: b.build(root),
    };
  },
};

export const scorecard: Scenario = {
  id: "scorecard",
  title: "3社の総合評価",
  category: "比較・ランキング",
  samplePrompt: "3社を成長性・収益性・安全性などで総合評価して",
  uiHint: "レーダーチャート + スコア表",
  keywords: [
    ["総合", 5],
    ["評価", 4],
    ["スコア", 5],
    ["レーダー", 6],
    ["点数", 4],
    ["おすすめ", 3],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    const axes: { axis: string; f: (c: (typeof COMPANIES)[number]) => number }[] = [
      { axis: "成長性", f: (c) => score(cagr(c.annuals[4].revenue, latest(c).revenue, 5), 0, 30) },
      { axis: "収益性", f: (c) => score(latest(c).operatingMargin, 0, 25) },
      { axis: "資本効率", f: (c) => score(latest(c).roe, 0, 20) },
      { axis: "安全性", f: (c) => score(latest(c).equityRatio, 30, 90) },
      { axis: "株主還元", f: (c) => score(latest(c).payoutRatio, 0, 60) },
      { axis: "割安度", f: (c) => score(latest(c).per === null ? null : 60 - latest(c).per!, 0, 45) },
    ];
    const data = axes.map(({ axis, f }) => ({
      axis,
      ...Object.fromEntries(COMPANIES.map((c) => [c.id, f(c)])),
    }));
    const totals = COMPANIES.map((c) => ({
      name: c.shortName,
      ...Object.fromEntries(axes.map(({ axis, f }) => [axis, f(c)])),
      total: Math.round(axes.reduce((s, { f }) => s + f(c), 0) / axes.length),
    }));
    const best = [...totals].sort((x, y) => y.total - x.total)[0];
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "6軸スコア（0〜100）" }, [
        b.el("RadarChart", { data, series: companySeries(COMPANIES), max: 100 }),
      ]),
      b.el("DataTable", {
        columns: [
          { key: "name", label: "企業" },
          ...axes.map(({ axis }) => ({ key: axis, label: axis, format: "count" as const, highlight: "max" as const })),
          { key: "total", label: "平均", format: "count", highlight: "max" },
        ],
        rows: totals,
        caption: "各指標を一定のレンジで0〜100に正規化した参考スコア。投資判断を示すものではありません。",
      }),
      b.el("Callout", {
        tone: "info",
        title: `バランス型は${best.name}`,
        body: "成長性はSaaS 2社、安全性・株主還元・割安度は老舗が優位。**何を重視するか**で評価が分かれます。",
      }),
      source(b),
      followUps(b, ["条件で3社をスクリーニングしたい", "ミナトクラウドを競合のソラリス会計と比較して"]),
    ]);
    return {
      text: "3社を6つの観点でスコア化し、レーダーチャートで比較しました。",
      tools: [
        { name: "get_financials", label: "財務データを取得: 3社" },
        { name: "calc_scores", label: "観点別スコアを計算" },
      ],
      spec: b.build(root),
    };
  },
};

export const screening: Scenario = {
  id: "screening",
  title: "条件スクリーニング",
  category: "インタラクティブ",
  samplePrompt: "条件で3社をスクリーニングしたい",
  uiHint: "スライダー（状態バインド）で条件を変えると表が即時に絞り込まれる",
  keywords: [
    ["スクリーニング", 6],
    ["条件", 4],
    ["絞り込", 5],
    ["フィルタ", 5],
    ["探して", 3],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    b.state = {
      filters: { revenueGrowth: 15, operatingMargin: 10, roe: 8, equityRatio: 50 },
    };
    const rows = COMPANIES.flatMap((c) =>
      c.annuals.slice(-5).map((a) => ({
        label: `${c.shortName} ${a.fiscalYear}`,
        revenueGrowth: a.revenueGrowth,
        operatingMargin: a.operatingMargin,
        roe: a.roe,
        equityRatio: a.equityRatio,
      })),
    );
    const slider = (key: string, label: string, min: number, max: number) =>
      b.el("Slider", {
        label,
        min,
        max,
        step: 1,
        value: { $bindState: `/filters/${key}` },
        format: "percent",
      });
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "スクリーニング条件", subtitle: "スライダーを動かすと下の表が即時に更新されます" }, [
        b.el("Grid", { columns: 2 }, [
          slider("revenueGrowth", "増収率", 0, 50),
          slider("operatingMargin", "営業利益率", -10, 25),
          slider("roe", "ROE", -10, 20),
          slider("equityRatio", "自己資本比率", 30, 90),
        ]),
      ]),
      b.el("ScreeningTable", {
        rows,
        columns: [
          { key: "label", label: "企業・決算期" },
          { key: "revenueGrowth", label: "増収率", format: "percent" },
          { key: "operatingMargin", label: "営業利益率", format: "percent" },
          { key: "roe", label: "ROE", format: "percent" },
          { key: "equityRatio", label: "自己資本比率", format: "percent" },
        ],
        minValues: { $state: "/filters" },
      }),
      b.el("Text", {
        text: "この UI は spec の `state` と `$bindState` / `$state` で構成されており、操作のたびにエージェントへ問い合わせる必要はありません。",
        tone: "muted",
      }),
      followUps(b, ["3社を総合評価して", "3社で売上成長率が一番高いのはどこ？"]),
    ]);
    return {
      text: "3社 × 直近5期（15件）を対象に、条件を自由に変えられるスクリーニング表を用意しました。",
      tools: [{ name: "get_financials", label: "財務データを取得: 3社 × 直近5期" }],
      spec: b.build(root),
    };
  },
};

const SWITCH_METRICS: { key: NumericKey; label: string; format: "million" | "percent" | "yen" | "times" }[] = [
  { key: "revenue", label: "売上高", format: "million" },
  { key: "operatingMargin", label: "営業利益率", format: "percent" },
  { key: "roe", label: "ROE", format: "percent" },
  { key: "eps", label: "EPS", format: "yen" },
  { key: "equityRatio", label: "自己資本比率", format: "percent" },
  { key: "revenuePerEmployee", label: "1人当たり売上", format: "million" },
];

export const metricSwitcher: Scenario = {
  id: "metric-switcher",
  title: "指標切替チャート",
  category: "インタラクティブ",
  samplePrompt: "指標を切り替えて3社を比較できるチャートを作って",
  uiHint: "タブ（状態バインド）× visible 条件で表示するチャートを切替",
  keywords: [
    ["切り替え", 6],
    ["切替", 6],
    ["チャートを作", 5],
    ["ダッシュボード", 5],
    ["自由に", 3],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    b.state = { metric: "revenue" };
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Card", { title: "3社比較チャート", subtitle: "タブで指標を切り替え" }, [
        b.el("SegmentedControl", {
          options: SWITCH_METRICS.map((m) => ({ value: m.key, label: m.label })),
          value: { $bindState: "/metric" },
        }),
        ...SWITCH_METRICS.map((m) =>
          b.el(
            "LineChart",
            {
              data: crossSeries(COMPANIES, m.key),
              xKey: "fiscalYear",
              series: companySeries(COMPANIES),
              format: m.format,
              height: 280,
              ...(m.format === "percent" ? { referenceY: 0 } : {}),
            },
            [],
            { visible: { $state: "/metric", eq: m.key } },
          ),
        ),
      ]),
      b.el("Text", {
        text: "各チャートは `visible: { $state: \"/metric\", eq: ... }` で表示制御しています。",
        tone: "muted",
      }),
      source(b),
      followUps(b, ["条件で3社をスクリーニングしたい", "3社を総合評価して"]),
    ]);
    return {
      text: "6つの指標をタブで切り替えられる比較チャートを作成しました。",
      tools: [{ name: "get_financials", label: "財務データを取得: 3社 × 10期 × 6指標" }],
      spec: b.build(root),
    };
  },
};

export const help: Scenario = {
  id: "help",
  title: "できること",
  category: "エージェント",
  samplePrompt: "何ができるの？",
  uiHint: "機能カード + 質問候補",
  keywords: [
    ["何ができる", 8],
    ["使い方", 6],
    ["ヘルプ", 6],
    ["help", 6],
    ["できること", 6],
  ],
  defaultCompany: "minato",
  build: () => {
    const b = new SpecBuilder();
    const card = (title: string, body: string, qs: string[]) =>
      b.el("Card", { title }, [b.el("Text", { text: body, tone: "muted" }), followUps(b, qs)]);
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Grid", { columns: 2 }, [
        card("企業を調べる", "概要・業績推移・セグメント・決算ハイライトを図表で回答します。", [
          "ミナトクラウドってどんな会社？",
          "ソラリス会計の事業セグメント別の売上と利益は？",
        ]),
        card("財務を読み解く", "安全性・キャッシュフロー・ROE分解など、指標の意味まで解説します。", [
          "ハルカHRの財務は健全？倒産リスクはない？",
          "ミナトクラウドのROEをデュポン分析で分解して",
        ]),
        card("比べる", "競合比較・ランキング・総合スコアで複数社を横並びにします。", [
          "ミナトクラウドを競合のソラリス会計と比較して",
          "3社で売上成長率が一番高いのはどこ？",
        ]),
        card("自分で操作する", "条件スライダーや指標タブなど、その場で操作できるUIを生成します。", [
          "条件で3社をスクリーニングしたい",
          "指標を切り替えて3社を比較できるチャートを作って",
        ]),
      ]),
      b.el("Callout", {
        tone: "neutral",
        title: "対象データ",
        body: "架空の3社（ミナトクラウド・ソラリス会計・ハルカHR）の2017/03〜2026/03期の財務データを保持しています。",
      }),
    ]);
    return {
      text: "企業の財務データについて、文章だけでなくグラフや表などのUIで回答するエージェントです。たとえば次のようなことができます。",
      tools: [],
      spec: b.build(root),
    };
  },
};

/** どのシナリオにもマッチしなかった場合 */
export const fallback: Scenario = {
  id: "fallback",
  title: "該当なし",
  category: "エージェント",
  samplePrompt: "トヨタの業績は？",
  uiHint: "データ範囲外の案内 + 代替の質問候補",
  keywords: [],
  defaultCompany: "minato",
  build: ({ message }) => {
    const b = new SpecBuilder();
    const root = b.el("Stack", { gap: "md" }, [
      b.el("Callout", {
        tone: "warning",
        title: "その質問にはまだ回答できません",
        body: `「${message.slice(0, 40)}」に対応するデータ・分析が見つかりませんでした。現在は架空の3社の財務データのみを扱っています。`,
      }),
      followUps(b, ["何ができるの？", "ミナトクラウドってどんな会社？", "3社を成長性・収益性・安全性などで総合評価して"]),
    ]);
    return {
      text: "申し訳ありません、うまく理解できませんでした。",
      tools: [{ name: "search_companies", label: `企業を検索: 「${message.slice(0, 20)}」→ 0件` }],
      spec: b.build(root),
    };
  },
};
