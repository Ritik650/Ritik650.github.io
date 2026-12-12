import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { navigate } from "astro:transitions/client";
import { currentTheme, prefersReducedMotion, toggleTheme } from "../../scripts/theme";

type RunLink = { slug: string; title: string; live: string };
type Props = { runs: RunLink[]; resumeUrl: string; github: string };
type Command = { id: string; group: string; label: string; hint?: string; keywords?: string; disabled?: boolean; run: () => void };

function goTo(id: string) {
  if (location.pathname === "/") {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -72 });
    else el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    history.replaceState(history.state, "", `#${id}`);
  } else {
    void navigate(`/#${id}`);
  }
}

const external = (href: string) => window.open(href, "_blank", "noopener");

export default function CommandPalette({ runs, resumeUrl, github }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [theme, setThemeLabel] = useState<"dark" | "light">("dark");
  const [toast, setToast] = useState("");

  const commands = useMemo<Command[]>(() => {
    const list: Command[] = [
      { id: "ingest", group: "Go to", label: "About", hint: "01 Ingest", run: () => goTo("ingest") },
      { id: "transform", group: "Go to", label: "Skills schema", hint: "02 Transform", run: () => goTo("transform") },
      { id: "model", group: "Go to", label: "Projects", hint: "03 Model", keywords: "runs work", run: () => goTo("model") },
      { id: "case", group: "Go to", label: "Case study: court delays", keywords: "scrollytelling justice", run: () => goTo("case-study") },
      { id: "hack", group: "Go to", label: "Hackathons", keywords: "commit graph events", run: () => goTo("hackathons") },
      { id: "serve", group: "Go to", label: "SQL playground", hint: "04 Serve", keywords: "duckdb query", run: () => goTo("playground") },
      { id: "contact", group: "Go to", label: "Contact", keywords: "email hire message", run: () => goTo("contact") },
      ...runs.map((r) => ({
        id: `run-${r.slug}`,
        group: "Runs",
        label: r.title,
        hint: "run log",
        keywords: r.slug,
        run: () => void navigate(`/work/${r.slug}/`),
      })),
      ...runs
        .filter((r) => r.live)
        .map((r) => ({ id: `live-${r.slug}`, group: "Live", label: `${r.title}: live dashboard`, hint: "↗", keywords: r.slug, run: () => external(r.live) })),
      {
        id: "query",
        group: "Actions",
        label: "Run a query in the playground",
        keywords: "sql duckdb",
        run: () => {
          goTo("playground");
          setTimeout(() => dispatchEvent(new Event("playground:open")), 350);
        },
      },
      { id: "theme", group: "Actions", label: `Switch to ${theme === "dark" ? "light" : "dark"} theme`, keywords: "dark light mode colour", run: () => toggleTheme() },
      resumeUrl
        ? { id: "resume", group: "Actions", label: "Download résumé (PDF)", keywords: "cv resume", run: () => window.open(resumeUrl, "_blank") }
        : { id: "resume", group: "Actions", label: "Résumé PDF (coming soon)", keywords: "cv resume", disabled: true, run: () => {} },
      {
        id: "copy",
        group: "Actions",
        label: "Copy link to this page",
        keywords: "share url",
        run: () => {
          void navigator.clipboard?.writeText(location.href).then(() => setToast("Link copied"));
        },
      },
      { id: "github", group: "Links", label: "GitHub profile", hint: "↗", run: () => external(github) },
    ];
    return list;
  }, [runs, resumeUrl, github, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    const words = q.split(/\s+/);
    return commands
      .map((c) => {
        const hay = `${c.label} ${c.group} ${c.hint ?? ""} ${c.keywords ?? ""}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return null;
        const score = c.label.toLowerCase().startsWith(q) ? 0 : c.label.toLowerCase().includes(q) ? 1 : 2;
        return { c, score };
      })
      .filter((x): x is { c: Command; score: number } => x !== null)
      .sort((a, b) => a.score - b.score)
      .map((x) => x.c);
  }, [commands, query]);

  const open = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    setThemeLabel(currentTheme());
    setQuery("");
    setIndex(0);
    setToast("");
    d.showModal();
    requestAnimationFrame(() => input.current?.focus());
  }, []);
  const close = useCallback(() => dialog.current?.close(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) close();
        else open();
      }
    };
    const onOpen = () => open();
    addEventListener("keydown", onKey);
    addEventListener("palette:open", onOpen);
    if (window.__paletteWanted) {
      window.__paletteWanted = false;
      open();
    }
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("palette:open", onOpen);
    };
  }, [open, close]);

  useEffect(() => setIndex(0), [query]);

  useEffect(() => {
    document.getElementById(`cmd-${filtered[index]?.id}`)?.scrollIntoView({ block: "nearest" });
  }, [index, filtered]);

  const exec = (c: Command | undefined) => {
    if (!c || c.disabled) return;
    if (c.id !== "copy") close();
    window.__paletteWanted = false;
    c.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      exec(filtered[index]);
    }
  };

  let lastGroup = "";
  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label="Command menu"
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
      onClose={() => (window.__paletteWanted = false)}
    >
      <div className="palette-box" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <span className="mono text-sm text-accent" aria-hidden="true">
            &gt;
          </span>
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a section, open a run, switch theme…"
            className="h-13 w-full bg-transparent text-[0.95rem] text-fg outline-none placeholder:text-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={filtered[index] ? `cmd-${filtered[index].id}` : undefined}
            aria-autocomplete="list"
          />
          <kbd className="kbd shrink-0">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[min(60svh,26rem)] overflow-y-auto p-2" aria-label="Commands">
          {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">0 rows returned.</li>}
          {filtered.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={c.id} role="presentation">
                {header && <p className="mono px-3 pt-3 pb-1 text-[0.6875rem] tracking-[0.14em] text-faint uppercase">{header}</p>}
                <div
                  id={`cmd-${c.id}`}
                  role="option"
                  aria-selected={i === index}
                  aria-disabled={c.disabled || undefined}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => exec(c)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm ${i === index ? "bg-bg-3 text-fg" : "text-muted"} ${c.disabled ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <span>{c.label}</span>
                  {c.hint && <span className="mono shrink-0 text-xs text-faint">{c.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mono flex items-center gap-4 border-t border-line px-4 py-2 text-[0.6875rem] text-faint">
          <span>
            <kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> move
          </span>
          <span>
            <kbd className="kbd">↵</kbd> run
          </span>
          <span className="ml-auto text-accent" role="status">
            {toast}
          </span>
        </div>
      </div>
    </dialog>
  );
}
