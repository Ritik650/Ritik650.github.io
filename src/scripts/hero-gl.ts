// WebGL drawing for the hero points, with OGL. Positions are computed on the CPU (hero.ts) and
// streamed in each frame; the GPU draws soft round points and blends the colours.
import { Geometry, Mesh, Program, Renderer } from "ogl";
import type { Painter, Palette } from "./hero";

const vertex = /* glsl */ `
  attribute vec2 position;
  attribute float size;
  attribute float kind;
  uniform vec2 uResolution;
  uniform float uDpr;
  varying float vKind;
  void main() {
    vKind = kind;
    vec2 clip = (position / uResolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = size * uDpr;
  }
`;

const fragment = /* glsl */ `
  precision mediump float;
  uniform vec3 uMuted;
  uniform vec3 uAccent;
  uniform vec3 uAmber;
  uniform float uMix;
  varying float vKind;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.18, d);
    vec3 col = vKind < 0.5 ? mix(uMuted, uAccent, uMix * 0.9) : (vKind < 1.5 ? uAccent : uAmber);
    float alpha = vKind < 0.5 ? 0.42 + uMix * 0.5 : 0.9;
    gl_FragColor = vec4(col, alpha * edge);
  }
`;

function rgb(css: string): [number, number, number] {
  const m = css.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return [0.5, 0.6, 0.65];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function painterGL(canvas: HTMLCanvasElement): Painter {
  const renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: false, antialias: false, depth: false });
  canvas.style.width = "";
  canvas.style.height = "";
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const program = new Program(gl, {
    vertex,
    fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uResolution: { value: [1, 1] },
      uDpr: { value: 1 },
      uMuted: { value: [0.4, 0.47, 0.55] },
      uAccent: { value: [0.18, 0.83, 0.64] },
      uAmber: { value: [0.96, 0.69, 0.3] },
      uMix: { value: 0 },
    },
  });
  let mesh: Mesh | null = null;
  let geometry: Geometry | null = null;
  let count = 0;

  return {
    resize(w, h, dpr) {
      renderer.dpr = dpr;
      renderer.setSize(w, h);
      // OGL sets the canvas's CSS size in px; let the stylesheet keep it filling the hero.
      canvas.style.width = "";
      canvas.style.height = "";
      program.uniforms.uResolution.value = [w, h];
      program.uniforms.uDpr.value = dpr;
      count = 0; // rebuild buffers on the next draw
    },
    draw(pos, kind, size, mix, pal: Palette) {
      if (count !== kind.length || !geometry) {
        geometry?.remove();
        count = kind.length;
        geometry = new Geometry(gl, {
          position: { size: 2, data: new Float32Array(pos), usage: gl.DYNAMIC_DRAW },
          size: { size: 1, data: new Float32Array(size) },
          kind: { size: 1, data: Float32Array.from(kind) },
        });
        mesh = new Mesh(gl, { mode: gl.POINTS, geometry, program });
      } else {
        const attr = geometry.attributes.position;
        (attr.data as Float32Array).set(pos);
        attr.needsUpdate = true;
      }
      program.uniforms.uMix.value = mix;
      program.uniforms.uMuted.value = rgb(pal.muted);
      program.uniforms.uAccent.value = rgb(pal.accent);
      program.uniforms.uAmber.value = rgb(pal.amber);
      renderer.render({ scene: mesh! });
    },
    destroy() {
      geometry?.remove();
      program.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
