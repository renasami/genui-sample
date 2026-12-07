/**
 * 架空企業3社の財務データ（2017/03期〜2026/03期の10期分）。
 * すべて架空の値であり、実在の企業・人物・団体とは一切関係ありません。
 *
 * - ミナトクラウド   : 主対象。中小企業向けクラウド会計SaaS。急成長→初配当。
 * - ソラリス会計システム : 競合。老舗の会計パッケージ大手。安定・連続増配。
 * - ハルカHRテック   : 類似ドメイン。クラウド人事労務SaaS。赤字先行→黒字化。
 */
import { CompanyDataSchema, type AnnualRaw, type CompanyData } from "../schema";

const FISCAL_YEARS = [
  "2017/03",
  "2018/03",
  "2019/03",
  "2020/03",
  "2021/03",
  "2022/03",
  "2023/03",
  "2024/03",
  "2025/03",
  "2026/03",
] as const;

type Columns = Omit<{ [K in keyof AnnualRaw]: AnnualRaw[K][] }, "fiscalYear">;

/** 列指向で書いた数値を年次レコードの配列に変換する */
function fromColumns(cols: Columns): AnnualRaw[] {
  return FISCAL_YEARS.map((fiscalYear, i) => {
    const row = { fiscalYear } as Record<string, unknown>;
    for (const [key, values] of Object.entries(cols)) {
      if (values.length !== FISCAL_YEARS.length) {
        throw new Error(`column ${key} must have ${FISCAL_YEARS.length} values`);
      }
      row[key] = values[i];
    }
    return row as AnnualRaw;
  });
}

const minato: CompanyData = {
  id: "minato",
  code: "F101",
  name: "株式会社ミナトクラウド",
  shortName: "ミナトクラウド",
  role: "主対象",
  industry: "情報・通信業（SaaS）",
  market: "プライム",
  founded: 2011,
  listed: "2017年12月",
  headquarters: "東京都港区",
  fiscalMonth: 3,
  color: "#2563eb",
  feature:
    "中小企業・個人事業主向けクラウド会計の有力企業。会計を軸に経費精算・請求書・決済へ領域を拡大。解約率の低いストック収益が中心。",
  business:
    "【連結事業】クラウド会計58、経費精算22、請求書・決済14、導入支援他6（2026.3）",
  outlook:
    "【続伸】主力の会計は既存顧客の上位プラン移行が進み単価上昇。請求書・決済も法改正対応需要で伸びる。広告費を抑制し営業増益。配当は増配。",
  topics:
    "【AI】仕訳自動化のAIエージェント機能を全プランに標準搭載。地方金融機関との販売提携を拡大し、従業員20名以下の顧客層を開拓。",
  shareholders: [
    { name: "創業者資産管理会社", ratio: 21.4 },
    { name: "国内信託銀行（信託口）", ratio: 12.8 },
    { name: "海外機関投資家A", ratio: 6.1 },
    { name: "代表取締役", ratio: 5.3 },
    { name: "事業提携先（地方銀行）", ratio: 3.2 },
  ],
  segments: [
    { name: "クラウド会計", revenue: 10196, operatingIncome: 2520 },
    { name: "経費精算", revenue: 3868, operatingIncome: 610 },
    { name: "請求書・決済", revenue: 2461, operatingIncome: 120 },
    { name: "導入支援他", revenue: 1055, operatingIncome: 30 },
  ],
  forecast: {
    fiscalYear: "2027/03",
    revenue: 20800,
    operatingIncome: 4150,
    netIncome: 2950,
    dividendPerShare: 12,
  },
  events: [
    {
      fiscalYear: "2018/03",
      title: "新興市場に上場",
      description: "上場で約39億円を調達し、開発・営業体制を強化。",
      tone: "positive",
    },
    {
      fiscalYear: "2019/03",
      title: "営業黒字化",
      description: "上場2期目で営業損益が黒字に転換。",
      tone: "positive",
    },
    {
      fiscalYear: "2022/03",
      title: "請求書SaaS企業を買収",
      description: "公募増資と借入で買収資金を調達。のれんを計上。",
      tone: "neutral",
    },
    {
      fiscalYear: "2023/03",
      title: "広告投資で営業減益",
      description: "テレビCMなど先行投資で営業利益が前期比51%減。",
      tone: "negative",
    },
    {
      fiscalYear: "2025/03",
      title: "プライム市場へ移行・初配当",
      description: "市場区分を変更し、1株5円の初配当を実施。",
      tone: "positive",
    },
  ],
  annuals: fromColumns({
    revenue: [1820, 2640, 3710, 5050, 6480, 8120, 9860, 11940, 14610, 17580],
    operatingIncome: [-420, -180, 120, 560, 980, 1310, 640, 1420, 2390, 3280],
    ordinaryIncome: [-450, -200, 105, 548, 1002, 1335, 668, 1460, 2440, 3345],
    netIncome: [-480, -260, 62, 402, 710, 905, 380, 980, 1690, 2360],
    totalAssets: [3200, 6900, 7300, 8200, 9600, 15800, 16600, 18400, 21000, 24800],
    equity: [1500, 5100, 5160, 5560, 6270, 9880, 10260, 11240, 12930, 15130],
    interestBearingDebt: [600, 500, 400, 300, 200, 1500, 1300, 1100, 800, 500],
    operatingCF: [-210, 90, 520, 1010, 1560, 2050, 1480, 2620, 3810, 4950],
    investingCF: [-380, -520, -760, -940, -1180, -3850, -1620, -1740, -1980, -2240],
    financingCF: [900, 4100, -100, -100, -120, 4200, -260, -280, -420, -680],
    sharesOutstanding: [24000, 28400, 28600, 28800, 29000, 30800, 30900, 31000, 31100, 31200],
    dividendPerShare: [0, 0, 0, 0, 0, 0, 0, 0, 5, 8],
    employees: [140, 210, 300, 410, 520, 680, 860, 960, 1080, 1210],
    stockPrice: [null, 1450, 1720, 2100, 3900, 2900, 1650, 2050, 2480, 2950],
  }),
};

const solaris: CompanyData = {
  id: "solaris",
  code: "F102",
  name: "ソラリス会計システム株式会社",
  shortName: "ソラリス会計",
  role: "競合",
  industry: "情報・通信業（ソフトウェア）",
  market: "プライム",
  founded: 1985,
  listed: "1999年3月",
  headquarters: "大阪府大阪市",
  fiscalMonth: 3,
  color: "#ea580c",
  feature:
    "会計・販売管理パッケージの老舗。中堅企業と会計事務所に強固な顧客基盤。保守収入が厚く財務は盤石。連続増配を継続。",
  business:
    "【連結事業】パッケージ・保守46、クラウドサービス34、受託開発14、機器販売6（2026.3）",
  outlook:
    "【増益】パッケージからクラウドへの移行が順調で、クラウド売上は前期比2割増。移行に伴う一時的な売上減は一巡。人件費増をこなし営業増益。",
  topics:
    "【還元】総還元性向60%目標を掲げ自社株買いを継続。会計事務所向けに顧問先一括管理のクラウド新版を投入。",
  shareholders: [
    { name: "創業家資産管理会社", ratio: 18.2 },
    { name: "国内信託銀行（信託口）", ratio: 14.5 },
    { name: "従業員持株会", ratio: 4.8 },
    { name: "取引先金融機関", ratio: 3.9 },
    { name: "海外機関投資家B", ratio: 3.1 },
  ],
  segments: [
    { name: "パッケージ・保守", revenue: 14398, operatingIncome: 3560 },
    { name: "クラウドサービス", revenue: 10642, operatingIncome: 1240 },
    { name: "受託開発", revenue: 4382, operatingIncome: 330 },
    { name: "機器販売", revenue: 1878, operatingIncome: 40 },
  ],
  forecast: {
    fiscalYear: "2027/03",
    revenue: 32800,
    operatingIncome: 5500,
    netIncome: 3800,
    dividendPerShare: 50,
  },
  events: [
    {
      fiscalYear: "2021/03",
      title: "コロナ禍で減収減益",
      description: "導入案件の延期で受託・機器販売が落ち込み、営業利益は前期比23%減。",
      tone: "negative",
    },
    {
      fiscalYear: "2021/03",
      title: "クラウド移行投資を本格化",
      description: "クラウド基盤刷新に向けて投資を倍増。手元資金確保のため借入も実施。",
      tone: "neutral",
    },
    {
      fiscalYear: "2023/03",
      title: "自社株買いを開始",
      description: "総還元性向60%目標を公表し、以降継続的に自社株買いを実施。",
      tone: "positive",
    },
    {
      fiscalYear: "2026/03",
      title: "10期連続増配",
      description: "年間配当46円。2017/03期の22円から倍以上に。",
      tone: "positive",
    },
  ],
  annuals: fromColumns({
    revenue: [24100, 24800, 25300, 25900, 24700, 25600, 26900, 28200, 29800, 31300],
    operatingIncome: [3610, 3720, 3790, 3850, 2980, 3330, 3900, 4370, 4770, 5170],
    ordinaryIncome: [3680, 3800, 3880, 3920, 3050, 3410, 3990, 4460, 4880, 5290],
    netIncome: [2450, 2540, 2600, 2580, 1890, 2280, 2690, 3010, 3320, 3600],
    totalAssets: [38200, 39500, 40800, 41900, 42600, 44100, 45800, 47600, 49300, 51200],
    equity: [27600, 28800, 30000, 31100, 31700, 33000, 34400, 35800, 37200, 38700],
    interestBearingDebt: [1200, 1000, 800, 600, 2600, 2200, 1800, 1400, 1000, 600],
    operatingCF: [3900, 4050, 4150, 4200, 3300, 3800, 4350, 4800, 5250, 5600],
    investingCF: [-1200, -1350, -1500, -1650, -2900, -2600, -2400, -2300, -2500, -2700],
    financingCF: [-1400, -1450, -1500, -1550, 700, -1600, -1900, -2200, -2500, -2800],
    sharesOutstanding: [43000, 43000, 43000, 42800, 42800, 42800, 42500, 42200, 41800, 41500],
    dividendPerShare: [22, 24, 26, 28, 30, 32, 34, 38, 42, 46],
    employees: [1650, 1680, 1700, 1720, 1740, 1760, 1800, 1850, 1900, 1960],
    stockPrice: [980, 1080, 1050, 1120, 1020, 1180, 1160, 1350, 1580, 1760],
  }),
};

const haruka: CompanyData = {
  id: "haruka",
  code: "F103",
  name: "株式会社ハルカHRテック",
  shortName: "ハルカHR",
  role: "類似ドメイン",
  industry: "情報・通信業（SaaS）",
  market: "グロース",
  founded: 2014,
  listed: "2019年10月",
  headquarters: "東京都渋谷区",
  fiscalMonth: 3,
  color: "#16a34a",
  feature:
    "クラウド人事労務・給与計算SaaS。入退社手続きの電子化から勤怠・タレントマネジメントへ展開。中堅企業の大型契約が増加。",
  business: "【連結事業】労務・給与クラウド62、勤怠管理25、タレントマネジメント13（2026.3）",
  outlook:
    "【連続最高益】大型案件の獲得で顧客単価が上昇。採用ペースを抑え営業利益率は改善基調。無配継続も、配当方針の検討を開始。",
  topics:
    "【連携】会計SaaS各社とのAPI連携を拡充し、給与仕訳の自動連携に対応。従業員1,000名超の顧客が2割増。",
  shareholders: [
    { name: "代表取締役", ratio: 24.6 },
    { name: "ベンチャーキャピタルC", ratio: 9.7 },
    { name: "国内信託銀行（信託口）", ratio: 8.9 },
    { name: "事業会社D", ratio: 5.0 },
    { name: "取締役CTO", ratio: 4.2 },
  ],
  segments: [
    { name: "労務・給与クラウド", revenue: 6857, operatingIncome: 1320 },
    { name: "勤怠管理", revenue: 2765, operatingIncome: 380 },
    { name: "タレントマネジメント", revenue: 1438, operatingIncome: -140 },
  ],
  forecast: {
    fiscalYear: "2027/03",
    revenue: 12700,
    operatingIncome: 2050,
    netIncome: 1480,
    dividendPerShare: 0,
  },
  events: [
    {
      fiscalYear: "2018/03",
      title: "シリーズC調達",
      description: "ベンチャーキャピタルから約22億円を調達し、開発人員を倍増。",
      tone: "neutral",
    },
    {
      fiscalYear: "2020/03",
      title: "グロース市場に上場",
      description: "上場で約74億円を調達。営業赤字は縮小傾向に。",
      tone: "positive",
    },
    {
      fiscalYear: "2022/03",
      title: "営業黒字化",
      description: "創業8期目で営業損益が初の黒字に転換。",
      tone: "positive",
    },
    {
      fiscalYear: "2023/03",
      title: "株価が上場来安値",
      description: "グロース株の調整局面で株価が1,850円まで下落。",
      tone: "negative",
    },
  ],
  annuals: fromColumns({
    revenue: [640, 1120, 1890, 2980, 4210, 5520, 6950, 8330, 9720, 11060],
    operatingIncome: [-890, -1240, -1060, -620, -210, 180, 540, 820, 1180, 1560],
    ordinaryIncome: [-900, -1255, -1080, -650, -190, 195, 560, 845, 1210, 1600],
    netIncome: [-905, -1262, -1095, -680, -230, 120, 390, 610, 880, 1150],
    totalAssets: [1800, 2900, 3400, 10400, 10200, 10500, 11300, 12300, 13600, 15200],
    equity: [1300, 2200, 1900, 8600, 8400, 8540, 8950, 9580, 10480, 11650],
    interestBearingDebt: [200, 300, 800, 500, 600, 500, 400, 300, 200, 100],
    operatingCF: [-760, -1050, -820, -380, 120, 610, 1080, 1420, 1810, 2250],
    investingCF: [-150, -240, -310, -420, -560, -680, -820, -950, -1100, -1250],
    financingCF: [1800, 2250, 1150, 7400, 80, -110, -100, -100, -100, -100],
    sharesOutstanding: [9000, 11000, 12500, 18400, 18500, 18600, 18700, 18800, 18900, 19000],
    dividendPerShare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    employees: [60, 95, 150, 230, 320, 410, 500, 580, 660, 740],
    stockPrice: [null, null, null, 2450, 3980, 2650, 1850, 2100, 2380, 2900],
  }),
};

/** 期首現金残高（2016/03期末）。CFの積み上げで各期の現金残高を算出する。 */
export const OPENING_CASH: Record<CompanyData["id"], number> = {
  minato: 1100,
  solaris: 9800,
  haruka: 500,
};

/** Zod で検証済みの生データ */
export const RAW_COMPANIES: CompanyData[] = [minato, solaris, haruka].map((c) =>
  CompanyDataSchema.parse(c),
);
