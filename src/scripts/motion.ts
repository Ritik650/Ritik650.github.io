// Page behaviour: scroll position in the nav, the case-study steps, and (when motion is allowed)
// Lenis smooth scrolling with GSAP ScrollTrigger for counters, pipeline cards and reveals.
// Everything is set up on astro:page-load and torn down before the next page swaps in.
import { prefersReducedMotion, toggleTheme } from "./theme";

type Cleanup = () => void;
type LenisLike = { scrollTo: (target: Element | number, opts?: Record<string, unknown>) => void };
declare global {
  interface Window {
    __lenis?: LenisLike;
    __paletteWanted?: boolean;
  }
}

let cleanups: Cleanup[] = [];
let generation = 0;

const idle = (fn: () => void) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 1500 }) : window.setTimeout(fn, 200);

// Global listeners, attached once: they survive page swaps.
document.addEventListener("click", (event) => {
  const target = event.target as Element | null;
  if (!target) return;
  if (target.closest("[data-theme-toggle]")) toggleTheme();
  if (target.closest("[data-palette-open]")) {
    window.__paletteWanted = true;
    window.dispatchEvent(new Event("palette:open"));
  }
});
document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", teardown);

function init() {
  const gen = ++generation;
  setModifierKey();
  cleanups.push(scrollSpy(), caseStudySteps());

  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (hero) {
    idle(() => {
      if (gen !== generation) return;
      import("./hero").then(({ startHero }) => {
        if (gen !== generation) return;
        cleanups.push(startHero(hero));
      });
    });
  }
  if (!prefersReducedMotion()) {
    idle(() => {
      if (gen === generation) startMotion(gen);
    });
  }
}

function teardown() {
  generation++;
  cleanups.forEach((fn) => fn());
  cleanups = [];
}

function setModifierKey() {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll("[data-mod-key]").forEach((el) => (el.textContent = mac ? "⌘ K" : "Ctrl K"));
}

// Which pipeline stage is on screen, and how far down the page we are.
function scrollSpy(): Cleanup {
  const links = [...document.querySelectorAll<HTMLAnchorElement>("[data-stage-link]")];
  const order = links.map((l) => l.dataset.stageLink!);
  const bar = document.querySelector<HTMLElement>("[data-progress]");
  const fixed = document.querySelector<HTMLElement>("[data-page-stage]")?.dataset.pageStage;

  const mark = (id: string | null) => {
    const at = id ? order.indexOf(id) : -1;
    links.forEach((link, i) => {
      if (i === at) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
      link.toggleAttribute("data-done", at > -1 && i < at);
    });
  };

  let observer: IntersectionObserver | undefined;
  const sections = [...document.querySelectorAll<HTMLElement>("[data-stage-section]")];
  if (sections.length) {
    const visible = new Set<string>();
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const id = (e.target as HTMLElement).dataset.stageSection!;
          if (e.isIntersecting) visible.add(id);
          else visible.delete(id);
        });
        const current = [...order].reverse().find((id) => visible.has(id)) ?? null;
        mark(current);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    sections.forEach((s) => observer!.observe(s));
  } else {
    mark(fixed ?? null);
  }

  let frame = 0;
  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    });
  };
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll, { passive: true });
  return () => {
    observer?.disconnect();
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onScroll);
    cancelAnimationFrame(frame);
  };
}

// The court case study: the chart stays pinned (CSS sticky) and switches scene as each step crosses the middle.
function caseStudySteps(): Cleanup {
  const hosts = [...document.querySelectorAll<HTMLElement>("[data-scrolly]")];
  const observers = hosts.map((host) => {
    const chart = host.querySelector<HTMLElement>("[data-scene-host]");
    const steps = [...host.querySelectorAll<HTMLElement>("[data-step]")];
    host.setAttribute("data-ready", "");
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

const compact = (v: number, target: number) => {
  if (target >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
  if (target >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (target >= 1e3) return `${Math.round(v / 1e3)}k`;
  return `${Math.round(v)}`;
};

async function startMotion(gen: number) {
  const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("lenis"),
  ]);
  if (gen !== generation) return;
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new Lenis({ anchors: { offset: -72 }, lerp: 0.12, syncTouch: false });
  window.__lenis = lenis as unknown as LenisLike;
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // Hash on arrival (e.g. /#serve from another page): let Lenis own the scroll from there.
  if (location.hash) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) requestAnimationFrame(() => lenis.scrollTo(el, { offset: -72, immediate: true }));
  }

  const below = (el: Element) => el.getBoundingClientRect().top > innerHeight;

  // Counters run up from zero the first time they scroll into view.
  document.querySelectorAll<HTMLElement>("[data-counter]").forEach((el) => {
    if (!below(el)) return;
    const target = Number(el.dataset.counter);
    const final = el.textContent ?? "";
    const state = { v: 0 };
    el.textContent = compact(0, target);
    ScrollTrigger.create({
      trigger: el,
      start: "top 88%",
      once: true,
      onEnter: () =>
        gsap.to(state, {
          v: target,
          duration: 1.8,
          ease: "power3.out",
          onUpdate: () => (el.textContent = compact(state.v, target)),
          onComplete: () => (el.textContent = final),
        }),
    });
  });

  // Pipeline-run cards light up stage by stage as they cross the screen.
  document.querySelectorAll<HTMLElement>("[data-run-card]").forEach((card) => {
    const nodes = [...card.querySelectorAll<HTMLElement>("[data-node]")];
    if (!below(card)) return;
    card.classList.add("is-armed");
    ScrollTrigger.create({
      trigger: card,
      start: "top 78%",
      end: "center 42%",
      onUpdate: (self) => {
        const p = self.progress;
        card.style.setProperty("--p", p.toFixed(3));
        nodes.forEach((n, i) => n.classList.toggle("is-lit", p >= i / nodes.length + 0.04));
        card.classList.toggle("is-done", p > 0.97);
      },
    });
  });

  // Gentle reveal for blocks below the fold.
  document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
    if (!below(el)) return;
    gsap.from(el, {
      y: 28,
      opacity: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
  });

  cleanups.push(() => {
    gsap.ticker.remove(tick);
    ScrollTrigger.getAll().forEach((t) => t.kill());
    lenis.destroy();
    window.__lenis = undefined;
  });
}
