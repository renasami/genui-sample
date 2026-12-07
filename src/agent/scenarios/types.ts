import type { Spec } from "@json-render/core";
import type { CompanyId, CompanyWithMetrics } from "@/domain/schema";
import type { ToolStep } from "../protocol";

export type ScenarioCategory = "企業分析" | "比較・ランキング" | "インタラクティブ" | "エージェント";

export interface ScenarioContext {
  message: string;
  /** 質問文・閲覧中の画面から決定した対象企業 */
  company: CompanyWithMetrics;
  /** 質問文に登場した企業（出現順） */
  mentioned: CompanyId[];
}

export interface ScenarioResult {
  /** UI の前に流すテキスト回答 */
  text: string;
  /** エージェントが呼んだ（ことにする）ツール */
  tools: Omit<ToolStep, "id">[];
  spec: Spec | null;
}

export interface Scenario {
  id: string;
  title: string;
  category: ScenarioCategory;
  /** サンプルとして表示する質問文 */
  samplePrompt: string;
  /** 表示上のヒント（どんなUIが出るか） */
  uiHint: string;
  /** 自由入力時のマッチング用キーワード（重み付き） */
  keywords: [string, number][];
  /** 社名が指定されなかった場合の既定企業 */
  defaultCompany: CompanyId;
  build: (ctx: ScenarioContext) => ScenarioResult;
}
