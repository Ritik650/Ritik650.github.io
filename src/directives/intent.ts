// client:intent — hydrate the command menu the first time someone presses Ctrl/Cmd+K.
// Keeps React off the first load.
import type { ClientDirective } from "astro";

const intent: ClientDirective = (load) => {
  const onKey = async (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
    e.preventDefault();
    window.__paletteWanted = true;
    removeEventListener("keydown", onKey, true);
    const hydrate = await load();
    await hydrate();
  };
  addEventListener("keydown", onKey, true);
};

export default intent;

declare global {
  interface Window {
    __paletteWanted?: boolean;
  }
}
