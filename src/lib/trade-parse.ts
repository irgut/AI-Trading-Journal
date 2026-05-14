export function normalizeSide(raw: string | undefined): "long" | "short" {
  const s = (raw ?? "").toLowerCase();
  if (
    s.includes("short") ||
    s.includes("sell") ||
    s === "s" ||
    s === "-1"
  ) {
    return "short";
  }
  return "long";
}

export function parseMoneyNumber(raw: string | undefined): number {
  if (raw === undefined) return NaN;
  let s = String(raw).trim();
  if (s.startsWith("(") && s.endsWith(")")) {
    s = `-${s.slice(1, -1)}`;
  }
  const cleaned = s.replace(/[^0-9.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}
