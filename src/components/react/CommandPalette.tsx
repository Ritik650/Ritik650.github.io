import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { navigate } from "astro:transitions/client";
import { currentTheme, toggleTheme } from "../../scripts/theme";

type ProjectLink = { slug: string; title: string };
type Props = { projects: ProjectLink[]; resumeUrl: string; github: string; linkedin: string };
type Command = { id: string; group: string; label: string; keywords?: string; run: () => void };

const go = (href: string) => () => void navigate(href);
const external = (href: string) => window.open(href, "_blank", "noopener");

export default function CommandPalette({ projects, resumeUrl, github, linkedin }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [theme, setThemeLabel] = useState<"dark" | "light">("dark");
  const [toast, setToast] = useState("");

  const commands = useMemo<Command[]>(
    () => [
      { id: "home", group: "Pages", label: "Home", keywords: "about start", run: go("/") },
      { id: "work", group: "Pages", label: "All projects", keywords: "work hackathons", run: go("/work/") },
      { id: "skills", group: "Pages", label: "Skills", keywords: "tools stack", run: go("/skills/") },
      { id: "playground", group: "Pages", label: "SQL playground", keywords: "duckdb query data", run: go("/playground/") },
      { id: "contact", group: "Pages", label: "Contact", keywords: "email hire message", run: go("/#contact") },
      ...projects.map((p) => ({ id: p.slug, group: "Projects", label: p.title, keywords: p.slug, run: go(`/work/${p.slug}/`) })),
      { id: "theme", group: "Actions", label: `Switch to ${theme === "dark" ? "light" : "dark"} theme`, keywords: "dark light mode colour", run: () => toggleTheme() },
      { id: "resume", group: "Actions", label: "Open the résumé (PDF)", keywords: "cv resume download", run: () => external(resumeUrl) },
      {
        id: "copy",
        group: "Actions",
        label: "Copy link to this page",
        keywords: "share url",
        run: () => {
          void navigator.clipboard?.writeText(location.href).then(() => setToast("Link copied"));
        },
      },
      { id: "github", group: "Links", label: "GitHub", run: () => external(github) },
      { id: "linkedin", group: "Links", label: "LinkedIn", run: () => external(linkedin) },
    ],
    [projects, resumeUrl, github, linkedin, theme],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    const words = q.split(/\s+/);
    return commands
      .map((c) => {
        const hay = `${c.label} ${c.group} ${c.keywords ?? ""}`.toLowerCase();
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
    if (!c) return;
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
            placeholder="Go to a page, open a project, switch theme"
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
          {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches.</li>}
          {filtered.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={c.id} role="presentation">
                {header && <p className="px-3 pt-3 pb-1 text-xs text-faint">{header}</p>}
                <div
                  id={`cmd-${c.id}`}
                  role="option"
                  aria-selected={i === index}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => exec(c)}
                  className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm ${i === index ? "bg-bg-3 text-fg" : "text-muted"}`}
                >
                  {c.label}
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
            <kbd className="kbd">↵</kbd> open
          </span>
          <span className="ml-auto text-accent" role="status">
            {toast}
          </span>
        </div>
      </div>
    </dialog>
  );
}
