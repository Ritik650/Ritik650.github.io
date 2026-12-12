// The hero: scattered "raw data" points that assemble into the name as the hero scrolls by.
// The pointer pushes them aside. Desktop with WebGL draws with OGL; phones and tablets get a
// lighter 2D canvas; reduced motion (or Save-Data) gets one still frame of the finished name.
import { cssVar, prefersReducedMotion } from "./theme";

type Mode = "webgl" | "2d" | "still";
export type Palette = { muted: string; accent: string; amber: string };
export type Painter = {
  resize(w: number, h: number, dpr: number): void;
  draw(pos: Float32Array, kind: Uint8Array, size: Float32Array, mix: number, palette: Palette): void;
  destroy(): void;
};

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function palette(): Palette {
  return { muted: cssVar("--faint"), accent: cssVar("--accent"), amber: cssVar("--amber") };
}

// Points on the glyphs of the name, in CSS pixels of a w x h box.
async function sampleName(name: string, w: number, h: number, count: number, area: { top: number; height: number }): Promise<Float32Array> {
  const family = '"Space Grotesk Variable", "Inter Variable", system-ui, sans-serif';
  try {
    await document.fonts.load(`700 100px "Space Grotesk Variable"`);
  } catch {
    /* fall back to the system face */
  }
  const scale = Math.min(1, 900 / w);
  const sw = Math.max(1, Math.round(w * scale));
  const sh = Math.max(1, Math.round(h * scale));
  const off = document.createElement("canvas");
  off.width = sw;
  off.height = sh;
  const ctx = off.getContext("2d", { willReadFrequently: true })!;
  const lines = w / area.height < 1.8 ? name.split(" ") : [name];
  const areaTop = area.top * scale;
  const areaH = area.height * scale;
  let size = (areaH / lines.length) * 0.82;
  ctx.font = `700 ${size}px ${family}`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  size = Math.min(size, (size * sw * 0.86) / widest);
  ctx.font = `700 ${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  const lineH = size * 1.02;
  const top = areaTop + areaH / 2 - (lineH * (lines.length - 1)) / 2;
  lines.forEach((l, i) => ctx.fillText(l, sw / 2, top + i * lineH));

  const data = ctx.getImageData(0, 0, sw, sh).data;
  const hits: number[] = [];
  for (let y = 0; y < sh; y += 2) {
    for (let x = 0; x < sw; x += 2) {
      if (data[(y * sw + x) * 4 + 3] > 140) hits.push(x, y);
    }
  }
  const out = new Float32Array(count * 2);
  const n = hits.length / 2;
  for (let i = 0; i < count; i++) {
    const j = n ? Math.floor(Math.random() * n) : 0;
    out[i * 2] = ((hits[j * 2] ?? sw / 2) + Math.random() * 2) / scale;
    out[i * 2 + 1] = ((hits[j * 2 + 1] ?? sh / 2) + Math.random() * 2) / scale;
  }
  return out;
}

function painter2d(canvas: HTMLCanvasElement): Painter {
  const ctx = canvas.getContext("2d")!;
  let W = 0;
  let H = 0;
  return {
    resize(w, h, dpr) {
      W = w;
      H = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    draw(pos, kind, size, mix, pal) {
      ctx.clearRect(0, 0, W, H);
      const colours = [pal.muted, pal.accent, pal.amber];
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = k === 0 && mix > 0.5 ? pal.accent : colours[k];
        ctx.globalAlpha = k === 0 ? 0.45 + mix * 0.4 : 0.85;
        for (let i = 0; i < kind.length; i++) {
          if (kind[i] !== k) continue;
          const s = size[i];
          ctx.fillRect(pos[i * 2] - s / 2, pos[i * 2 + 1] - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
    },
    destroy() {
      ctx.clearRect(0, 0, W, H);
    },
  };
}

export function startHero(host: HTMLElement): () => void {
  const canvas = host.querySelector<HTMLCanvasElement>("canvas[data-particles]");
  if (!canvas) return () => {};
  const name = host.dataset.name || "RITIK YADAV";
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const narrow = matchMedia("(pointer: coarse)").matches || innerWidth < 768;
  let mode: Mode = prefersReducedMotion() || saveData ? "still" : narrow || !webglAvailable() ? "2d" : "webgl";
  if (mode === "still") host.classList.add("is-still");

  let disposed = false;
  let painter: Painter | null = null;
  let pal = palette();
  let W = 0;
  let H = 0;
  let N = 0;
  let home = new Float32Array(0); // scattered positions
  let target = new Float32Array(0); // positions on the name
  let offset = new Float32Array(0); // pointer push, springing back
  let vel = new Float32Array(0);
  let out = new Float32Array(0);
  let phase = new Float32Array(0);
  let size = new Float32Array(0);
  let kind = new Uint8Array(0);
  let progress = 0;
  let pointer = { x: -1e4, y: -1e4 };
  let running = false;
  let visible = true;
  let raf = 0;

  const dpr = () => Math.min(window.devicePixelRatio || 1, mode === "webgl" ? 2 : 1.5);

  async function build() {
    const rect = (canvas!.parentElement ?? canvas!).getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    const area = W * H;
    N = mode === "webgl" ? Math.round(clamp(area / 230, 2200, 6000)) : Math.round(clamp(area / 360, 650, 1500));
    if (mode === "still") N = Math.round(clamp(area / 420, 700, 2600));
    home = new Float32Array(N * 2);
    offset = new Float32Array(N * 2);
    vel = new Float32Array(N * 2);
    out = new Float32Array(N * 2);
    phase = new Float32Array(N);
    size = new Float32Array(N);
    kind = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      home[i * 2] = Math.random() * W;
      home[i * 2 + 1] = Math.random() * H;
      phase[i] = Math.random();
      const r = Math.random();
      kind[i] = r < 0.06 ? 2 : r < 0.2 ? 1 : 0;
      size[i] = mode === "webgl" ? 2 + Math.random() * 2.2 : 1.4 + Math.random() * 1.6;
    }
    const nameArea =
      mode === "still"
        ? { top: H - innerHeight * 0.31, height: innerHeight * 0.25 }
        : { top: H * 0.18, height: H * 0.64 };
    target = await sampleName(name, W, H, N, nameArea);
    if (disposed) return;
    painter?.resize(W, H, dpr());
  }

  function step(time: number) {
    const m = mode === "still" ? 1 : smooth(clamp((progress - 0.04) / 0.62));
    const drift = 1 - m;
    const R = mode === "webgl" ? 120 : 80;
    const R2 = R * R;
    for (let i = 0; i < N; i++) {
      const ix = i * 2;
      const iy = ix + 1;
      // Stagger: each point leaves the scatter a little later than the last.
      const mi = smooth(clamp(m * 1.35 - phase[i] * 0.35));
      const t = time * 0.00035 + phase[i] * 6.283;
      const bx = home[ix] + (target[ix] - home[ix]) * mi + Math.sin(t) * 14 * drift;
      const by = home[iy] + (target[iy] - home[iy]) * mi + Math.cos(t * 0.8) * 11 * drift;
      let px = bx + offset[ix];
      let py = by + offset[iy];
      const dx = px - pointer.x;
      const dy = py - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const d = Math.sqrt(d2) + 0.01;
        const f = (1 - d / R) * 2.4;
        vel[ix] += (dx / d) * f;
        vel[iy] += (dy / d) * f;
      }
      vel[ix] = (vel[ix] - offset[ix] * 0.045) * 0.86;
      vel[iy] = (vel[iy] - offset[iy] * 0.045) * 0.86;
      offset[ix] += vel[ix];
      offset[iy] += vel[iy];
      px = bx + offset[ix];
      py = by + offset[iy];
      out[ix] = px;
      out[iy] = py;
    }
    painter?.draw(out, kind, size, m, pal);
  }

  function frame(time: number) {
    raf = 0;
    if (!running || disposed) return;
    step(time);
    raf = requestAnimationFrame(frame);
  }
  const play = () => {
    running = visible && !document.hidden && mode !== "still";
    if (running && !raf) raf = requestAnimationFrame(frame);
  };

  const onScroll = () => {
    const rect = host.getBoundingClientRect();
    const range = host.offsetHeight - innerHeight;
    progress = range > 0 ? clamp(-rect.top / range) : 0;
    host.style.setProperty("--hero-p", progress.toFixed(3));
    host.classList.toggle("is-formed", progress > 0.55);
  };
  const onPointer = (e: PointerEvent) => {
    const rect = (canvas.parentElement ?? canvas).getBoundingClientRect();
    pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const onLeave = () => (pointer = { x: -1e4, y: -1e4 });
  const onTheme = () => {
    pal = palette();
    if (mode === "still") step(0);
  };
  const onVisibility = () => play();

  let resizeTimer = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(async () => {
      await build();
      if (mode === "still") step(0);
    }, 160);
  });
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });

  (async () => {
    if (mode === "webgl") {
      try {
        const { painterGL } = await import("./hero-gl");
        painter = painterGL(canvas);
      } catch {
        mode = "2d";
      }
    }
    if (disposed) return;
    if (!painter) painter = painter2d(canvas);
    await build();
    if (disposed) return;
    onScroll();
    canvas.classList.add("is-ready");
    if (mode === "still") {
      step(0);
    } else {
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);
      io.observe(host);
    }
    ro.observe(canvas.parentElement ?? canvas);
    addEventListener("themechange", onTheme);
    play();
  })();

  return () => {
    disposed = true;
    running = false;
    cancelAnimationFrame(raf);
    clearTimeout(resizeTimer);
    ro.disconnect();
    io.disconnect();
    removeEventListener("scroll", onScroll);
    removeEventListener("pointermove", onPointer);
    document.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    removeEventListener("themechange", onTheme);
    painter?.destroy();
  };
}
