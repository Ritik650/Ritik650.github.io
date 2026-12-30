// Chooses a chart type for a query result (kept apart from Plot so the page can ask cheaply).
import type { QueryResult } from "./sql";

export type Spec =
  | { kind: "line"; x: string; y: string }
  | { kind: "bar"; cat: string; value: string }
  | { kind: "dot"; x: string; y: string };

export function pickChart(res: QueryResult): Spec | null {
  if (res.rows.length < 2) return null;
  const num = res.columns.filter((_, i) => res.numeric[i]);
  const first = res.columns[0];
  if (res.numeric[0] && num.length >= 2) {
    const xs = res.rows.map((r) => r[0] as number);
    const ordered = xs.every((v, i) => i === 0 || v > xs[i - 1]);
    const yearish = /year|date|day|month|week|_at$/i.test(first) || xs.every((v) => Number.isInteger(v) && v > 1800 && v < 2200);
    if (ordered && yearish) return { kind: "line", x: first, y: num[1] };
    return { kind: "dot", x: num[0], y: num[1] };
  }
  const catIdx = res.numeric.findIndex((n) => !n);
  if (catIdx >= 0 && num.length) return { kind: "bar", cat: res.columns[catIdx], value: num[0] };
  return null;
}

