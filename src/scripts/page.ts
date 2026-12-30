// Page behaviour: the theme button, bars that grow when they come into view, and the court story's steps.
// Set up on astro:page-load and torn down before the next page swaps in.
import { toggleTheme } from "./theme";

type Cleanup = () => void;
let cleanups: Cleanup[] = [];

// Attached once: it survives page swaps.
document.addEventListener("click", (event) => {
  if ((event.target as Element | null)?.closest("[data-theme-toggle]")) toggleTheme();
});
document.addEventListener("astro:page-load", () => {
  cleanups = [growBars(), storySteps()];
});
document.addEventListener("astro:before-swap", () => {
  cleanups.forEach((fn) => fn());
  cleanups = [];
});

function growBars(): Cleanup {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.setAttribute("data-in", "");
        io.unobserve(e.target);
      });
    },
    { threshold: 0.35 },
  );
  document.querySelectorAll("[data-grow]").forEach((el) => io.observe(el));
  return () => io.disconnect();
}

// The court story: the chart stays pinned (CSS sticky) and switches scene as each step crosses the middle.
function storySteps(): Cleanup {
  const hosts = [...document.querySelectorAll<HTMLElement>("[data-scrolly]")];
  const observers = hosts.map((host) => {
    const chart = host.querySelector<HTMLElement>("[data-scene-host]");
    const steps = [...host.querySelectorAll<HTMLElement>("[data-step]")];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const step = e.target as HTMLElement;
          steps.forEach((s) => s.toggleAttribute("data-active", s === step));
          if (chart) chart.dataset.active = step.dataset.step!;
        });
      },
      { rootMargin: matchMedia("(min-width: 1024px)").matches ? "-48% 0px -48% 0px" : "-72% 0px -26% 0px" },
    );
    steps.forEach((s) => io.observe(s));
    return io;
  });
  return () => observers.forEach((o) => o.disconnect());
}
