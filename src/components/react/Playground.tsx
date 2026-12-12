import { useCallback, useEffect, useRef, useState } from "react";
import type { Preset } from "../../data/queries";
import type { Db, QueryResult } from "../../scripts/sql";
import { pickChart } from "../../scripts/pickchart";

type Column = { name: string; type: string; note: string };
type TableInfo = { name: string; about: string; rows: number; columns: Column[] };
type Props = { tables: TableInfo[]; presets: Preset[] };
type Status = { kind: "idle" } | { kind: "loading"; step: string } | { kind: "ready"; version: string } | { kind: "error"; message: string };

let dbPromise: Promise<Db> | null = null;

const cell = (v: unknown) => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return Number.isInteger(v) ? v.toLocaleString("en-US") : String(+v.toFixed(4));
  return String(v);
};

export default function Playground({ tables, presets }: Props) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [sql, setSql] = useState(presets[0].sql);
  const [active, setActive] = useState(presets[0].id);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [view, setView] = useState<"table" | "chart">("chart");
  const chartRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const ensureDb = useCallback(() => {
    if (!dbPromise) {
      setStatus({ kind: "loading", step: "Preparing" });
      dbPromise = import("../../scripts/sql")
        .then(({ openDb }) => openDb(tables.map((t) => t.name), (step) => setStatus({ kind: "loading", step })))
        .then((db) => {
          setStatus({ kind: "ready", version: db.version });
          return db;
        })
        .catch((e: unknown) => {
          dbPromise = null;
          const message = e instanceof Error ? e.message : String(e);
          setStatus({ kind: "error", message });
          throw e;
        });
    } else {
      dbPromise.then((db) => setStatus({ kind: "ready", version: db.version })).catch(() => {});
    }
    return dbPromise;
  }, [tables]);

  const run = useCallback(
    async (text: string) => {
      setRunning(true);
      setError(null);
      try {
        const db = await ensureDb();
        const res = await db.query(text);
        setResult(res);
      } catch (e) {
        if (dbPromise) setError(e instanceof Error ? e.message : String(e));
      } finally {
        setRunning(false);
      }
    },
    [ensureDb],
  );

  // Draw (or redraw) the chart for the current result.
  useEffect(() => {
    const el = chartRef.current;
    if (!el || !result) return;
    if (view !== "chart" || !pickChart(result)) return;
    let cancelled = false;
    let lastWidth = 0;
    const draw = () =>
      import("../../scripts/autochart").then(({ drawChart }) => {
        if (!cancelled) drawChart(el, result);
      });
    const onTheme = () => draw();
    const ro = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      if (w > 0 && Math.abs(w - lastWidth) > 2) {
        lastWidth = w;
        draw();
      }
    });
    ro.observe(el);
    addEventListener("themechange", onTheme);
    return () => {
      cancelled = true;
      ro.disconnect();
      removeEventListener("themechange", onTheme);
    };
  }, [result, view]);

  // The command palette can ask for the playground.
  useEffect(() => {
    const open = () => void run(sql);
    addEventListener("playground:open", open);
    return () => removeEventListener("playground:open", open);
  }, [run, sql]);

  const choose = (p: Preset) => {
    setActive(p.id);
    setSql(p.sql);
    void run(p.sql);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void run(sql);
    }
  };

  const insert = (text: string) => {
    const el = editorRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const next = sql.slice(0, a) + text + sql.slice(b);
    setSql(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + text.length, a + text.length);
    });
  };

  const loading = status.kind === "loading";
  const hasChart = !!result && pickChart(result) !== null;
  const showChart = view === "chart" && hasChart;

  return (
    <div className="pg panel overflow-hidden">
      <div className="mono flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5 text-xs text-faint sm:px-5">
        <span className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${status.kind === "ready" ? "bg-accent" : status.kind === "error" ? "bg-danger" : loading ? "animate-pulse bg-amber" : "bg-line-2"}`}
            aria-hidden="true"
          />
          duckdb-wasm · runs in your browser
        </span>
        <span className="ml-auto" role="status" aria-live="polite">
          {status.kind === "idle" && "not loaded"}
          {status.kind === "loading" && `${status.step}…`}
          {status.kind === "ready" && `ready · DuckDB ${status.version}`}
          {status.kind === "error" && "could not start"}
        </span>
      </div>

      <div className="grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <aside className="border-b border-line p-4 lg:border-r lg:border-b-0" aria-label="Tables">
          <p className="mono text-[0.6875rem] tracking-[0.14em] text-faint uppercase">Tables</p>
          <ul className="mt-2 space-y-1">
            {tables.map((t) => (
              <li key={t.name}>
                <details className="group">
                  <summary className="mono flex cursor-pointer list-none items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[0.8125rem] text-fg hover:bg-bg-3">
                    <span className="truncate">{t.name}</span>
                    <span className="shrink-0 text-[0.6875rem] text-faint">{t.rows}</span>
                  </summary>
                  <div className="mb-2 ml-2 border-l border-line pl-3">
                    <p className="py-1 text-xs leading-snug text-muted">{t.about}</p>
                    <ul className="mono space-y-0.5 text-[0.6875rem]">
                      {t.columns.map((c) => (
                        <li key={c.name} title={c.note || undefined}>
                          <button type="button" className="text-left text-muted hover:text-accent" onClick={() => insert(c.name)}>
                            {c.name}
                          </button>{" "}
                          <span className="text-faint">{c.type.toLowerCase()}</span>
                        </li>
                      ))}
                    </ul>
                    <button type="button" className="link mono mt-1.5 text-[0.6875rem]" onClick={() => insert(t.name)}>
                      insert name
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preset questions">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => choose(p)}
                aria-pressed={active === p.id}
                className={`rounded-full border px-3 py-1.5 text-left text-[0.8125rem] transition-colors ${active === p.id ? "border-accent bg-accent-soft text-fg" : "border-line text-muted hover:border-line-2 hover:text-fg"}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <label htmlFor="sql-editor" className="sr-only">
            SQL query
          </label>
          <textarea
            id="sql-editor"
            ref={editorRef}
            value={sql}
            onChange={(e) => {
              setSql(e.target.value);
              setActive("");
            }}
            onKeyDown={onKey}
            spellCheck={false}
            rows={8}
            className="mono mt-4 block w-full resize-y rounded-lg border border-line bg-bg px-3.5 py-3 text-[0.8125rem] leading-6 text-fg outline-none focus:border-accent"
          />

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary !min-h-10 !py-2 text-sm" onClick={() => void run(sql)} disabled={running || loading}>
              {status.kind === "idle" ? "Open the playground and run" : running || loading ? "Running…" : "Run query"}
            </button>
            <span className="mono text-xs text-faint">
              <kbd className="kbd">Ctrl</kbd> + <kbd className="kbd">Enter</kbd> runs it
            </span>
            {status.kind === "idle" && (
              <span className="text-xs text-muted">Loads the DuckDB engine (a few MB) only now, from jsDelivr.</span>
            )}
          </div>

          {status.kind === "error" && (
            <p className="mono mt-4 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
              The database could not start: {status.message}. Try again, or open the projects' own dashboards instead.
            </p>
          )}
          {error && (
            <pre className="mono mt-4 overflow-x-auto rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs whitespace-pre-wrap text-danger">
              {error}
            </pre>
          )}

          {result && (
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="mono text-xs text-faint">
                  {result.total.toLocaleString("en-US")} row{result.total === 1 ? "" : "s"} · {result.ms.toFixed(0)} ms
                  {result.total > result.rows.length && ` · showing ${result.rows.length}`}
                </p>
                <div className="mono flex rounded-lg border border-line p-0.5 text-xs" role="tablist" aria-label="Result view">
                  {(["chart", "table"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="tab"
                      aria-selected={view === v}
                      disabled={v === "chart" && !hasChart}
                      onClick={() => setView(v)}
                      className={`rounded-md px-2.5 py-1 ${view === v && (v === "table" || hasChart) ? "bg-bg-3 text-fg" : "text-muted"} disabled:opacity-40`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div className={showChart ? "mt-3" : "hidden"}>
                <div ref={chartRef} className="pg-chart" />
              </div>
              <div className={showChart ? "hidden" : "mt-3 max-h-[26rem] overflow-auto rounded-lg border border-line"}>
                <table className="mono w-full text-left text-xs">
                  <thead className="sticky top-0 bg-bg-3 text-faint">
                    <tr>
                      {result.columns.map((c, i) => (
                        <th key={c} scope="col" className={`px-3 py-2 font-medium whitespace-nowrap ${result.numeric[i] ? "text-right" : ""}`}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r, ri) => (
                      <tr key={ri} className="border-t border-line/70">
                        {r.map((v, ci) => (
                          <td key={ci} className={`px-3 py-1.5 whitespace-nowrap ${result.numeric[ci] ? "text-right tabular-nums text-fg" : "text-muted"}`}>
                            {cell(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
