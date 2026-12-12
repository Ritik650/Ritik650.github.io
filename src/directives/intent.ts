// client:intent — hydrate an island only when the visitor reaches for it: Ctrl/Cmd+K, or a hover,
// focus or tap on an element marked [data-palette-open]. Keeps React off the first load.
import type { ClientDirective } from "astro";

const intent: ClientDirective = (load) => {
  let started = false;
  const go = async (open: boolean) => {
    if (open) window.__paletteWanted = true;
    if (started) return;
    started = true;
    removeEventListener("keydown", onKey, true);
    document.removeEventListener("pointerover", onHover, true);
    document.removeEventListener("focusin", onHover, true);
    const hydrate = await load();
    await hydrate();
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      void go(true);
    }
  };
  const onHover = (e: Event) => {
    if ((e.target as Element | null)?.closest?.("[data-palette-open]")) void go(false);
  };
  addEventListener("keydown", onKey, true);
  document.addEventListener("pointerover", onHover, true);
  document.addEventListener("focusin", onHover, true);
  addEventListener("palette:open", () => void go(true), { once: true });
};

export default intent;

declare global {
  interface Window {
    __paletteWanted?: boolean;
  }
}
