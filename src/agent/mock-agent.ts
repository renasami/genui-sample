/**
 * LLM を呼ばずに動作するモックエージェント。
 *
 * 1. 質問文からシナリオ（意図）と対象企業を推定する   ← 本番では LLM の tool 選択
 * 2. シナリオがデータを取得して json-render の spec を組み立てる ← 本番では LLM の UI 生成
 * 3. spec をカタログで検証し、テキスト → JSON Patch の順にストリーミングする
 *
 * 本番化する際は 1・2 を LLM に置き換え、3 のストリーム形式はそのまま使える設計にしている。
 */
import { validateSpec } from "@json-render/core";
import { catalog } from "@/genui/catalog";
import type { CompanyId } from "@/domain/schema";
import { getCompany } from "@/domain/metrics";
import { detectCompanies } from "./data-tools";
import type { ChatRequest, Chunk } from "./protocol";
import { FALLBACK, SCENARIOS, findScenario, type Scenario } from "./scenarios";
import { specToPatches } from "./spec-builder";

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/\s+/g, "");

/** キーワードの重み付き一致で最もそれらしいシナリオを選ぶ */
export function matchScenario(message: string): { scenario: Scenario; score: number } {
  const m = normalize(message);
  let best: { scenario: Scenario; score: number } = { scenario: FALLBACK, score: 0 };
  for (const s of SCENARIOS) {
    if (normalize(s.samplePrompt) === m) return { scenario: s, score: Infinity };
    const score = s.keywords.reduce((acc, [kw, w]) => (m.includes(normalize(kw)) ? acc + w : acc), 0);
    if (score > best.score) best = { scenario: s, score };
  }
  return best;
}

const GENERIC_SUBJECTS = [
  "3社",
  "三社",
  "2社",
  "各社",
  "この会社",
  "この企業",
  "同社",
  "競合",
  "直近",
  "今期",
  "前期",
  "会社",
  "企業",
  "財務",
  "売上",
  "業界",
  "株価",
  "指標",
  "何",
  "どこ",
];

/**
 * 「トヨタの業績は？」のように、保持していない企業について聞かれたかを簡易判定する。
 * 文頭の「〇〇の」「〇〇って」「〇〇は」を主語とみなし、既知企業・一般語でなければ未知企業とする。
 */
export function mentionsUnknownCompany(message: string): boolean {
  const m = message.normalize("NFKC").trim().match(/^(.{2,12}?)(の|って|は|を)/);
  if (!m) return false;
  const subject = m[1];
  if (detectCompanies(subject).length > 0) return false;
  if (GENERIC_SUBJECTS.some((g) => subject.includes(g))) return false;
  // 主語が分析キーワード（「キャッシュフローは」「ROEを」など）なら企業名ではない
  const ns = normalize(subject);
  if (SCENARIOS.some((s) => s.keywords.some(([kw]) => ns.includes(normalize(kw))))) return false;
  if (/^[0-9０-９]/.test(subject)) return false;
  return /[゠-ヿ一-鿿A-Za-z]/.test(subject);
}

export interface PlannedResponse {
  scenario: Scenario;
  companyId: CompanyId;
  chunks: Chunk[];
}

/** リクエストから応答チャンク列を組み立てる（ストリーミングの遅延は呼び出し側で付与） */
export function planResponse(req: ChatRequest): PlannedResponse {
  const mentioned = detectCompanies(req.message);
  const scenario =
    (req.scenarioId && findScenario(req.scenarioId)) ||
    (mentioned.length === 0 && mentionsUnknownCompany(req.message)
      ? FALLBACK
      : matchScenario(req.message).scenario);
  const companyId = mentioned[0] ?? req.context?.companyId ?? scenario.defaultCompany;

  const result = scenario.build({
    message: req.message,
    company: getCompany(companyId),
    mentioned,
  });

  // LLM 出力を想定し、構造（validateSpec）と props の型（catalog.validate）を検証する
  if (result.spec) {
    const structure = validateSpec(result.spec);
    const typed = catalog.validate(result.spec);
    if (!structure.valid || !typed.success) {
      console.warn(`[mock-agent] invalid spec in ${scenario.id}`, structure.issues, typed.error);
    }
  }

  const chunks: Chunk[] = [{ type: "meta", scenarioId: scenario.id, title: scenario.title }];
  result.tools.forEach((t, i) => {
    const step = { ...t, id: `${scenario.id}-${i}` };
    chunks.push({ type: "tool", status: "start", step });
    chunks.push({ type: "tool", status: "end", step });
  });
  // テキストは数文字ずつに分割してトークンストリーミングを模す
  const chars = Array.from(result.text);
  for (let i = 0; i < chars.length; i += 4) {
    chunks.push({ type: "text-delta", delta: chars.slice(i, i + 4).join("") });
  }
  if (result.spec) {
    for (const patch of specToPatches(result.spec)) chunks.push({ type: "patch", patch });
  }
  chunks.push({ type: "done" });
  return { scenario, companyId, chunks };
}

/**
 * チャンク種別ごとの擬似レイテンシ（ms）。speed=1 が基準。
 *
 * 実際の LLM はトークンを順に出力するため、データ量の多い要素（チャートや表）ほど
 * 出力に時間がかかる。パッチの JSON 文字数に比例した待ち時間を入れてそれを再現する。
 */
export function delayFor(chunk: Chunk, speed = 1): number {
  const base = (() => {
    switch (chunk.type) {
      case "tool":
        return chunk.status === "start" ? 200 : 1000;
      case "text-delta":
        return 60;
      case "patch": {
        // 親子付けだけのパッチはほぼ一瞬
        if (chunk.patch.path.endsWith("/children/-")) return 40;
        const size = JSON.stringify(chunk.patch.value ?? null).length;
        return Math.min(2400, 180 + size * 1.1);
      }
      default:
        return 0;
    }
  })();
  return speed === 0 ? 0 : Math.round(base / speed);
}
