/** 表示用フォーマッタ。金額は「百万円」単位を前提とする。 */

export type ValueFormat = "number" | "million" | "percent" | "yen" | "times" | "count";

const nf = (digits = 0) =>
  new Intl.NumberFormat("ja-JP", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

/** 百万円 → 「1兆2,345億円」「123億円」「4.5億円」のような日本語表記 */
export function formatMillionYen(v: number): string {
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v);
  if (abs >= 1_000_000) {
    const cho = Math.floor(abs / 1_000_000);
    const oku = Math.round((abs % 1_000_000) / 100);
    return `${sign}${cho}兆${oku > 0 ? `${nf().format(oku)}億` : ""}円`;
  }
  if (abs >= 10_000) return `${sign}${nf().format(Math.round(abs / 100))}億円`;
  if (abs >= 100) return `${sign}${nf(1).format(abs / 100)}億円`;
  return `${sign}${nf().format(abs)}百万円`;
}

export function formatValue(v: number | null | undefined, format: ValueFormat = "number"): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  switch (format) {
    case "million":
      return formatMillionYen(v);
    case "percent":
      return `${nf(1).format(v)}%`;
    case "yen":
      return `${nf(Number.isInteger(v) ? 0 : 1).format(v)}円`;
    case "times":
      return `${nf(1).format(v)}倍`;
    case "count":
      return `${nf().format(v)}`;
    default:
      return nf(Number.isInteger(v) ? 0 : 1).format(v);
  }
}

/** 軸ラベル用の短い表記 */
export function formatAxis(v: number, format: ValueFormat = "number"): string {
  switch (format) {
    case "million": {
      const abs = Math.abs(v);
      if (abs >= 10_000) return `${nf().format(v / 100)}億`;
      if (abs >= 100) return `${nf(abs >= 1000 ? 0 : 1).format(v / 100)}億`;
      return nf().format(v);
    }
    case "percent":
      return `${v}%`;
    case "yen":
      return `${nf().format(v)}`;
    case "times":
      return `${v}x`;
    default:
      return nf().format(v);
  }
}

export function formatDelta(v: number | null | undefined, suffix = "%"): string {
  if (v === null || v === undefined) return "—";
  const s = v > 0 ? "+" : "";
  return `${s}${nf(1).format(v)}${suffix}`;
}
