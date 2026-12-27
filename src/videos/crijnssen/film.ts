// Draws one frame of a story at time T onto a 2D canvas: 3D picture, crossfades, then the on-screen words.
// Used by the Remotion compositions (Scene.tsx) and by the faster renderer (render.mjs).
import * as THREE from "three";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "../../../templates/bridge/ink";
import { LensBlur } from "../../../templates/bridge/lensblur";
import { GradeEffect } from "../../../templates/bridge/grade";
import { World } from "./world";

export type Voice = { length: number; lines: { s: number; e: number; text: string; chapter?: string }[]; words: { w: string; s: number; e: number; line: number }[] };
export type Label = { text: string; sub?: string; y?: number; size?: number; col?: string; a?: number; from?: number; to?: number; at?: "left" | "center" };
/** what a shot function gets: t = seconds into the shot, d = its length, u = t / d (0..1) */
export type C = { w: World; t: number; d: number; u: number; T: number; at: (word: string, n?: number, line?: number) => number; label: (l: Label) => void; fade: (a: number, col?: string) => void };
export type Shot = { id: string; line: number; a: number; b: number; x: number; place: string; fn: (c: C) => void };
export type Story = { voice: Voice; shots: Shot[]; w: number; h: number };
type Def = [line: number, word: string | null, place: string, fn: (c: C) => void, x?: number];

/** shots start at a line, or at a word in it; a change of place gets a short crossfade */
export const makeStory = (voice: Voice, w: number, h: number, defs: Def[]): Story => {
  const start = ([line, word]: Def, i: number) => { if (i === 0) return 0; if (!word) return voice.lines[line - 1].s - 0.22; const [q, n] = word.split("#"); const hit = voice.words.filter((x) => x.line === line && x.w.toLowerCase() === q.toLowerCase())[Number(n ?? 0)]; if (!hit) throw new Error(`no word ${word} in line ${line}`); return hit.s - 0.12; };
  return { voice, w, h, shots: defs.map((d, i) => ({ id: `${d[0]}${d[1] ? "-" + d[1] : ""}`, line: d[0], a: start(d, i), b: defs[i + 1] ? start(defs[i + 1], i + 1) : voice.length, x: i && (d[4] ?? (defs[i - 1][2] !== d[2] ? 0.36 : 0)) || 0, place: d[2], fn: d[3] })) };
};
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };

export class Film {
  out = document.createElement("canvas"); private g: CanvasRenderingContext2D; private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); world: World; private comp: EffectComposer; private lens = new LensBlur({ maxCoC: 12, nearScale: 1.1, taps: 0.4 }); private blurs: EffectPass[]; private labels: { l: Label; k: number; t: number; d: number }[] = []; private fades: [number, string][] = [];
  constructor(public story: Story, scale = 1, samples = 4) {
    const w = Math.round(story.w * scale), h = Math.round(story.h * scale); this.out.width = w; this.out.height = h; this.g = this.out.getContext("2d", { willReadFrequently: false })!;
    this.gl = new THREE.WebGLRenderer({ antialias: false, stencil: false, depth: false, powerPreference: "high-performance" }); this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.gl.toneMapping = THREE.NoToneMapping;
    this.world = new World(w / h); this.scene.add(this.world.root); const cam = this.world.camera, wide = w > h, q = wide ? 1.4 : 1;
    this.comp = new EffectComposer(this.gl, { multisampling: samples, frameBufferType: THREE.HalfFloatType, stencilBuffer: false }); this.comp.setSize(w, h, false);
    this.blurs = [new EffectPass(cam, this.lens.pre), new EffectPass(cam, this.lens.main)];
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.62 });
    const grade = new GradeEffect({ ky: [0, 0.1, 0.27, 0.57, 0.82, 0.94, 1], sat: [1.05, 1.12, 1.08], tintS: [0.012, 0], tintM: [0, 0], tintH: [0, 0], vig: [0.14, 0.5] });
    this.comp.addPass(new RenderPass(this.scene, cam)); this.comp.addPass(new InkPass(this.scene, cam, { widthNear: 4.6 * q, widthFar: 2.2 * q, distFar: 70, fadeNear: 110, fadeFar: 330, quick: true })); for (const b of this.blurs) this.comp.addPass(b); this.comp.addPass(new EffectPass(cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade));
  }
  private shot(s: Shot, T: number, alpha: number) {
    const W = this.world, t = T - s.a, d = s.b - s.a, v = this.story.voice; W.begin(T);
    s.fn({ w: W, t, d, u: clamp01(t / d), T, at: (word, n = 0, line = s.line) => { const h = v.words.filter((x) => x.line === line && x.w.toLowerCase() === word.toLowerCase())[n]; if (!h) throw new Error(`shot ${s.id}: no word ${word}`); return h.s - s.a; }, label: (l) => this.labels.push({ l, k: alpha, t, d }), fade: (a, col = "#0a0a1c") => this.fades.push([a * alpha, col]) });
    const c = W.finish(), blur = c.blur > 0; for (const b of this.blurs) b.enabled = blur;
    if (blur) { const cam = W.camera; this.lens.focus = Math.max(0.3, new THREE.Vector3(...(c.focus ?? c.look)).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3()))); this.lens.cInf = c.blur; }
    W.reflect(this.gl, this.scene); this.comp.render(); this.g.globalAlpha = alpha; this.g.drawImage(this.gl.domElement, 0, 0); this.g.globalAlpha = 1;
  }
  draw(T: number) {
    const S = this.story.shots, i = Math.max(0, S.findIndex((s) => T >= s.a && T < s.b)), s = S[i], n = S[i + 1]; this.labels = []; this.fades = [];
    if (s.x && T < s.a + s.x / 2) { this.shot(S[i - 1], T, 1); this.shot(s, T, 0.5 + (T - s.a) / s.x); }
    else if (n?.x && T > n.a - n.x / 2) { this.shot(s, T, 1); this.shot(n, T, 0.5 + (T - n.a) / n.x); } else this.shot(s, T, 1);
    for (const [a, c] of this.fades) if (a > 0) { this.g.globalAlpha = clamp01(a); this.g.fillStyle = c; this.g.fillRect(0, 0, this.out.width, this.out.height); this.g.globalAlpha = 1; }
    for (const l of this.labels) this.text(l.l, l.k, l.t, l.d);
    return this.out;
  }
  /** on-screen words: white capitals with a black outline, a red line under place stamps */
  private text(l: Label, k: number, t: number, d: number) {
    const g = this.g, W = this.out.width, H = this.out.height, wide = W > H, from = l.from ?? 0.15, to = l.to ?? d + 1, a = clamp01((t - from) / 0.22) * clamp01((to - t) / 0.22) * k * (l.a ?? 1); if (a <= 0) return;
    const U = wide ? H / 1080 : W / 1080, size = (l.size ?? (wide ? 92 : 128)) * U, left = (l.at ?? (wide ? "left" : "center")) === "left", x = left ? 84 * U : W / 2, y = (l.y ?? (wide ? 0.83 : 0.15)) * H + (1 - ease((t - from) / 0.3)) * 26 * U;
    const say = (s: string, yy: number, z: number, col: string) => { g.font = `${z}px Anton`; g.lineWidth = z * 0.13; g.strokeText(s, x, yy); g.fillStyle = col; g.fillText(s, x, yy); };
    g.save(); g.globalAlpha = a; g.textAlign = left ? "left" : "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.strokeStyle = "#0b0812"; if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${size * 0.015}px`;
    let z = size; g.font = `${z}px Anton`; const max = W * (wide ? 0.88 : 0.9); while (g.measureText(l.text).width > max) g.font = `${(z -= 2)}px Anton`; say(l.text, y, z, l.col ?? "#ffffff"); if (l.sub) { let s = size * 0.46; g.font = `${s}px Anton`; while (g.measureText(l.sub).width > max) g.font = `${(s -= 2)}px Anton`; say(l.sub, y + size * 0.66, s, "#ffd34f"); } g.restore();
  }
}
/** the caption font, needed before the first frame */
export const loadFont = async (url: string) => { const f = new FontFace("Anton", `url(${url})`); await f.load(); (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); };
