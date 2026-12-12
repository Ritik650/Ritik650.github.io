// Picks a chart for a query result and draws it with Observable Plot, in the page's theme colours.
import * as Plot from "@observablehq/plot";
import type { QueryResult } from "./sql";
import { pickChart } from "./pickchart";
import { cssVar } from "./theme";

const fmt = (v: number) =>
  Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1e4 ? `${Math.round(v / 1e3)}k` : `${+v.toFixed(2)}`;

export function drawChart(el: HTMLElement, res: QueryResult): boolean {
  const spec = pickChart(res);
  el.replaceChildren();
  if (!spec) return false;
  const data = res.rows.map((r) => Object.fromEntries(res.columns.map((c, i) => [c, r[i]])));
  const accent = cssVar("--accent");
  const muted = cssVar("--muted");
  const line = cssVar("--line-2");
  const width = Math.max(280, el.clientWidth);
  const style = { background: "transparent", color: muted, fontFamily: "JetBrains Mono Variable, ui-monospace, monospace", fontSize: "11px", overflow: "visible" };

  let figure: Element;
  if (spec.kind === "bar") {
    const labels = data.map((d) => String(d[spec.cat]));
    const longest = Math.max(...labels.map((l) => l.length));
    figure = Plot.plot({
      width,
      height: Math.max(140, data.length * 26 + 44),
      marginLeft: Math.min(210, 14 + longest * 6.8),
      marginRight: 56,
      style,
      x: { label: spec.value, grid: true, tickFormat: (v: number) => fmt(v) },
      y: { label: null, domain: labels },
      marks: [
        Plot.barX(data, { x: spec.value, y: (d) => String(d[spec.cat]), fill: accent, rx: 3, tip: true }),
        Plot.ruleX([0], { stroke: line }),
        Plot.text(data, {
          x: spec.value,
          y: (d) => String(d[spec.cat]),
          text: (d) => fmt(Number(d[spec.value])),
          dx: 5,
          textAnchor: "start",
          fill: muted,
        }),
      ],
    });
  } else if (spec.kind === "line") {
    figure = Plot.plot({
      width,
      height: 280,
      marginLeft: 48,
      style,
      x: { label: spec.x, tickFormat: (v: number) => (Number.isInteger(v) && v > 1800 ? String(v) : fmt(v)) },
      y: { label: spec.y, grid: true },
      marks: [
        Plot.lineY(data, { x: spec.x, y: spec.y, stroke: accent, strokeWidth: 2 }),
        Plot.dot(data, { x: spec.x, y: spec.y, fill: accent, r: 2.5, tip: true }),
      ],
    });
  } else {
    figure = Plot.plot({
      width,
      height: 300,
      marginLeft: 52,
      style,
      grid: true,
      x: { label: spec.x },
      y: { label: spec.y },
      marks: [Plot.dot(data, { x: spec.x, y: spec.y, fill: accent, fillOpacity: 0.75, r: 4, tip: true })],
    });
  }
  el.append(figure);
  return true;
}
