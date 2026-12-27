// Sets for the spy-tree short: No Man's Land with two trenches, the willow (real and steel), the workshop, the gun,
// plus the per-frame posing of every prop and character card. Everything is a pure function of the frame number.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../../templates/bridge/ink";
import { cloudHD } from "../../../templates/bridge/paint";
import { Pen, P2, ellPts, rad } from "../../../templates/bridge/toon";
import { AT, Pose, crow, muzzle, person, puff, sketch, slit, star } from "./people";
import { CRACK, DROPS, HX, Light, OPEN, PAD, PANEL, PING, SHOTS_FIRED, SX, THUD, V3, WRAP, easeOut, flash, lerp, nightfall, ramp, shotAt, smoother } from "./story";

const rng = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };
const PI = Math.PI;

// ---------------- light ----------------
type Preset = { sun: V3; sunC: string; sunI: number; sky: string; gnd: string; hemi: number; top: string; mid: string; hor: string; fog: [number, number]; card: string; cloud: string };
const P: Record<Light | "dark", Preset> = {
  dusk: { sun: [-0.75, 0.5, 0.75], sunC: "#ffb066", sunI: 3.1, sky: "#8a7fd0", gnd: "#7a4a55", hemi: 1.5, top: "#3f4a9c", mid: "#c8688f", hor: "#ffb765", fog: [16, 120], card: "#ffe6d2", cloud: "#ffb0a0" },
  day: { sun: [-0.55, 0.85, 0.5], sunC: "#fff0d0", sunI: 3.0, sky: "#a9cdf5", gnd: "#8a7a5a", hemi: 1.55, top: "#3f86d2", mid: "#86bdea", hor: "#d6e6ea", fog: [30, 190], card: "#fffaf4", cloud: "#ffffff" },
  dawn: { sun: [0.8, 0.42, 0.45], sunC: "#ffc890", sunI: 2.9, sky: "#9fb4e6", gnd: "#7d6470", hemi: 1.6, top: "#5c86cf", mid: "#f0b2b8", hor: "#ffe0a0", fog: [14, 95], card: "#fff0e2", cloud: "#ffd6cc" },
  sunrise: { sun: [0.75, 0.42, -0.7], sunC: "#ffc070", sunI: 3.3, sky: "#a7b0ea", gnd: "#8a5f58", hemi: 1.55, top: "#4d7fd0", mid: "#ffb08a", hor: "#ffe08a", fog: [22, 130], card: "#ffeeda", cloud: "#ffd0b0" },
  night: { sun: [0.5, 0.8, 0.6], sunC: "#8fb0ff", sunI: 1.25, sky: "#4a5fc0", gnd: "#2c2c5a", hemi: 1.05, top: "#0e1440", mid: "#1f2f78", hor: "#43569c", fog: [16, 110], card: "#a9b4ee", cloud: "#5a68b0" },
  dark: { sun: [-0.4, 0.8, -0.6], sunC: "#8fb0ff", sunI: 1.1, sky: "#4a5fc0", gnd: "#2c2c5a", hemi: 1.0, top: "#0e1440", mid: "#1f2f78", hor: "#43569c", fog: [30, 190], card: "#9aa6e4", cloud: "#4a589c" },
  shop: { sun: [-0.5, 0.8, 0.75], sunC: "#ffdca0", sunI: 2.7, sky: "#ffd9a0", gnd: "#8a5a40", hemi: 1.35, top: "#5a3a2c", mid: "#5a3a2c", hor: "#5a3a2c", fog: [60, 300], card: "#fff1dc", cloud: "#ffffff" },
};
const enemySide = (id: string) => id === "climb" || id === "enemy" || id === "stare";

const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed = 7) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, rng(seed));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
const mudTex = () => tex(1024, 1024, (g, r) => {
  g.fillStyle = "#e6e0d6"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { const x = r() * 1024, y = r() * 1024, s = 20 + r() * 70; g.fillStyle = ["rgba(255,255,255,.28)", "rgba(120,100,90,.18)", "rgba(150,120,90,.16)"][i % 3]; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.45, r() * 0.01 + 0.2, 0, 7); g.fill(); } }
  g.lineCap = "round"; for (let i = 0; i < 240; i++) { const x = r() * 1024, y = r() * 1024, l = 14 + r() * 40; g.strokeStyle = r() < 0.5 ? "rgba(70,50,50,.4)" : "rgba(255,250,235,.55)"; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 8, x + l, y); g.stroke(); }
});
const barkTex = (paint: boolean) => tex(1024, 1024, (g, r) => {
  g.fillStyle = paint ? "#c4a78c" : "#c4a78c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 46; i++) { const x = r() * 1024; g.fillStyle = ["rgba(255,236,205,.35)", "rgba(110,78,70,.32)", "rgba(150,140,110,.35)"][i % 3]; const w = 14 + r() * 40; for (const o of [-1024, 0, 1024]) { g.beginPath(); g.moveTo(x + o, 0); g.bezierCurveTo(x + o + 60, 340, x + o - 60, 680, x + o, 1024); g.lineTo(x + o + w, 1024); g.bezierCurveTo(x + o + w - 60, 680, x + o + w + 60, 340, x + o + w, 0); g.fill(); } }
  g.lineCap = "round"; for (let i = 0; i < 150; i++) { const x = r() * 1024, y = r() * 1024, l = 60 + r() * 190; g.strokeStyle = i % 4 ? "rgba(62,40,44,.85)" : "rgba(255,240,214,.6)"; g.lineWidth = i % 4 ? 4 + r() * 6 : 4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 16, y + l * 0.3, x - 16, y + l * 0.6, x + 5, y + l); g.stroke(); }
}, 21);
const plankTex = () => tex(512, 512, (g, r) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = ["#d9b083", "#cda274", "#e2bd92", "#c99a6c"][i]; g.fillRect(i * 128, 0, 128, 512); g.fillStyle = "#3a2420"; g.fillRect(i * 128, 0, 7, 512); for (let k = 0; k < 9; k++) { g.strokeStyle = "rgba(110,66,44,.45)"; g.lineWidth = 3; g.beginPath(); const x = i * 128 + 18 + r() * 96, y = r() * 512; g.moveTo(x, y); g.lineTo(x + 4, y + 50 + r() * 120); g.stroke(); } for (const y of [40, 470]) { g.fillStyle = "#4a3028"; g.beginPath(); g.arc(i * 128 + 66, y, 6, 0, 7); g.fill(); } }
}, 5);
const steelTex = () => tex(1024, 512, (g, r) => {
  g.fillStyle = "#a9bccb"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.25)" : "rgba(70,90,120,.18)"; g.fillRect(r() * 1024, 0, 10 + r() * 40, 512); }
  for (const y of [34, 478]) for (let i = 0; i < 16; i++) { g.fillStyle = "#33414f"; g.beginPath(); g.arc(32 + i * 64, y, 15, 0, 7); g.fill(); g.fillStyle = "#dbe7ef"; g.beginPath(); g.arc(30 + i * 64, y - 3, 8, 0, 7); g.fill(); }
  g.fillStyle = "#33414f"; g.fillRect(0, 64, 1024, 5); g.fillRect(0, 443, 1024, 5);
}, 9);
const radial = (stops: [number, string][]) => tex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([a, c]) => gr.addColorStop(a, c)); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

/** two-tone toon ramp shared by all world materials */
const RAMP = (() => { const d = new Uint8Array(64); for (let i = 0; i < 64; i++) { const x = i / 63, k = Math.max(0, Math.min(1, (x - 0.52) / 0.06)); d[i] = Math.round(255 * (0.12 + 0.88 * k)); } const t = new THREE.DataTexture(d, 64, 1, THREE.RedFormat); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; })();
const toon = (o: THREE.MeshToonMaterialParameters) => new THREE.MeshToonMaterial({ gradientMap: RAMP, ...o });

class Kit {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, col: string, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], sc: V3 = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv");
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...sc)));
    const c = new THREE.Color(col), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute("color", new THREE.BufferAttribute(a, 3)); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, col: string, at: V3, rot?: V3) { return this.add(new THREE.BoxGeometry(w, h, d), col, at, rot); }
  cyl(r0: number, r1: number, h: number, col: string, at: V3, rot?: V3, n = 14) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), col, at, rot); }
  ball(r: number, col: string, at: V3, sc: V3 = [1, 1, 1]) { return this.add(new THREE.SphereGeometry(r, 16, 12), col, at, [0, 0, 0], sc); }
  mesh() { const m = new THREE.Mesh(mergeGeometries(this.parts), toon({ vertexColors: true })); m.castShadow = m.receiveShadow = true; return m; }
}

// ---------------- ground ----------------
const CRATERS: [number, number, number, number][] = [[4.6, 5.5, 2.0, 0.8], [-5.2, 3.2, 2.4, 0.9], [-3.6, 11.8, 1.8, 0.7], [5.8, -5.8, 2.6, 0.95], [-6.4, -7.2, 2.1, 0.8], [2.4, -12.5, 2.2, 0.8], [8.6, 12.5, 2.4, 0.9], [-9.5, 14, 2.3, 0.9], [-2.6, -15.5, 1.5, 0.6], [11, 1, 2.6, 1], [-12, -1.5, 2.8, 1], [9.5, -14, 2.4, 0.9], [-10, -14.5, 2.2, 0.8]];
export const ground = (x: number, z: number) => {
  let y = 0.1 * Math.sin(x * 0.7 + 1.3) * Math.cos(z * 0.6) + 0.06 * Math.sin(x * 1.9 + z * 1.3), az = Math.abs(z);
  y *= Math.min(1, Math.hypot(x, z) / 5) * (az > 17 ? Math.max(0, 1 - (az - 17) / 2) : 1);
  for (const [cx, cz, r, d] of CRATERS) { const q = Math.hypot(x - cx, z - cz) / r; if (q < 1.7) y += q < 1 ? -d * (1 - q * q) + 0.2 * d * q ** 6 : 0.2 * d * Math.exp(-(((q - 1) / 0.3) ** 2)); }
  if (az > 19.2 && az < 21) y += 0.42 * Math.sin(PI * Math.min(1, (az - 19.2) / 1.2) * 0.5); // parapet
  if (az >= 21 && az <= 23) y = -2.1;
  if (az > 23 && az < 26) y += 0.22 * (1 - (az - 23) / 3);
  return y;
};
const terrain = () => {
  const zs: number[] = []; for (let z = -75; z <= 75; z += Math.abs(z) < 27 ? 0.45 : 3) zs.push(z);
  for (const s of [-1, 1]) zs.push(s * 20.985, s * 21, s * 23, s * 23.015); zs.sort((a, b) => a - b);
  const xs: number[] = []; for (let x = -60; x <= 60; x += Math.abs(x) < 15 ? 0.45 : 3) xs.push(x);
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(), a = new THREE.Color("#a07850"), b = new THREE.Color("#8a9a50"), d = new THREE.Color("#6e4c42"), n = xs.length;
  for (const z of zs) for (const x of xs) {
    const y = ground(x, z); pos.push(x, y, z); uv.push(x / 5, z / 5);
    const g = 0.5 + 0.5 * Math.sin(x * 0.55 + 2 * Math.sin(z * 0.35)) * Math.cos(z * 0.5 + x * 0.2);
    c.copy(a).lerp(b, THREE.MathUtils.smoothstep(g, 0.5, 0.75) * 0.75); if (y < -0.12) c.lerp(d, Math.min(1, -y * 1.6)); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i; idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, toon({ vertexColors: true, map: mudTex() })); m.receiveShadow = true; return m;
};

// ---------------- the willow ----------------
export const TH0 = 4.05; // trunk height below the knobbly crown
const trunkR = (y: number, th: number, k = 1) => {
  const t = y / TH0, base = 0.56 + 0.42 * Math.exp(-t * 7) + 0.2 * THREE.MathUtils.smoothstep(t, 0.72, 1) - 0.03 * Math.sin(t * 9);
  return base * k * (1 + 0.055 * Math.sin(th * 5 + t * 2.2) + 0.035 * Math.sin(th * 9 - t * 3) + 0.10 * Math.exp(-t * 7) * Math.sin(th * 4 + 1));
};
/** ring of bark between heights y0..y1 over angles a0..a1; angle 0 = +z */
const barkPiece = (y0: number, y1: number, a0 = 0, a1 = 2 * PI, k = 1) => {
  const nA = Math.max(8, Math.round((56 * (a1 - a0)) / (2 * PI))), nY = Math.max(2, Math.round((y1 - y0) / 0.13)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nY; j++) for (let i = 0; i <= nA; i++) { const y = lerp(y0, y1, j / nY), th = lerp(a0, a1, i / nA), r = trunkR(y, th, k), lean = 0.06 * Math.sin(y * 0.8); pos.push(Math.sin(th) * r + lean, y, Math.cos(th) * r); uv.push(th / PI, y / 2); }
  for (let j = 0; j < nY; j++) for (let i = 0; i < nA; i++) { const q = j * (nA + 1) + i; idx.push(q, q + 1, q + nA + 1, q + 1, q + nA + 2, q + nA + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const tube = (pts: THREE.Vector3[], r0: number, r1: number, n = 10, m = 8) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, m, false), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = lerp(r0, r1, (i / n) ** 0.8); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; v.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};
const crownGeo = (arm = true) => {
  const r = rng(41), gs: THREE.BufferGeometry[] = [];
  const knob = (x: number, y: number, z: number, s: number) => { const g = new THREE.SphereGeometry(s, 18, 14), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sin(a * 5 + p.getY(i) * 6); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * 0.72 + y, p.getZ(i) * k + z); } g.computeVertexNormals(); gs.push(g); };
  knob(0, TH0 + 0.05, 0, 0.82); knob(-0.55, TH0 + 0.12, 0.12, 0.42); knob(0.58, TH0 + 0.02, -0.1, 0.46); knob(0.12, TH0 + 0.08, 0.5, 0.4); knob(-0.1, TH0 + 0.1, -0.5, 0.4);
  for (let i = 0; i < 13; i++) {
    if (i === 6) { for (let q = 0; q < 4; q++) r(); continue; } // a gap where somebody can sit
    const a = (i / 13) * 2 * PI + r() * 0.3, o = 0.3 + 0.35 * r(), l = 0.9 + 0.9 * r(), out = 0.55 + 0.75 * r(), y = TH0 + 0.3, dx = Math.sin(a), dz = Math.cos(a);
    gs.push(tube([new THREE.Vector3(dx * o, y, dz * o), new THREE.Vector3(dx * (o + out * 0.55), y + l * 0.35, dz * (o + out * 0.55)), new THREE.Vector3(dx * (o + out * 0.8), y + l * 0.75, dz * (o + out * 0.8)), new THREE.Vector3(dx * (o + out * (0.8 + 0.2 * r())), y + l * 1.15, dz * (o + out))], 0.11, 0.028));
  }
  if (!arm) return mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)))!;
  // one broken arm on the right gives the tree a silhouette people remember
  gs.push(tube([new THREE.Vector3(0.45, 3.1, 0.1), new THREE.Vector3(1.0, 3.35, 0.16), new THREE.Vector3(1.32, 3.8, 0.18)], 0.2, 0.13));
  gs.push(tube([new THREE.Vector3(1.15, 3.55, 0.17), new THREE.Vector3(1.5, 3.62, 0.25), new THREE.Vector3(1.75, 3.95, 0.2)], 0.075, 0.025));
  return mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)))!;
};
type Tree = { g: THREE.Group; segs: THREE.Mesh[]; crown: THREE.Mesh; upper: THREE.Group };
const CUT = 0.8;
const YS = [0, CUT, 1.6, 2.4, 3.2, TH0];
const willow = (mat: THREE.Material, wood?: THREE.Material): Tree => {
  const g = new THREE.Group(), upper = new THREE.Group(), segs: THREE.Mesh[] = []; upper.position.y = CUT; g.add(upper);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(barkPiece(YS[i], YS[i + 1]), mat); m.castShadow = m.receiveShadow = true; if (i) { m.position.y = -CUT; upper.add(m); } else g.add(m); segs.push(m); }
  const crown = new THREE.Mesh(crownGeo(), mat); crown.castShadow = crown.receiveShadow = true; crown.position.y = -CUT; upper.add(crown);
  if (wood) for (const [o, y, s] of [[g, CUT - 0.002, 1], [upper, 0.002, -1]] as const) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.66, 32), wood); d.rotation.x = (-PI / 2) * s; d.position.y = y; o.add(d); }
  return { g, segs, crown, upper };
};

// ---------------- cards ----------------
type Card = { x: number; y: number; z: number; w: number; h: number; cw: number; ch: number; draw: (p: Pen) => void; order?: number; flat?: number; roll?: number; raw?: boolean; res?: number; shadow?: boolean; ry?: number };
class Slot {
  cv = document.createElement("canvas"); g = this.cv.getContext("2d", { willReadFrequently: true })!; tex = new THREE.CanvasTexture(this.cv);
  mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, fog: false }));
  constructor() { this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.mesh.layers.set(NOINK); this.mesh.visible = false; }
}
const H = 2.16;

export class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight("#fff", 3); hemi = new THREE.HemisphereLight("#fff", "#fff", 1.5); boom = new THREE.PointLight("#ffb050", 0, 60, 1.2);
  field = new THREE.Group(); shop = new THREE.Group(); gun = new THREE.Group(); barrel = new THREE.Group(); cut = new THREE.Group(); panel: THREE.Mesh;
  real: Tree; fake: Tree; twin: Tree; build: Tree; steel: THREE.Mesh[] = []; saw = new THREE.Group(); rope: THREE.Mesh; hole: THREE.Mesh; swinging = new THREE.Group();
  sky: THREE.Mesh; clouds: THREE.Mesh[] = []; stars: THREE.Points; moon: THREE.Mesh; glow: THREE.Mesh; slots: Slot[] = []; pad: Slot; barkM: THREE.MeshToonMaterial; water: THREE.MeshBasicMaterial;
  skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } };

  constructor(private scene: THREE.Scene) {
    const { root, field, shop, gun, cut } = this; root.add(field, shop, gun, cut);
    scene.fog = new THREE.Fog("#fff", 20, 100);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 2;
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -13; sc.right = sc.top = 13; sc.near = 1; sc.far = 90; root.add(this.sun, this.sun.target, this.hemi, this.boom);
    // ---- sky ----
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU, vertexShader: "varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 v; uniform vec3 a,b,c; void main(){ float e = normalize(v).y; vec3 k = mix(c,b,smoothstep(0.0,0.16,e)); k = mix(k,a,smoothstep(0.12,0.5,e)); gl_FragColor = vec4(k,1.0); }" }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; root.add(this.sky);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4), transparent: true, depthWrite: false, fog: false })), s = i % 2 ? -1 : 1, w = 60 + ((i * 23) % 40);
      m.scale.setScalar(w); m.position.set([-34, 26, 8, -60, 62, -14, 40, -80, 85, 0][i], [44, 58, 30, 24, 34, 78, 20, 60, 66, 96][i], 230 * s); m.rotation.y = s > 0 ? PI : 0; m.layers.set(NOINK); m.renderOrder = -9; root.add(m); this.clouds.push(m);
    }
    { const r = rng(3), p: number[] = []; for (let i = 0; i < 420; i++) { const a = r() * 2 * PI, e = 0.12 + r() * 1.1; p.push(Math.sin(a) * Math.cos(e) * 450, Math.sin(e) * 450, Math.cos(a) * Math.cos(e) * 450); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: "#fff6da", size: 2.6, sizeAttenuation: true, transparent: true, fog: false, depthWrite: false })); this.stars.layers.set(NOINK); this.stars.renderOrder = -9; root.add(this.stars); }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#fff3cf", fog: false, transparent: true })); this.moon.layers.set(NOINK); this.moon.renderOrder = -8; root.add(this.moon);
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(255,220,140,1)"], [0.3, "rgba(255,150,70,.55)"], [1, "rgba(255,120,60,0)"]]), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); this.glow.layers.set(NOINK); this.glow.renderOrder = -7; root.add(this.glow);

    // ---- No Man's Land ----
    field.add(terrain());
    this.water = new THREE.MeshBasicMaterial({ color: "#8fc4ea" });
    for (const [x, z, r, d] of CRATERS) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.66, 36), this.water); m.rotation.x = -PI / 2; m.position.set(x, -d * 0.5, z); m.layers.set(NOINK); field.add(m); }
    const k = new Kit(), r = rng(12), mud = "#9a7a58";
    for (const s of [-1, 1]) {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 38; i++) { const x = -12 + i * 0.65 + (row % 2) * 0.32; k.add(new THREE.SphereGeometry(0.36, 10, 7), ["#d8c08e", "#cbb07c", "#e2cc9c"][(i + row) % 3], [x, 0.44 + row * 0.2 + 0.02 * Math.sin(i * 3), s * (20.72 - row * 0.02)], [0, (r() - 0.5) * 0.3, (r() - 0.5) * 0.12], [1, 0.42, 0.62]); }
      for (let i = 0; i < 12; i++) for (const z of [21.12, 22.88]) k.box(0.13, 2.7, 0.13, "#6e4a34", [-11 + i * 2, -0.95, s * z]);
      for (let i = 0; i < 40; i++) k.box(0.42, 0.06, 1.3, ["#a87c52", "#b98a5c"][i % 2], [-12 + i * 0.6, -1.95, s * 22]);
      for (let i = 0; i < 15; i++) { const x = -14 + i * 2, z = s * (15.2 + 0.5 * Math.sin(i * 2.1)), t = (r() - 0.5) * 0.3; if (Math.abs(x) < 1.4) continue; k.box(0.1, 1.2, 0.1, "#5e4030", [x, ground(x, z) + 0.5, z], [t, 0, t]); }
    }
    for (let i = 0; i < 16; i++) { const x = (r() < 0.5 ? -1 : 1) * (7 + r() * 16), z = -16 + r() * 32, h = 0.8 + r() * 2.4, y = ground(x, z); k.cyl(0.1 + r() * 0.06, 0.24 + r() * 0.1, h, mud, [x, y + h / 2 - 0.1, z], [(r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25], 9); k.add(new THREE.ConeGeometry(0.1, 0.5, 5), "#d8b483", [x, y + h, z], [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4]); }
    // a ruined church and low hills on both horizons
    for (const s of [-1, 1]) { const z = s * 62, x = -s * 13; k.box(4, 9, 4, "#b9a48e", [x, 4.5, z]); k.add(new THREE.ConeGeometry(2.2, 5, 4), "#7a5a68", [x - 0.4, 11, z], [0.1, PI / 4, 0.12]); [4.6, 2.2, 3.6, 1.2, 2.9].forEach((h, i) => k.box(1.5, h, 0.8, "#b9a48e", [x + s * (2.9 + i * 1.7), h / 2, z], [0, 0, 0.04 * (i % 2 ? 1 : -1)])); k.box(1, 2.4, 4.2, "#4a3a48", [x, 6, z]); for (let i = 0; i < 5; i++) k.ball(1, "#8f9a6a", [-60 + i * 30, -3, s * 88], [20, 8 + 3 * (i % 2), 10]); }
    field.add(k.mesh());
    { const pl = plankTex(); for (const s of [-1, 1]) for (const [z, ry] of [[21.02, 0], [22.98, PI]] as const) { const g = new THREE.PlaneGeometry(26, 2.5), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 1.6, uv.getX(i) * 6); const m = new THREE.Mesh(g, toon({ map: pl })); m.position.set(0, -0.95, s * z); m.rotation.y = s > 0 ? ry : ry + PI; m.receiveShadow = true; field.add(m); } }
    { const pts: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const h of [0.45, 0.85]) { const q: THREE.Vector3[] = []; for (let i = 0; i <= 420; i++) { const x = -14 + i / 15, z = s * (15.2 + 0.25 * Math.sin(x)); q.push(new THREE.Vector3(x, ground(x, z) + h + 0.14 * Math.sin(i * 0.9), z + 0.14 * Math.cos(i * 0.9))); } pts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 1200, 0.016, 4)); } const m = new THREE.Mesh(mergeGeometries(pts), new THREE.MeshBasicMaterial({ color: "#2a2230" })); m.layers.set(NOINK); field.add(m); }

    // ---- trees ----
    const bark = (this.barkM = toon({ map: barkTex(false), side: THREE.DoubleSide })), wood = toon({ map: tex(256, 256, (g) => { g.fillStyle = "#f0cf98"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#a8743f"; g.lineWidth = 5; for (let i = 1; i < 7; i++) { g.beginPath(); g.ellipse(128, 128, i * 19, i * 17.5, 0.3, 0, 7); g.stroke(); } }) });
    this.real = willow(bark, wood); this.fake = willow(bark); this.twin = willow(bark); this.build = willow(bark);
    root.add(this.real.g, this.fake.g, this.twin.g); shop.add(this.build.g);
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32), new THREE.MeshBasicMaterial({ color: "#2a1a24" })); this.hole.rotation.x = -PI / 2; this.hole.position.y = 0.03; root.add(this.hole);
    // two-man saw
    { const s = new THREE.Shape(); s.moveTo(-1.25, 0.06); s.quadraticCurveTo(0, 0.14, 1.25, 0.06); for (let i = 0; i <= 25; i++) { s.lineTo(1.25 - i * 0.1, i % 2 ? -0.13 : -0.05); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), toon({ color: "#cfdbe8" })); m.rotation.x = -PI / 2 + 0.25; const h = new Kit(); for (const x of [-1.3, 1.3]) h.cyl(0.045, 0.045, 0.26, "#a8683c", [x, 0.04, 0]); this.saw.add(m, h.mesh()); root.add(this.saw); }
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 6), new THREE.MeshBasicMaterial({ color: "#e0c080" })); root.add(this.rope);

    // ---- cutaway of the hollow tree ----
    const steelM = toon({ map: steelTex(), side: THREE.DoubleSide });
    { const back = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3.9, 40, 5, true, 1.25, 2 * PI - 2.5), steelM), uv = back.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 5); back.position.y = 2.0; cut.add(back);
      const shell = new THREE.Mesh(barkPiece(0, TH0, 1.2, 2 * PI - 1.2, 1.32), bark); shell.castShadow = true; cut.add(shell);
      const c = new THREE.Mesh(crownGeo(false), bark); c.castShadow = true; cut.add(c);
      const f = new Kit(); f.box(0.62, 0.09, 0.42, "#b9793f", [0, 1.5, -0.12]); f.box(0.07, 0.5, 0.07, "#7a4a2c", [0, 1.28, -0.3]); for (const s of [-1, 1]) f.cyl(0.02, 0.02, 1.5, "#e0c080", [s * 0.17, 0.75, -0.42]); for (let i = 0; i < 5; i++) f.cyl(0.02, 0.02, 0.36, "#e0c080", [0, 0.2 + i * 0.27, -0.42], [0, 0, PI / 2]);
      f.cyl(0.05, 0.05, 1.75, "#d8a83c", [0.37, 3.02, 0.2]); f.box(0.13, 0.2, 0.15, "#8a6a2c", [0.37, 2.2, 0.2]); f.cyl(0.035, 0.035, 0.2, "#3a2a2c", [0.27, 2.26, 0.22], [0, 0, PI / 2]); for (const s of [-1, 1]) f.box(0.06, 3.9, 0.12, "#5e7488", [s * 0.66, 2.0, 0.24]);
      const fm = f.mesh(); cut.add(fm); }
    this.panel = new THREE.Mesh(barkPiece(0, TH0 - 0.2, -1.2, 1.2, 1.32), bark); this.panel.castShadow = true; root.add(this.panel); cut.position.set(-HX, 0, 0);

    // ---- workshop ----
    shop.position.set(SX, 0, 0);
    { const pl = plankTex(), wall = (w: number, h: number, at: V3, ry: number, c: string, rx = 0) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.6, (uv.getY(i) * h) / 2.4); const m = new THREE.Mesh(g, toon({ map: pl, color: c })); m.position.set(...at); m.rotation.set(rx, ry, 0); m.receiveShadow = true; shop.add(m); };
      wall(12, 7.5, [0, 3.7, -3], 0, "#c4a48c"); wall(12, 7.5, [-4.2, 3.7, 3], PI / 2, "#a98a74"); wall(12, 7.5, [4.4, 3.7, 3], -PI / 2, "#a98a74"); wall(12, 14, [0, 0, 4], 0, "#c8ac90", -PI / 2);
      const f = new Kit(); for (const z of [-2, 0.5, 3]) f.box(12, 0.3, 0.3, "#6e4432", [0, 6.0, z]); for (const x of [-4, -1.9, 1.3, 4]) f.box(0.25, 7.4, 0.2, "#7e4e38", [x, 3.7, -2.9]);
      f.box(2.2, 0.12, 0.5, "#8a5a3c", [-3, 2.6, -2.7]); ["#d8503c", "#4f8fd0", "#6a9a4a", "#ffc23c"].forEach((c, i) => f.cyl(0.17, 0.17, 0.36, c, [-3.75 + i * 0.47, 2.85, -2.7])); f.box(2.2, 0.12, 0.5, "#8a5a3c", [-3, 3.7, -2.7]); ["#e9dcb8", "#8a6a4a", "#a9bccb"].forEach((c, i) => f.box(0.42, 0.3 + 0.12 * i, 0.34, c, [-3.6 + i * 0.6, 3.92 + 0.06 * i, -2.7]));
      f.cyl(1.35, 1.45, 0.16, "#9a6a44", [0, 0.02, 0], undefined, 32); f.box(1.6, 0.1, 0.8, "#b9793f", [3.1, 1.0, -1.9]); for (const x of [2.45, 3.75]) f.box(0.1, 1, 0.7, "#7a4a2c", [x, 0.5, -1.9]); f.cyl(0.16, 0.14, 0.3, "#d8503c", [2.8, 1.2, -1.9]); f.cyl(0.16, 0.14, 0.3, "#8a6a4a", [3.3, 1.2, -1.8]);
      f.box(1.9, 0.14, 0.2, "#f0dcb4", [2.5, 3.32, -2.9]); f.box(1.9, 0.14, 0.24, "#f0dcb4", [2.5, 1.4, -2.9]); for (const x of [1.6, 3.4]) f.box(0.14, 2.0, 0.2, "#f0dcb4", [x, 2.36, -2.9]); f.box(0.07, 1.9, 0.12, "#f0dcb4", [2.5, 2.36, -2.88]); f.box(1.8, 0.07, 0.12, "#f0dcb4", [2.5, 2.36, -2.88]);
      f.cyl(0.03, 0.03, 1.4, "#3a2a2c", [-1.6, 5.6, 1.5]); f.cyl(0.1, 0.42, 0.3, "#3f7a5a", [-1.6, 4.85, 1.5]); shop.add(f.mesh());
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.0) })); bulb.position.set(-1.6, 4.68, 1.5); shop.add(bulb);
      const view = tex(900, 960, (g) => { const s = g.createLinearGradient(0, 0, 0, 700); s.addColorStop(0, "#5fa5e4"); s.addColorStop(1, "#dcecf0"); g.fillStyle = s; g.fillRect(0, 0, 900, 960); g.fillStyle = "#fff"; for (const [x, y, q] of [[190, 170, 60], [260, 150, 78], [340, 180, 55], [690, 300, 44], [750, 285, 58]]) { g.beginPath(); g.ellipse(x, y, q * 1.3, q * 0.7, 0, 0, 7); g.fill(); } g.fillStyle = "#9aa764"; g.beginPath(); g.moveTo(0, 720); g.quadraticCurveTo(400, 640, 900, 720); g.lineTo(900, 960); g.lineTo(0, 960); g.fill(); g.fillStyle = "#a07850"; g.beginPath(); g.moveTo(0, 800); g.quadraticCurveTo(500, 740, 900, 820); g.lineTo(900, 960); g.lineTo(0, 960); g.fill();
        const p = new Pen(g), B = "#c4a78c", X = 430, Y = 440; for (const [dx, dy] of [[-215, -190], [-140, -265], [-62, -310], [20, -320], [100, -280], [170, -220], [230, -150]]) { const c = [[X + dx * 0.25, Y], [X + dx * 0.75, Y + dy * 0.5], [X + dx, Y + dy]] as P2[]; p.stroke(c, 34); p.stroke(c, 15, B); }
        p.poly([[X - 150, 850], [X - 95, 740], [X - 78, 600], [X - 88, 440], [X + 88, 440], [X + 78, 600], [X + 95, 740], [X + 150, 850]], B, 14); for (const [x, y, q] of [[-85, 8, 55], [85, 6, 58], [0, -14, 78]]) p.ell(X + x, Y + y, q, q * 0.75, B, 14); p.ell(X, Y + 14, 90, 38, B, 0); for (const [x, y, l] of [[-45, 520, 190], [5, 560, 240], [48, 530, 150], [-20, 700, 110]]) p.stroke([[X + x, y], [X + x - 5, y + l]], 9); });
      const v = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.88), new THREE.MeshBasicMaterial({ map: view })); v.position.set(2.5, 2.36, -2.96); shop.add(v);
      for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.0, 40, 1, true), steelM); m.castShadow = m.receiveShadow = true; shop.add(m); this.steel.push(m); } }

    // ---- the gun, barrel towards -z ----
    gun.position.set(0, 0, 44.6);
    { const g = new Kit(), G = "#66785e", D = "#4c5c4a"; for (const s of [-1, 1]) { g.add(new THREE.TorusGeometry(0.66, 0.085, 8, 32), "#5a4038", [s * 0.92, 0.74, 0], [0, PI / 2, 0]); g.cyl(0.14, 0.14, 0.24, D, [s * 0.92, 0.74, 0], [0, 0, PI / 2]); for (let i = 0; i < 5; i++) g.box(0.07, 1.26, 0.07, "#a87848", [s * 0.92, 0.74, 0], [(i * PI) / 5, 0, 0]); }
      g.cyl(0.08, 0.08, 1.8, D, [0, 0.74, 0], [0, 0, PI / 2]); g.box(0.2, 0.2, 2.7, D, [0, 0.5, 1.35], [0.19, 0, 0]); g.box(0.55, 0.35, 0.12, D, [0, 0.22, 2.65]); g.box(1.55, 1.15, 0.06, G, [0, 1.3, -0.16], [-0.12, 0, 0]);
      gun.add(g.mesh()); const b = new Kit(); b.cyl(0.105, 0.14, 2.7, G, [0, 0, -1.05], [-PI / 2, 0, 0], 18); b.cyl(0.14, 0.14, 0.2, D, [0, 0, -2.36], [-PI / 2, 0, 0], 18); b.cyl(0.075, 0.075, 1.5, D, [0, 0.21, -0.75], [-PI / 2, 0, 0]); b.box(0.36, 0.36, 0.5, D, [0, 0, 0.4]); this.barrel.add(b.mesh()); gun.add(this.barrel); 
      const s = new Kit(); for (let i = 0; i < 9; i++) { s.cyl(0.07, 0.07, 0.4, "#e8b84a", [1.6 + (i % 3) * 0.17, 0.2, 1.1 + Math.floor(i / 3) * 0.17]); s.add(new THREE.ConeGeometry(0.07, 0.18, 12), "#c8603c", [1.6 + (i % 3) * 0.17, 0.49, 1.1 + Math.floor(i / 3) * 0.17]); } gun.add(s.mesh()); }

    for (let i = 0; i < 16; i++) { const s = new Slot(); this.slots.push(s); root.add(s.mesh); }
    this.pad = this.slots[15];
  }

  update(f: number, cam: THREE.PerspectiveCamera) {
    const s = shotAt(f), id = s.id, t = f - s.a, day = s.light, n = id === "enemy" ? nightfall(f) : 0, night = day === "night", boom = night ? flash(f) : 0;
    // ---- light ----
    const A = P[day], B = P.dark, C = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), n), I = (a: number, b: number) => lerp(a, b, n);
    const sunV = new THREE.Vector3(...A.sun); if (enemySide(id)) { sunV.x *= 1.2; sunV.z = -Math.abs(sunV.z); }
    const at = id === "guns" ? [0, 0, 43] : day === "shop" ? [SX, 2, 0] : id === "helmet" ? [0, 0, 22] : id === "stare" ? [0, 0, -21] : id === "artist" ? [0, 0, 5] : [0, 1.5, 0];
    this.sun.target.position.set(at[0], at[1], at[2]); this.sun.position.copy(sunV.normalize().multiplyScalar(40)).add(this.sun.target.position); this.sun.target.updateMatrixWorld();
    this.sun.color.copy(C(A.sunC, B.sunC)); this.sun.intensity = I(A.sunI, B.sunI); this.hemi.color.copy(C(A.sky, B.sky)); this.hemi.groundColor.copy(C(A.gnd, B.gnd)); this.hemi.intensity = I(A.hemi, B.hemi) + boom * 1.1;
    this.boom.intensity = boom * (id === "guns" ? 42 : 60); this.boom.position.set(...((id === "guns" ? [0, 2.6, 41.2] : [-5, 5, 9]) as V3));
    const fl = new THREE.Color("#ff9a4a"); this.skyU.a.value.copy(C(A.top, B.top)); this.skyU.b.value.copy(C(A.mid, B.mid)).lerp(fl, boom * 0.35); this.skyU.c.value.copy(C(A.hor, B.hor)).lerp(fl, boom * 0.75);
    const fog = this.scene.fog as THREE.Fog; fog.color.copy(this.skyU.c.value).lerp(this.skyU.b.value, 0.3); fog.near = A.fog[0]; fog.far = A.fog[1]; if (id === "front") { fog.near = 45; fog.far = 260; }
    const tint = C(A.card, B.card).lerp(new THREE.Color("#ffe0b8"), boom * 0.75), dark = night ? 1 : n;
    this.clouds.forEach((c) => { const m = c.material as THREE.MeshBasicMaterial; m.color.copy(C(A.cloud, B.cloud)); m.opacity = lerp(0.95, 0.4, dark); c.visible = day !== "shop"; });
    const outside = day !== "shop" && id !== "pad"; this.sky.visible = true; this.stars.visible = dark > 0.05; (this.stars.material as THREE.PointsMaterial).opacity = dark;
    this.moon.visible = dark > 0.02; (this.moon.material as THREE.Material & { opacity: number }).opacity = Math.min(1, dark * 1.5);
    if (id === "enemy") this.moon.position.set(22, lerp(28, 62, dark), 400); else if (id === "guns") this.moon.position.set(-100, 130, 420); else this.moon.position.set(48, 128, -400);
    this.moon.scale.setScalar(id === "enemy" ? 9 : 15); this.moon.lookAt(cam.position);
    this.glow.visible = night || day === "sunrise" || day === "dusk";
    if (night) { this.glow.position.set(id === "guns" ? 60 : -60, 6, id === "guns" ? 300 : -300); this.glow.scale.set(300, 130, 1); (this.glow.material as THREE.MeshBasicMaterial).opacity = boom; } else if (day === "sunrise") { this.glow.position.set(34, 14, 380); this.glow.scale.setScalar(130); (this.glow.material as THREE.MeshBasicMaterial).opacity = 0.9; } else { this.glow.position.set(0, 0, -380); this.glow.scale.set(420, 150, 1); (this.glow.material as THREE.MeshBasicMaterial).opacity = 0.5; }
    this.glow.lookAt(cam.position); this.water.color.copy(this.skyU.b.value).lerp(new THREE.Color("#ffffff"), 0.15 * (1 - dark));
    // ---- which set ----
    const pair = id === "pair" || id === "choose" || id === "inside", inShop = day === "shop", F = outside;
    this.field.visible = F; this.shop.visible = inShop; this.gun.visible = id === "guns"; this.cut.visible = id === "inside"; this.panel.visible = id === "inside" && t < 26;
    this.twin.g.visible = pair; this.twin.g.position.set(HX, 0, 0); this.twin.g.rotation.y = 0;
    this.fake.g.visible = id === "pair" || id === "choose" || id === "raise" || id === "sunrise" || id === "eyes"; this.fake.g.position.set(id === "pair" || id === "choose" ? -HX : 0, 0, 0); this.fake.g.rotation.set(0, 0, 0);
    this.real.g.visible = ["front", "willow", "climb", "artist", "real", "enemy", "saw", "helmet"].includes(id); this.real.upper.rotation.z = 0; this.real.upper.position.set(0, CUT, 0);
    this.saw.visible = id === "saw" && f < CRACK + 4; this.rope.visible = id === "raise"; this.hole.visible = id === "raise";
    if (id === "inside") { const q = easeOut(ramp(f, PANEL, PANEL + 18)); this.panel.position.set(-HX - q * 2.6, q * 0.5, q * 1.1); this.panel.rotation.set(0, -q * 1.1, q * 0.35); }
    if (id === "saw") { this.saw.position.set(0.16 * Math.sin((f - 940) * 0.62), CUT, 0.62 - 0.35 * ramp(f, 940, CRACK)); const q = ramp(f, CRACK, CRACK + 25) ** 2.1; const a = q * 1.5; this.real.upper.rotation.z = -a; this.real.upper.position.set(0.6 - 0.6 * Math.cos(a), CUT + 0.6 * Math.sin(a), 0); }
    if (id === "raise") { const q = ramp(f, 1003, THUD), a = f < THUD ? 1.05 * (1 - smoother(q * 0.75 + 0.25 * q * q) ** 1.1) : 0.05 * Math.sin((f - THUD) * 1.3) * Math.exp(-(f - THUD) / 3.5); this.fake.g.rotation.z = -a; this.fake.g.position.y = f < THUD ? 0.05 : -0.04 * Math.exp(-(f - THUD) / 3); }
    // steel sections and bark in the workshop
    const showBark = f >= 585;
    this.steel.forEach((m, i) => { const q = f < DROPS[i] ? 1 - ramp(f, DROPS[i] - 9, DROPS[i]) ** 2 : 0, d = f - DROPS[i], b = d >= 0 ? 0.07 * Math.abs(Math.sin(d * 0.55)) * Math.exp(-d / 4) : 0; m.visible = inShop && (id !== "steel" || f > DROPS[i] - 10) && f < 640; m.position.y = 0.6 + i * 1.0 + q * 4.6 + b; m.rotation.y = i * 0.7 + q * 0.6; });
    this.build.g.visible = showBark; this.build.g.position.y = 0.1; [...this.build.segs, this.build.crown].forEach((m, i) => { const q = easeOut(ramp(f, WRAP[i] - 6, WRAP[i])), d = f - WRAP[i], over = d >= 0 ? 0.05 * Math.exp(-d / 3) * Math.cos(d * 0.9) : 0; m.visible = f > WRAP[i] - 6; const e = lerp(1.9, 1, q) + over; m.scale.set(e, i === 5 ? e : 1, e); });
    if (id === "guns") { let rec = 0; for (const a of SHOTS_FIRED) if (f >= a) rec = 0.62 * Math.exp(-(f - a) / 6) * Math.min(1, (f - a + 1) / 1.5); this.barrel.position.set(0, 1.12 + - rec * 0.55, -0.2 + rec * 0.8); this.barrel.rotation.x = 0.6; }
    // ---- cards ----
    const cards = this.cast(f, id, t); this.slots.forEach((sl, i) => { const c = cards[i]; sl.mesh.visible = !!c; if (c) this.put(sl, c, cam, tint); });
  }

  private put(sl: Slot, c: Card, cam: THREE.PerspectiveCamera, tint: THREE.Color) {
    const k = c.res ?? 1.2, w = Math.round(c.cw * k), h = Math.round(c.ch * k); if (sl.cv.width !== w || sl.cv.height !== h) { sl.cv.width = w; sl.cv.height = h; sl.tex.dispose(); }
    const g = sl.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; c.draw(new Pen(g)); sl.tex.needsUpdate = true;
    const m = sl.mesh; m.position.set(c.x, c.y, c.z); m.scale.set(c.w, c.h, 1); m.renderOrder = c.order ?? 5; (m.material as THREE.MeshBasicMaterial).color.copy(c.raw ? new THREE.Color(1, 1, 1) : tint); m.castShadow = c.shadow ?? false;
    m.rotation.set(0, c.ry ?? Math.atan2(cam.position.x - c.x, cam.position.z - c.z), 0); if (c.roll) m.rotateZ(c.roll);
  }

  /** every character and effect card of a frame */
  private cast(f: number, id: string, t: number): Card[] {
    const out: Card[] = [], blink = (sd: number) => { const d = (f + sd * 37) % 83; return d < 4 ? (d === 0 || d === 3 ? 0.5 : 1) : 0; };
    /** a person standing at x, y (feet), z; flip = face screen-left */
    const who = (x: number, y: number, z: number, o: Pose, e: Partial<Card> & { flip?: boolean; sc?: number } = {}) => { const q = e.sc ?? 1; out.push({ x, y: y + H * q * 0.475, z, w: H * 0.8 * q * (e.flip ? -1 : 1), h: H * q, cw: 800, ch: 1000, draw: (p) => person(p, { blink: blink(o.seed ?? 1), ...o }), shadow: true, ...e }); };
    const fx = (x: number, y: number, z: number, w: number, draw: (p: Pen) => void, e: Partial<Card> = {}) => out.push({ x, y, z, w, h: w, cw: 400, ch: 400, draw, order: 8, res: 1, ...e });
    const eyes = (x: number, z: number, ry: number, open: number, e: number, look: number, bl: number, w = 0.78) => out.push({ x, y: 2.7, z, w, h: w * 0.4, cw: 600, ch: 240, draw: (p) => slit(p, open, e, look, bl), res: 2, ry, order: 4 });
    const u = AT.u, tri = (x: number) => Math.abs(((x % 2) + 2) % 2 - 1);
    switch (id) {
      case "pair": case "choose": eyes(-HX + 0.04, 0.6, 0, 0.0, 0, 0, 0, 0.6); break;
      case "inside": {
        const wob = 5 * Math.sin(f * 0.35), look = f < 80 ? -1 : 1;
        who(-HX, 0.86, 0.12, { kind: "brit", expr: f < 70 ? "nervous" : "smile", legs: "sit", seed: 4, look, sweat: true, tash: "#5a3626", bob: wob * 0.3, r: [AT.cx + 60 * u, AT.sh - 0.12 * AT.HH], l: [AT.cx - 26 * u, AT.sh + 0.55 * AT.HH] }, { res: 2, sc: 0.98 }); break;
      }
      case "front":
        for (let i = 0; i < 5; i++) who(-4 + i * 2, -1.15 + 0.1 * Math.sin(f * 0.15 + i * 2), 21.6, { kind: "brit", view: "back", seed: i + 1, legs: "none" }, { sc: 1.15, res: 0.7 });
        for (let i = 0; i < 5; i++) who(-4.4 + i * 2.2, -1.35 + 0.12 * Math.sin(f * 0.17 + i), -21.5, { kind: "german", expr: "stern", seed: i + 2, legs: "none" }, { sc: 1.75, res: 0.7 }); break;
      case "helmet": {
        const up = easeOut(ramp(f, 214, 228)), hit = f >= PING, d = f - PING, y = lerp(-0.1, 0.5, up);
        who(0, -1.92, 21.95, { kind: "brit", view: "front", expr: hit ? "shock" : up > 0.9 ? "smile" : "neutral", seed: 1, hat: false, look: hit ? 0 : 0.3, tilt: hit ? -5 : 3, bob: hit ? 0.28 * AT.HH * easeOut(d / 5) : 0, sweat: hit, l: [AT.cx - 54 * u, AT.sh - lerp(-0.2, 0.25, up) * AT.HH] }, { res: 1.6 });
        const sx = 0.0, sz = 21.62; // stick and helmet, on the side away from the camera's left
        out.push({ x: sx, y: y - 0.7, z: sz, w: 0.5, h: 2.0, cw: 200, ch: 800, res: 1.5, order: 4, draw: (p) => { p.stroke([[100, 20], [104, 790]], 28); p.stroke([[100, 20], [104, 790]], 14, "#b9793f"); } });
        const hy = hit ? y + 0.42 + d * 0.13 - d * d * 0.0035 : y + 0.32, hx = hit ? sx + d * 0.012 : sx;
        out.push({ x: hx, y: hy, z: sz - 0.02 + (hit ? d * 0.03 : 0), w: 0.95, h: 0.95, cw: 400, ch: 400, res: 1.6, order: 6, roll: hit ? d * 0.75 : 0.06 * Math.sin(f * 0.4), draw: (p) => { p.poly(ellPts(200, 232, 128, 130, 180, 360), "#7f8a4a", 13); p.ell(200, 236, 165, 27, "#97a35c", 13); p.arc(200, 225, 90, 82, 205, 262, 8, "#c5cf8e"); if (hit) { p.dot(228, 170, 17); } } });
        if (hit && d < 7) fx(sx, y + 0.42, sz - 0.05, 1.5, (p) => star(p, d / 7), { raw: true, order: 7 });
        if (f >= PING - 3 && f < PING + 4) out.push({ x: sx, y: y + 0.45, z: sz - 0.7 + (f - PING) * 0.4, w: 2.4, h: 0.1, cw: 600, ch: 40, order: 7, raw: true, draw: (p) => { p.stroke([[20, 20], [580, 20]], 26, "#fff2a8"); }, ry: -PI / 2 + 0.25 }); break;
      }
      case "climb": {
        const o = f > 397, q = easeOut(ramp(f, 379, 388));
        who(0.05, 3.52 + 0.12 * q, -1.12, { kind: "brit", legs: "sit", expr: o ? "nervous" : "grin", seed: 1, look: o ? (tri(f * 0.2) - 0.5) * 2 : 0.4, sweat: o, tilt: 2 * Math.sin(f * 0.3), l: [AT.cx - 58 * u, AT.bot + 0.12 * AT.HH], r: o ? [AT.cx + 58 * u, AT.bot + 0.12 * AT.HH] : [AT.cx + 44 * u, AT.head - 0.12 * AT.HH] }, { res: 1.8 }); break;
      }
      case "stare": {
        const xs = [-1.55, -0.78, 0, 0.78, 1.55]; xs.forEach((x, i) => { const q = easeOut(ramp(f, 409 + [4, 1, 0, 2, 5][i], 417 + [4, 1, 0, 2, 5][i])), z = -21.9 - (i % 2) * 0.5;
          who(x, lerp(-2.1, -0.36 + (i % 2) * 0.12, q), z, { kind: "german", legs: "none", expr: i === 2 ? "stern" : i % 2 ? "neutral" : "stern", seed: i + 2, tash: i === 2 || i === 3 ? "#5a3626" : undefined, headTilt: [6, -4, 0, 4, -6][i] }, { res: 1.5 }); }); break;
      }
      case "artist": {
        const w = f * 0.9, hx = AT.cx + 62 * u + 9 * Math.sin(w), hy = AT.sh + 1.0 * AT.HH + 12 * Math.sin(w * 0.63);
        who(0.98, ground(0.98, 6.6) - 0.02, 6.6, { kind: "artist", view: "side", legs: "kneel", expr: "neutral", seed: 6, tash: "#6b4630", headTilt: t % 30 < 14 ? 6 : -2, l: [AT.cx + 58 * u, AT.sh + 1.25 * AT.HH], r: [hx, hy], front: (p) => { p.poly([[AT.cx + 40 * u, AT.sh + 1.3 * AT.HH], [AT.cx + 80 * u, AT.sh + 0.62 * AT.HH], [AT.cx + 92 * u, AT.sh + 0.66 * AT.HH], [AT.cx + 52 * u, AT.sh + 1.36 * AT.HH]], "#fff3d6", 4 * u); p.stroke([[hx, hy], [hx + 13 * u, hy - 14 * u]], 6 * u); p.stroke([[hx, hy], [hx + 13 * u, hy - 14 * u]], 3 * u, "#ffb52e"); } }, { flip: true, res: 1.8 }); break;
      }
      case "pad": out.push({ x: PAD[0] + 0.175, y: PAD[1], z: PAD[2], w: 1.4, h: 1.4, cw: 1200, ch: 1200, res: 1.3, ry: 0, draw: (p) => sketch(p, ramp(f, 486, 516)) }); break;
      case "steel": {
        const nx = DROPS.find((d) => f < d + 7) ?? 999, k = tri((f - 519) / 7);
        who(SX - 1.12, 0.08, 1.1, { kind: "worker", view: "side", seed: 2, expr: f > 572 ? "grin" : "neutral", tash: "#3a2a26", r: [AT.cx + 44 * u, AT.sh + lerp(-0.55, 0.25, k) * AT.HH], front: (p) => { const y = AT.sh + lerp(-0.55, 0.25, k) * AT.HH, a = rad(lerp(-35, 35, k)), x = AT.cx + 44 * u, R = (dx: number, dy: number): P2 => [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)]; p.stroke([R(0, 12 * u), R(0, -30 * u)], 9 * u); p.stroke([R(0, 12 * u), R(0, -30 * u)], 5 * u, "#b9793f"); p.poly([R(-10 * u, -40 * u), R(18 * u, -40 * u), R(18 * u, -26 * u), R(-10 * u, -26 * u)], "#a9bccb", 4 * u); p.dot(x, y, 7 * u); p.dot(x, y, 5 * u, "#ffe2c2"); } }, { res: 1.4 });
        who(SX + 1.12, 0.08, 0.9, { kind: "artist", view: "front", seed: 6, tash: "#6b4630", expr: f > 560 ? "grin" : "neutral", look: -0.8, l: f > 540 ? [AT.cx - 52 * u, AT.sh - 0.5 * AT.HH] : undefined }, { res: 1.4 });
        const i = DROPS.indexOf(nx), d = f - nx; if (i >= 0 && d >= 0) for (const s of [-1, 1]) fx(SX + s * (0.75 + d * 0.05), 0.2 + i * 1.0, 0.75, 0.34 + d * 0.05, (p) => puff(p, i, "#fff0d0")); break;
      }
      case "skin": {
        const y = 0.5 + 0.35 * Math.sin(f * 0.45);
        who(SX - 1.2, 0.08, 1.35, { kind: "artist", view: "side", seed: 6, tash: "#6b4630", expr: "smile", r: [AT.cx + 58 * u, AT.sh + (y - 0.6) * AT.HH], front: (p) => { const yy = AT.sh + (y - 0.6) * AT.HH, x = AT.cx + 58 * u; p.stroke([[x - 8 * u, yy + 6 * u], [x + 30 * u, yy - 14 * u]], 8 * u); p.stroke([[x - 8 * u, yy + 6 * u], [x + 30 * u, yy - 14 * u]], 4.4 * u, "#e8c86a"); p.poly([[x + 27 * u, yy - 21 * u], [x + 46 * u, yy - 27 * u], [x + 44 * u, yy - 14 * u], [x + 31 * u, yy - 7 * u]], "#8a6248", 4 * u); p.dot(x, yy, 7 * u); p.dot(x, yy, 5 * u, "#ffe2c2"); } }, { res: 1.5 });
        who(SX + 1.2, 0.08, 1.0, { kind: "worker", seed: 2, tash: "#3a2a26", expr: f > 625 ? "grin" : "neutral", look: -0.7, l: f > 625 ? [AT.cx - 58 * u, AT.sh - 0.75 * AT.HH] : undefined, r: f > 625 ? [AT.cx + 58 * u, AT.sh - 0.75 * AT.HH] : undefined }, { res: 1.4 });
        WRAP.forEach((w, i) => { const d = f - w; if (d >= 0 && d < 7 && out.length < 12) for (const s of [-1, 1]) fx(SX + s * (0.8 + d * 0.06), 0.5 + i * 0.8, 0.7, 0.3 + d * 0.05, (p) => puff(p, i + 3, "#f4dcb4")); }); break;
      }
      case "problem": {
        const o = f > 664, turn = f > 671, e = o ? ("shock" as const) : ("grin" as const), jump = o ? -16 * Math.max(0, Math.sin(((f - 664) / 7) * PI)) * (f < 671 ? 1 : 0) : 0;
        const hips = (s: number): P2 => [AT.cx + s * 40 * u, AT.bot - 0.2 * AT.HH];
        who(SX - 0.8, 0.08, 1.7, { kind: "worker", seed: 2, tash: "#3a2a26", expr: e, look: turn ? 1 : 0, l: hips(-1), r: hips(1), bob: jump }, { res: 1.4 });
        who(SX, 0.08, 1.95, { kind: "artist", seed: 6, tash: "#6b4630", expr: e, look: turn ? 1 : 0, l: hips(-1), r: turn ? [AT.cx + 62 * u, AT.sh - 0.15 * AT.HH] : hips(1), bob: jump * 1.3 }, { res: 1.4 });
        who(SX + 0.8, 0.08, 1.7, { kind: "worker", seed: 5, expr: e, look: turn ? 1 : 0, l: hips(-1), r: hips(1), bob: jump * 0.8 }, { res: 1.4 }); break;
      }
      case "real": fx(1.4, 4.1, 0.3, 0.8, (p) => crow(p, t < 26 ? -1 : 1, t > 30 && t < 48 ? Math.abs(Math.sin(t * 0.5)) : 0), { order: 5, res: 1.4 }); break;
      case "enemy": case "sunrise": {
        const wake = id === "sunrise", dn = wake ? lerp(1, 0, easeOut(ramp(f, 1052, 1070))) : ramp(f, 832, 850), bobA = 0.02 * Math.sin(f * 0.13), turn = wake ? f > 1078 && f < 1094 : f > 786 && f < 806;
        who(-0.42, -0.72 + bobA - dn * 0.85, -21.95, { kind: "german", view: turn ? "side" : "back", legs: "none", seed: 3, expr: "neutral", tash: "#5a3626" }, { res: 1.8 });
        who(0.44, -0.66 - bobA - dn * 1.0, -21.95, { kind: "german", view: "back", legs: "none", seed: 5, headTilt: 3 * Math.sin(f * 0.07) }, { res: 1.8 });
        if (wake) eyes(0.04, -0.6, PI, 0.0, 0, 0, 0, 0.6); break;
      }
      case "guns": {
        const last = SHOTS_FIRED.filter((a) => f >= a).pop() ?? -99, d = f - last, near = SHOTS_FIRED.some((a) => f > a - 7 && f < a + 9), ears = (s: number): P2 | undefined => (near ? [AT.cx + s * 52 * u, AT.head + 0.05 * AT.HH] : undefined);
        who(-1.6, 0, 42.7, { kind: "brit", seed: 1, expr: near ? "pained" : "neutral", l: ears(-1), r: ears(1), bob: d >= 0 && d < 5 ? -14 + d * 3 : 0 }, { res: 1.4 });
        who(2.1, 0, 44.3, { kind: "brit", seed: 2, tash: "#5a3626", expr: near ? "pained" : "stern", l: ears(-1), r: ears(1) }, { res: 1.4 });
        if (d >= 0 && d < 9) out.push({ x: 0, y: 2.95, z: 42.05, w: 3.0, h: 3.0, cw: 800, ch: 800, raw: true, order: 9, roll: 0.75 + (last % 3) * 0.12, draw: (p) => muzzle(p, d / 9) });
        SHOTS_FIRED.forEach((a, j) => { const e = f - a; if (e >= 2 && e < 34) for (let i = 0; i < 3; i++) fx(-0.4 + (i - 1) * (0.5 + e * 0.035), 3.0 + e * 0.035 + i * 0.2, 41.8 - e * 0.03, (0.7 + e * 0.028) * Math.min(1, (34 - e) / 14), (p) => puff(p, j * 3 + i, "#b5aed2"), { order: 7 }); }); break;
      }
      case "saw": {
        const done = f > CRACK, m = Math.sin((f - 940) * 0.62), P1: P2 = [AT.cx + 74 * u + m * 74, AT.sh + 0.74 * AT.HH], P2_: P2 = [AT.cx + 74 * u - m * 74, AT.sh + 0.74 * AT.HH];
        who(-1.7, 0, 0.7, { kind: "brit", view: "side", legs: "kneel", seed: 1, expr: done ? "grin" : "stern", tilt: done ? -4 : 9 + m * 5, l: done ? undefined : P1, r: done ? [AT.cx + 30 * u, AT.sh - 0.1 * AT.HH] : P1 }, { res: 1.6 });
        who(1.7, 0, 0.7, { kind: "brit", view: "side", legs: "kneel", seed: 2, tash: "#5a3626", expr: done ? "shock" : "stern", tilt: done ? -14 : 9 - m * 5, l: done ? undefined : P2_, r: done ? [AT.cx - 20 * u, AT.sh - 0.2 * AT.HH] : P2_ }, { flip: true, res: 1.6 });
        if (!done) for (let i = 0; i < 4; i++) { const a = (f * 0.09 + i * 0.25) % 1; fx((i % 2 ? 0.7 : -0.7) + (i % 2 ? 1 : -1) * a * 0.35, CUT - 0.05 + 0.25 * a - 1.0 * a * a, 0.75, 0.16, (p) => { p.ell(200, 200, 120, 90, "#f0cf98", 26); }); }
        const d = f - CRACK - 23; if (d >= 0 && d < 8) for (let i = 0; i < 4; i++) fx(1.6 + i * 0.7, 0.3 + d * 0.05, 1.0, 0.9 + d * 0.1, (p) => puff(p, i, "#a89ac0"), { order: 7 }); break;
      }
      case "raise": {
        const w = Math.sin(f * 0.5) * 3, done = f > THUD;
        for (const [x, z, sd] of [[-1.25, 1.2, 1], [-1.8, 0.3, 2]] as const) who(x, 0, z, { kind: "brit", view: "side", seed: sd, tash: sd === 2 ? "#5a3626" : undefined, expr: done ? "relief" : "pained", tilt: done ? 0 : -16 + w, r: [AT.cx + 46 * u, AT.sh + 0.05 * AT.HH], l: [AT.cx + 34 * u, AT.sh + 0.2 * AT.HH] }, { res: 1.5 });
        const d = f - THUD; if (d >= 0 && d < 11) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) fx(s * (0.9 + i * 0.5 + d * 0.07), 0.3 + d * 0.02, 0.9, (0.7 + d * 0.08) * Math.min(1, (11 - d) / 5), (p) => puff(p, i, "#b0a2c8"), { order: 7 });
        // rope from the soldiers' hands to the crown
        const g = this.fake.g; g.updateMatrixWorld(true); const a = g.localToWorld(new THREE.Vector3(-0.5, 3.75, 0.4)), b = new THREE.Vector3(-1.02, 1.18, 1.15); this.rope.position.copy(a).add(b).multiplyScalar(0.5); this.rope.scale.y = a.distanceTo(b); this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); break;
      }
      case "eyes": {
        const o = easeOut(ramp(f, OPEN, OPEN + 7)), bl = [1150, 1171].reduce((v, b) => { const d = f - b; return d >= 0 && d < 5 ? [0.5, 1, 1, 0.6, 0.2][d] : v; }, 0), look = f < 1152 ? 0 : f < 1159 ? -1 : f < 1167 ? 1 : 0;
        eyes(0.04, -0.62, PI, o, o, look, bl, lerp(0.6, 0.86, o)); break;
      }
    }
    return out.slice(0, 16);
  }
}
