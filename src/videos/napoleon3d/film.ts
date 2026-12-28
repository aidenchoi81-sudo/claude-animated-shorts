// A 10 second test in a 3D toy style: Napoleon's genius military idea. Every frame depends only on the time T.
import * as THREE from "three";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { LensBlur } from "../../../templates/bridge/lensblur";
import { GradeEffect } from "../../../templates/bridge/grade";
import { cap, join, sculpt, V } from "./sdf";
import { makeGuard, makeNapoleon, mat, Pose, solid } from "./toy";
import VOICE from "./voice/voice.json";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a: number, b: number, u: number) => a + (b - a) * u, mix = (a: V, b: V, u: number) => a.map((v, i) => lerp(v, b[i], u)) as V;
const ease = (x: number) => { const u = clamp(x); return u * u * u * (u * (6 * u - 15) + 10); }, out = (x: number) => 1 - (1 - clamp(x)) ** 3;
/** goes past the end and settles */
const back = (x: number, k = 1.9) => { const u = clamp(x) - 1; return 1 + (k + 1) * u * u * u + k * u * u; };
/** move from 0 to 1 starting at time a, taking d seconds */
const go = (T: number, a: number, d: number, f = ease) => f((T - a) / d);
/** blinks: shut in one frame, closed for two, half open, open */
const blink = (T: number, at: number[]) => { for (const b of at) { const f = Math.floor((T - b) * 30 + 1e-4); if (f >= 0 && f < 5) return [0.35, 0, 0, 0.45, 0.85][f]; } return 1; };
const wob = (T: number, k: number) => Math.sin(T * 1.7 + k) * 0.6 + Math.sin(T * 2.9 + k * 2.3) * 0.4;
const seeded = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** first time of each word: W(line, word) */
const W = (line: number, w: string) => VOICE.words.find((x) => x.line === line && x.w.toLowerCase() === w)!.s;
const FLAG = W(2, "tuesday") + 0.12; // the flag lands on the word
type Cam = { pos: V; look: V; fov: number; roll?: number; blur?: number; focus?: V };
export const SHOTS: { id: string; a: number; cam: (t: number, T: number) => Cam }[] = [
  { id: "puff", a: 0, cam: (t) => ({ pos: [-0.45 + t * 0.05, 1.95, 5.3 - 0.45 * t], look: [-0.5, 1.93, 0], fov: 27, blur: 9 }) },
  { id: "room", a: W(1, "genius") + 0.42, cam: (t) => ({ pos: [0.35 - t * 0.1, 2.4, 9 - 0.5 * t], look: [0.13, 1.85, 0], fov: 29, blur: 3 }) },
  { id: "plan", a: 2.28, cam: (t) => ({ pos: [-0.2, 1.95, 5.5 - 0.35 * t], look: [-0.36, 1.86, 0], fov: 27, blur: 9 }) },
  { id: "flag", a: W(2, "tuesday") - 0.2, cam: (t, T) => { const h = T - FLAG, k = h > 0 ? Math.exp(-h * 14) * (Math.floor(h * 30) % 2 ? -1 : 1) : 0; return { pos: [-0.62, 2.5 + k * 0.03, 3.2 - t * 0.12], look: [-0.36 + k * 0.015, 0.9 - k * 0.03, 1.3], fov: 31, roll: 0.05, blur: 7, focus: [-0.42, 0.8, 1.3] }; } },
  { id: "guard", a: W(2, "tuesday") + 0.92, cam: (t) => ({ pos: [0.55, 2.4, 5.5 - 0.24 * t], look: [0.8, 2.17, 0], fov: 27, blur: 9 }) },
  { id: "oh", a: W(3, "tuesday") + 0.96, cam: (t) => { const z = out(t / 0.17); return { pos: [-0.8, 1.96, lerp(5.2, 3.95, z) - t * 0.1], look: [-0.55, 1.96, 0], fov: 27, blur: 10 }; } },
  { id: "late", a: W(4, "then") - 0.12, cam: (t) => ({ pos: [-1.15, 1.98, 5.4 - 0.32 * t], look: [-0.5, 1.84, 0], fov: 27, blur: 9 }) },
  { id: "end", a: 9.0, cam: (t) => ({ pos: [0.15, 2.3, 8.6 - 0.3 * t], look: [0.13, 1.8, 0], fov: 29, blur: 3 }) },
];
/** captions: [line, first word, last word, text, yellow] */
const CAPS: [number, string, string, string, boolean][] = [[1, "then", "has", "THEN HE HAS", false], [1, "a", "genius", "A GENIUS", false], [1, "military", "military", "MILITARY", false], [1, "idea", "idea", "IDEA.", true], [2, "we", "invade", "WE INVADE", false], [2, "tuesday", "tuesday", "TUESDAY.", true], [3, "it", "is", "IT IS", false], [3, "tuesday", "tuesday", "TUESDAY.", true], [4, "then", "are", "THEN WE ARE", false], [4, "too", "late", "TOO LATE.", true]];
const CUES = CAPS.map(([l, a, b, text, hot], i) => { const e = VOICE.words.find((x) => x.line === l && x.w.toLowerCase() === b)!.e, n = CAPS[i + 1], next = n ? W(n[0], n[1]) : 99; return { s: W(l, a), e: next - e < 0.45 ? next : e + 0.25, text, hot }; });

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const bevel = (w: number, h: number, d: number, r = 0.03) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4 }); g.translate(0, 0, -d / 2 + r); return g; };

export class Film {
  out = document.createElement("canvas"); private g: CanvasRenderingContext2D; private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 60); private comp: EffectComposer; private lens = new LensBlur({ maxCoC: 14, nearScale: 1, taps: 1 });
  private nap = makeNapoleon(); private guard = makeGuard(); private pen = new THREE.Group(); private glow!: THREE.MeshStandardMaterial; private flag = new THREE.Group(); private cloth!: THREE.Mesh; private smoke: THREE.Sprite[] = []; private flames: THREE.Mesh[] = []; private candle!: THREE.PointLight;
  constructor(scale = 1, samples = 4) {
    const w = Math.round(1080 * scale), h = Math.round(1920 * scale); this.out.width = w; this.out.height = h; this.g = this.out.getContext("2d")!;
    this.gl = new THREE.WebGLRenderer({ antialias: false, stencil: false, depth: false }); this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.gl.toneMapping = THREE.NoToneMapping; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.set(); this.nap.root.position.set(-0.55, 0, 0); this.guard.root.position.set(0.82, 0, -0.15); this.scene.add(this.nap.root, this.guard.root);
    this.comp = new EffectComposer(this.gl, { multisampling: samples, frameBufferType: THREE.HalfFloatType }); this.comp.setSize(w, h, false);
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.65 }), grade = new GradeEffect({ ky: [0.012, 0.11, 0.26, 0.53, 0.78, 0.92, 1], sat: [1.1, 1.14, 1.06], tintS: [0.02, 0.004], tintM: [0, 0], tintH: [0, 0], vig: [0.16, 0.5] });
    for (const p of [new RenderPass(this.scene, this.cam), new EffectPass(this.cam, this.lens.pre), new EffectPass(this.cam, this.lens.main), new EffectPass(this.cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade)]) this.comp.addPass(p);
  }

  private set() {
    const S = this.scene, add = (...o: THREE.Object3D[]) => { S.add(...o); }; S.background = new THREE.Color("#120f26"); S.fog = new THREE.Fog("#2a2148", 7, 22);
    // light: warm key from the candles, violet fill, cool moon from the window behind
    add(new THREE.HemisphereLight("#a39df0", "#5a3566", 1.7)); const key = new THREE.DirectionalLight("#ffe4c8", 2.35); key.position.set(-3.2, 5, 5.5); key.target.position.set(0, 1.2, 0); key.castShadow = true; key.shadow.mapSize.set(3072, 3072); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.022; Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3, near: 0.5, far: 16 });
    const moon = new THREE.DirectionalLight("#6c9bff", 2.6); moon.position.set(4, 4.2, -4.5); this.candle = new THREE.PointLight("#ffab62", 2.4, 6, 1.6); this.candle.position.set(-1.62, 1.75, 1.2); add(key, key.target, moon, this.candle);
    const wall = mat("#54294f", 0.95), trim = mat("#7a3a55", 0.85), wood = mat("#6b3330", 0.7), dark = mat("#3d2147", 0.9), gold = mat("#d8982f", 0.4, { metalness: 0.35 });
    const back = solid(new THREE.PlaneGeometry(14, 8), wall, [0, 3.4, -2.6]), floor = solid(new THREE.PlaneGeometry(14, 12), mat("#3a2145", 0.9), [0, 0, 1], [-Math.PI / 2, 0, 0]); add(back, floor);
    for (let i = -4; i <= 4; i++) add(solid(bevel(0.07, 5.2, 0.06, 0.02), trim, [i * 0.95 + 0.3, 3.6, -2.57])); add(solid(bevel(14, 0.14, 0.14), wood, [0, 1.42, -2.53]), solid(bevel(14, 1.4, 0.05, 0.02), dark, [0, 0.7, -2.56])); for (let i = -4; i <= 4; i++) add(solid(bevel(0.78, 0.95, 0.06, 0.03), trim, [i * 0.95 - 0.17, 0.74, -2.52]));
    // window: moon over the sea around Saint Helena
    const sky = canvas(512, 768, (g) => { const a = g.createLinearGradient(0, 0, 0, 768); a.addColorStop(0, "#1b2f78"); a.addColorStop(0.62, "#4a6fce"); a.addColorStop(0.63, "#234a96"); a.addColorStop(1, "#16306e"); g.fillStyle = a; g.fillRect(0, 0, 512, 768); g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(330, 190, 62, 0, 7); g.fill(); g.fillStyle = "#dfe9ff"; for (let i = 0; i < 40; i++) g.fillRect(seeded(i) * 512, seeded(i + 50) * 420, 4, 4); g.fillStyle = "rgba(255,240,200,.75)"; for (let i = 0; i < 9; i++) { const q = 60 - i * 3 + seeded(i + 9) * 40; g.fillRect(330 - q / 2 + seeded(i + 3) * 20, 500 + i * 26, q, 8); } g.fillStyle = "#16255c"; g.beginPath(); g.moveTo(0, 486); g.lineTo(0, 400); g.lineTo(80, 360); g.lineTo(170, 440); g.lineTo(240, 486); g.fill(); });
    const win = new THREE.Group(), pane = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.1), new THREE.MeshBasicMaterial({ map: sky, fog: false })); win.add(pane); for (const [x, y, a, b] of [[0, 1.1, 1.62, 0.16], [0, -1.1, 1.75, 0.18], [-0.74, 0, 0.14, 2.3], [0.74, 0, 0.14, 2.3], [0, 0, 0.06, 2.1], [0, 0.35, 1.4, 0.06], [0, -0.35, 1.4, 0.06]]) win.add(solid(bevel(a, b, 0.16, 0.025), wood, [x, y, 0.06])); win.position.set(0.32, 2.95, -2.52); add(win);
    const cur = (s: number) => { const g = new THREE.PlaneGeometry(0.75, 3.1, 60, 12), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 1.55) / 3.1, pinch = 1 - 0.35 * Math.exp(-(((v - 0.35) / 0.18) ** 2)); p.setXYZ(i, p.getX(i) * pinch + s * 0.12 * (1 - pinch), p.getY(i), Math.sin(p.getX(i) * 34) * 0.06); } g.computeVertexNormals(); const m = solid(g, mat("#1f6f78", 0.85, { side: THREE.DoubleSide }), [0.32 + s * 1.02, 2.95, -2.3]); return m; }; add(cur(-1), cur(1), solid(new THREE.CapsuleGeometry(0.045, 2.9, 8, 16), gold, [0.32, 4.5, -2.25], [0, 0, Math.PI / 2]));
    // bookshelf, and a portrait of an old enemy
    const shelf = new THREE.Group(); shelf.add(solid(bevel(1.7, 4.4, 0.1), dark, [0, 0, -0.18])); for (const x of [-0.85, 0.85]) shelf.add(solid(bevel(0.1, 4.4, 0.45), wood, [x, 0, 0])); const cols = ["#b3303a", "#d8982f", "#2f7f86", "#5b4fa8", "#c9694a", "#3f8f5f"].map((c) => mat(c, 0.7)); for (let r = 0; r < 5; r++) { const y = -2.1 + r * 0.86; shelf.add(solid(bevel(1.7, 0.08, 0.45), wood, [0, y, 0])); let x = -0.76; for (let i = 0; x < 0.68; i++) { const q = seeded(r * 31 + i), bw = 0.09 + 0.07 * seeded(r * 17 + i * 3), bh = 0.46 + 0.22 * q; if (q > 0.12) shelf.add(solid(bevel(bw * 0.94, bh, 0.3, 0.018), cols[Math.floor(seeded(r * 7 + i * 5) * 6)], [x + bw / 2, y + 0.04 + bh / 2, 0.03], [0, 0, q > 0.9 ? 0.12 : 0])); x += bw; } } shelf.position.set(-1.85, 2.2, -2.3); add(shelf);
    const rabbit = canvas(384, 480, (g) => { g.fillStyle = "#2f5f68"; g.fillRect(0, 0, 384, 480); g.fillStyle = "#e9dccb"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(192 + s * 42, 140, 26, 95, s * 0.12, 0, 7); g.fill(); } g.beginPath(); g.ellipse(192, 262, 98, 88, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(192, 450, 130, 120, 0, 0, 7); g.fill(); g.fillStyle = "#d98f93"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(192 + s * 42, 145, 12, 70, s * 0.12, 0, 7); g.fill(); } g.beginPath(); g.ellipse(192, 282, 13, 9, 0, 0, 7); g.fill(); g.fillStyle = "#1a1020"; for (const s of [-1, 1]) { g.beginPath(); g.arc(192 + s * 40, 250, 15, 0, 7); g.fill(); g.save(); g.translate(192 + s * 42, 222); g.rotate(s * 0.4); g.fillRect(-26, -6, 52, 12); g.restore(); } });
    const pic = new THREE.Group(); pic.add(solid(bevel(0.92, 1.12, 0.1, 0.035), gold)); const face = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.94), new THREE.MeshStandardMaterial({ map: rabbit, roughness: 0.8 })); face.position.z = 0.055; pic.add(face); pic.position.set(1.98, 2.75, -2.5); pic.rotation.z = -0.05; add(pic);
    // table, map and calendar
    const paper = mat("#d9c7a6", 0.9), top = (map: THREE.Texture) => [paper, paper, new THREE.MeshStandardMaterial({ map, roughness: 0.85 }), paper, paper, paper] as unknown as THREE.Material; // printed on the top face only
    add(solid(bevel(4.6, 0.14, 1.75, 0.05), wood, [0, 0.7, 1.32]), solid(bevel(4.3, 0.6, 1.5, 0.03), dark, [0, 0.33, 1.32]));
    const map = canvas(1536, 768, (g) => { g.fillStyle = "#4f8f92"; g.fillRect(0, 0, 1536, 768); g.strokeStyle = "rgba(20,50,80,.25)"; g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 100, 0); g.lineTo(i * 100, 768); g.moveTo(0, i * 100); g.lineTo(1536, i * 100); g.stroke(); } for (const [x, y, r, c] of [[1130, 330, 210, "#e2c48d"], [1360, 560, 150, "#d9a874"], [210, 230, 170, "#e2c48d"], [330, 640, 130, "#cfae7a"]] as [number, number, number, string][]) { g.fillStyle = c; g.strokeStyle = "#5b3a3a"; g.lineWidth = 6; g.beginPath(); for (let k = 0; k <= 26; k++) { const a = (k / 26) * Math.PI * 2, q = r * (0.75 + 0.4 * seeded((k % 26) + x)); g.lineTo(x + Math.cos(a) * q * 1.2, y + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); } g.strokeStyle = "#a3222f"; g.setLineDash([26, 18]); g.lineWidth = 9; g.beginPath(); g.moveTo(250, 250); g.bezierCurveTo(500, 60, 900, 100, 1100, 320); g.stroke(); g.setLineDash([]); g.strokeStyle = "#e9d9b4"; g.lineWidth = 34; g.strokeRect(17, 17, 1502, 734); });
    add(solid(new THREE.BoxGeometry(3.0, 0.015, 1.5), top(map), [0, 0.779, 1.32]));
    const cal = canvas(1200, 800, (g) => { g.fillStyle = "#f3e6cb"; g.fillRect(0, 0, 1200, 800); g.fillStyle = "#a3222f"; g.fillRect(0, 0, 1200, 190); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fbeed6"; g.font = "800 118px Montserrat"; g.fillText("OCTOBER", 600, 102); ["MON", "TUE", "WED"].forEach((d, i) => { const x = 200 + i * 400; g.fillStyle = "#4a2a3a"; g.font = "800 112px Montserrat"; g.fillText(d, x, 300); g.font = "800 210px Montserrat"; g.fillText(String(16 + i), x, 560); }); g.strokeStyle = "#c9ae86"; g.lineWidth = 10; for (const x of [400, 800]) { g.beginPath(); g.moveTo(x, 190); g.lineTo(x, 800); g.stroke(); } });
    const page = solid(new THREE.BoxGeometry(1.2, 0.03, 0.8), top(cal), [-0.42, 0.805, 1.36], [0, 0.06, 0]); add(page);
    // candles
    for (const [x, z, h] of [[-1.72, 1.15, 0.5], [-1.5, 1.42, 0.34], [1.72, 1.3, 0.42]]) { add(solid(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 40), gold, [x, 0.8, z]), solid(sculpt(join(0.03, cap([0, 0, 0], [0, h - 0.08, 0], 0.075), cap([0.07, h - 0.12, 0.02], [0.075, h - 0.26, 0.02], 0.025), cap([-0.04, h - 0.1, 0.06], [-0.045, h - 0.2, 0.065], 0.025)), [-0.15, -0.12, -0.15], [0.15, h + 0.05, 0.15], 0.012, 0.05), mat("#f0dfc0", 0.5, { emissive: new THREE.Color("#ff8a3a"), emissiveIntensity: 0.12 }), [x, 0.86, z])); const f = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.55) })); f.position.set(x, 0.86 + h + 0.07, z); add(f); this.flames.push(f); }
    // wooden toy soldiers on the map
    const men = [mat("#b3303a", 0.6), mat("#2f5fa8", 0.6)]; for (let i = 0; i < 9; i++) { const x = 0.62 + (i % 5) * 0.2 + seeded(i) * 0.05, z = 1.05 + Math.floor(i / 5) * 0.32 + seeded(i + 4) * 0.08, m = men[i > 4 ? 1 : 0]; add(solid(new THREE.CapsuleGeometry(0.042, 0.1, 8, 16), m, [x, 0.875, z]), solid(new THREE.SphereGeometry(0.043, 20, 14), mat("#e8c096"), [x, 1.0, z]), solid(new THREE.CylinderGeometry(0.044, 0.04, 0.07, 20), mat("#1c1b30"), [x, 1.055, z])); }
    // the pen and the flag
    this.glow = new THREE.MeshStandardMaterial({ color: "#3a1c10", emissive: "#ff9b2e", emissiveIntensity: 0 }); const ax: V = [0, 0, Math.PI / 2]; this.pen.add(solid(new THREE.CapsuleGeometry(0.043, 0.42, 10, 28), mat("#7a1f4a", 0.35), [0.02, 0, 0], ax), solid(new THREE.CylinderGeometry(0.047, 0.047, 0.05, 32), gold, [0.13, 0, 0], ax), solid(new THREE.CylinderGeometry(0.047, 0.047, 0.05, 32), gold, [-0.17, 0, 0], ax), solid(new THREE.CapsuleGeometry(0.026, 0.1, 8, 20), mat("#1c1b30", 0.4), [0.29, 0, 0], ax)); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 24, 18), this.glow); tip.position.x = -0.225; this.pen.add(tip); this.pen.position.set(0, 0.195, 0.065); this.nap.R.hand.add(this.pen);
    this.flag.add(solid(new THREE.CapsuleGeometry(0.022, 0.62, 8, 16), mat("#e8cfa0", 0.6), [0, 0.32, 0]), solid(new THREE.SphereGeometry(0.042, 20, 14), gold, [0, 0.67, 0])); this.cloth = solid(new THREE.PlaneGeometry(0.42, 0.27, 24, 8), new THREE.MeshStandardMaterial({ map: canvas(96, 64, (g) => ["#2c50b4", "#f4ecdf", "#cc2836"].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 32, 0, 32, 64); })), roughness: 0.75, side: THREE.DoubleSide }), [0, 0, 0]); this.flag.add(this.cloth); S.add(this.flag);
    // smoke: soft lumpy sprites
    const puff = canvas(256, 256, (g) => { for (let i = 0; i < 26; i++) { const a = seeded(i) * 6.28, d = seeded(i + 30) * 58, r = 34 + seeded(i + 60) * 34, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.17)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } });
    for (let i = 0; i < 44; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, color: "#d9d6f2", fog: false })); s.renderOrder = 5; this.smoke.push(s); S.add(s); }
  }

  /** a breath of smoke that starts at time a, in slots i0..i1 */
  private breath(T: number, a: number, from: V, dir: V, i0: number, i1: number, size = 1) { for (let i = i0; i < i1; i++) { const u = (i - i0) / (i1 - i0), t = T - a - u * 0.42, s = this.smoke[i]; if (t <= 0 || t > 2.2) continue; const d = 1 - Math.exp(-t * 2.6), j = (k: number) => seeded(i * 3 + k) - 0.5; s.visible = true; s.position.set(from[0] + dir[0] * d + j(1) * 0.5 * d, from[1] + dir[1] * d + j(2) * 0.42 * d + t * t * 0.07, from[2] + dir[2] * d + j(3) * 0.3 * d); s.scale.setScalar((0.14 + 0.85 * d + t * 0.16) * size); s.material.rotation = j(4) * 6 + t * j(5); s.material.opacity = Math.min(1, t / 0.07) * Math.exp(-t * 1.35) * 0.4; } }

  private act(T: number, shot: string) {
    const f = Math.min(VOICE.length * 30 - 1, Math.round(T * 30)), B = VOICE.mouth.B[f], G = VOICE.mouth.G[f], br = Math.sin(T * 2.4), n = this.nap, g = this.guard; for (const s of this.smoke) s.visible = false;
    // Napoleon ----------------------------------------------------------------
    const high = go(T, 0.5, 0.22), lower = go(T, 0.28, 0.42), idea = go(T, 1.62, 0.2, back), say = go(T, 2.3, 0.3, back), reach = go(T, W(2, "tuesday") - 0.42, 0.3), oh = go(T, SHOTS[5].a, 0.13, out), slump = go(T, SHOTS[6].a, 0.45), last = go(T, 9.0, 0.3), raise = go(T, 9.12, 0.34);
    const blk = blink(T, [0.2, 1.38, 2.9, 5.1, 7.32, 8.12, 9.62]), P: Pose = { iris: 1 };
    P.red = high; P.open = blk * lerp(lerp(1.02, 0.6, high), 0.78, idea) ; P.low = 0.25 * high; P.gaze = [0.02 * wob(T, 1), 0]; P.talk = B; P.wide = 0.35 + 0.3 * B; P.smile = -0.15; P.brow = 0.15 + 0.12 * B; P.angry = 0.25; P.head = [0.02 + 0.03 * B, 0.08 + 0.03 * wob(T, 2), 0.02 * wob(T, 5)]; P.body = [0, 0, 0.012 * wob(T, 3)]; P.y = br * 0.006;
    if (T < SHOTS[1].a) { P.head = [lerp(0.05, -0.07, lower), lerp(0.05, 0.12, lower), 0.03]; P.talk = go(T, 0.5, 0.12) * (1 - go(T, 0.98, 0.2)) * 0.34; P.wide = 0.05; P.brow = lerp(-0.1, 0.55, high); P.angry = lerp(0.3, -0.25, high); }
    if (shot === "room") { P.brow = idea; P.angry = -0.1; P.open = blk * lerp(0.6, 1.12, idea); P.iris = lerp(1, 0.85, idea); P.head = [lerp(0.06, -0.08, idea), lerp(-0.1, 0.05, idea), lerp(0.06, 0, idea)]; P.y = idea * 0.035; P.smile = 0.5 * idea; }
    if (shot === "plan" || shot === "flag") { P.angry = 0.75; P.open = blk * 0.74; P.brow = 0.1 + 0.25 * B; P.head = [0.05 + 0.05 * B, lerp(0.02, 0.16, go(T, 2.75, 0.3)), -0.03 * say]; P.body = [0.05 * say + 0.1 * reach, 0, 0]; P.gaze = [lerp(0, 0.12, go(T, 2.75, 0.12)), -0.35 * reach]; }
    if (shot === "oh") { const side = go(T, SHOTS[5].a + 0.42, 0.1); P.open = blk * lerp(0.6, 1.25, oh); P.low = 0; P.iris = lerp(1, 0.72, oh); P.brow = lerp(0, 1.1, oh); P.angry = -0.35 * oh; P.head = [-0.05 * oh, 0.05, 0]; P.gaze = [lerp(0.05, 0.5, side), lerp(0, -0.02, side)]; P.smile = -0.5; P.wide = 0.0; }
    if (shot === "late") { P.angry = -0.75; P.brow = 0.45 + 0.15 * B; P.open = blk * lerp(0.8, 0.52, slump); P.head = [0.1 * slump, lerp(0, -0.14, slump), 0.1 * slump]; P.y = -0.05 * slump; P.gaze = [0.05, -0.28 * slump]; P.smile = -0.75; P.body = [0.03 * slump, 0, 0.02]; }
    if (shot === "end") { P.angry = -0.6; P.brow = 0.35; P.open = blk * lerp(0.55, 0.34, raise); P.head = [0.06, -0.04, 0.05]; P.y = -0.05; P.smile = -0.6; P.gaze = [0, -0.1]; }
    n.pose(P); n.root.position.x = shot === "flag" ? -0.3 : -0.55; // a step to the side, so his medal is not behind the pole
    const at: V = [-0.055, 1.46, 0.83], atDir: V = [0.18, 1, -0.05], side: V = [1, -0.1, 0.12], rest: V = [-0.62, 0.98, 0.72], restDir: V = [0.35, 0.85, 0.35], restPalm: V = [0.6, 0.1, 0.75]; // right hand holds the pen
    let up = 1 - lower; if (shot === "end") up = raise; n.R.set(mix(rest, at, up), mix(restDir, atDir, up), mix(restPalm, side, up), false, [0.9, -0.7, -0.1]); this.glow.emissiveIntensity = (T < 0.4 ? clamp((T + 0.12) / 0.12) * (1 - go(T, 0.28, 0.14)) : 0) * 5 + go(T, 9.44, 0.1) * 5; void last;
    const down: V = [0.62, 0.92, 0.55], finger: V = [0.56, 1.62, 0.5], held: V = [0.6, 1.06, 0.7]; // left hand: idea finger, then the flag
    if (shot === "room") n.L.set(mix(down, finger, idea), mix([-0.2, 0.3, 1], [-0.05, 1, 0.08], clamp(idea)), mix([-0.2, -1, 0.2], [-0.3, 0.1, 1], clamp(idea)), true);
    else if (shot === "plan") n.L.set([held[0] + 0.03 * wob(T, 7), held[1] + 0.1 * say - 0.08 * Math.max(0, B - 0.3) + reach * 0.22, held[2] + 0.03], [-0.25, 1, 0.1], [-0.55, 0, 0.85]);
    else if (shot === "flag") { const u = go(T, FLAG - 0.13, 0.13, (x) => clamp(x) ** 2), lift = go(T, FLAG + 0.18, 0.28), y = lerp(1.52, 1.14, u) + lift * 1.15; n.L.set([-0.05 + 0.25 * lift, y, 1.17 - 0.5 * lift], [-0.3, 0.1, 1], [-1, 0, -0.3]); }
    else if (shot === "late") { const u = slump; n.L.set(mix([0.55, 1.05, 0.7], [0.36, 1.2, 0.72], u), mix([-0.3, 0.9, 0.3], [-0.62, 0.85, -0.05], u), [-0.5, 0, 0.9]); }
    else n.L.set(down, [-0.3, 0.25, 1], [-0.2, -1, 0.2]);
    // the flag: in his fist, then in the calendar
    const planted = T >= FLAG; let F: V = [-0.42, 0.82, 1.44], tilt = 0; this.flag.visible = shot !== "puff" && (planted || shot === "flag" || shot === "plan");
    if (planted) { const h = T - FLAG; tilt = Math.exp(-h * 5) * Math.sin(h * 34) * 0.16 + 0.05; } else if (shot === "flag") F = [F[0], F[1] + lerp(0.38, 0, go(T, FLAG - 0.13, 0.13, (x) => clamp(x) ** 2)), F[2]]; else { n.root.updateMatrixWorld(true); const p = n.L.hand.localToWorld(new THREE.Vector3(0, 0.195, 0.065)); F = [p.x, p.y - 0.12, p.z]; tilt = -0.22; }
    if (shot === "end") { tilt = 0.05 + 1.36 * go(T, 9.36, 0.34, (x) => clamp(x) ** 2) - 0.12 * Math.exp(-Math.max(0, T - 9.7) * 9) * Math.abs(Math.sin((T - 9.7) * 22)) * (T > 9.7 ? 1 : 0); } this.flag.position.set(...F); this.flag.rotation.set(0, 0, -tilt);
    const c = this.cloth.geometry.getAttribute("position"); for (let i = 0; i < c.count; i++) { const u = (i % 25) / 24, v = Math.floor(i / 25) / 8; c.setXYZ(i, 0.02 + u * 0.42, 0.63 - v * 0.27 - u * u * 0.03, Math.sin(u * 7 - T * 7) * 0.035 * u); } c.needsUpdate = true; this.cloth.geometry.computeVertexNormals();
    // the guard ----------------------------------------------------------------
    const gb = blink(T, [1.45, 4.98, 5.16, 7.0, 9.3, 9.46]), look = shot === "end" ? go(T, 9.52, 0.1) : 0, lean = go(T, 5.24, 0.25), away = shot === "room" ? 1 : 0;
    g.pose({ open: gb * (shot === "guard" ? lerp(0.92, 0.78, lean) : 0.86), low: 0.12, gaze: [lerp(shot === "guard" ? lerp(-0.34, -0.42, lean) : -0.42, 0, look), lerp(-0.12, 0, look)], brow: shot === "guard" ? 0.55 * go(T, 4.86, 0.12, back) - 0.3 * lean + 0.12 * G : 0.15, angry: -0.12, talk: G, wide: 0.3 + 0.35 * G, smile: -0.25, head: [0.03 + 0.035 * G, lerp(lerp(-0.3, -0.12, away * 0.5), 0, look), 0.05 * lean + 0.012 * wob(T, 9)], body: [0, 0, 0.008 * wob(T, 11)], y: Math.sin(T * 2.1 + 1) * 0.005 });
    g.L.set([0.56, 0.72, 0.18], [0, -1, 0.1], [-1, 0, 0]); g.R.set([-0.56, 0.72, 0.18], [0, -1, 0.1], [1, 0, 0]);
    // smoke
    this.breath(T, 0.52, [-0.56, 1.63, 0.62], [0.42, 0.02, 0.62], 0, 30); if (shot === "room" || shot === "plan") this.breath(T, 0.62, [-0.5, 2.7, 0.3], [0.25, 0.5, 0], 0, 30, 1);
    this.flames.forEach((m, i) => { const k = 1 + 0.12 * Math.sin(T * 13 + i * 2) + 0.07 * Math.sin(T * 29 + i); m.scale.set(0.8, 1.75 * k, 0.8); }); this.candle.intensity = 2.4 + 0.35 * Math.sin(T * 13) + 0.2 * Math.sin(T * 29);
  }

  draw(T: number) {
    let i = SHOTS.length - 1; while (i > 0 && T < SHOTS[i].a - 1e-6) i--; const s = SHOTS[i], c = s.cam(T - s.a, T), cam = this.cam; this.act(T, s.id);
    cam.position.set(...c.pos); cam.fov = c.fov; cam.up.set(Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0); cam.lookAt(...c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const eye: V = s.id === "guard" ? [0.82, 2.2, 0.3] : [-0.55, 1.95, 0.4]; this.lens.focus = new THREE.Vector3(...(c.focus ?? eye)).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3())); this.lens.cInf = c.blur ?? 0;
    this.comp.render(); this.g.drawImage(this.gl.domElement, 0, 0); this.caption(T); return this.out;
  }
  /** one to three words, white with a black outline, the end of the sentence in yellow; pops to full size by the third frame */
  private caption(T: number) {
    const c = CUES.find((x) => T >= x.s - 0.02 && T < x.e - 0.02); if (!c) return; const g = this.g, k = this.out.width / 1080, f = Math.floor((T - c.s + 0.02) * 30 + 1e-4), z = 78 * k * (f <= 0 ? 0.82 : f === 1 ? 0.95 : 1);
    g.save(); g.font = `800 ${z}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "#08060f"; g.lineWidth = z * 0.24; g.translate(this.out.width / 2, this.out.height * 0.725); g.strokeText(c.text, 0, z * 0.05); g.strokeText(c.text, 0, 0); g.fillStyle = c.hot ? "#ffdc3c" : "#ffffff"; g.fillText(c.text, 0, 0); g.restore();
  }
}
