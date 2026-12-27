// The 3D city street: shop row, sidewalk, wet road, lamps, parked cars, skyline, rain, plus the card the man is drawn on.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../../templates/bridge/ink";
import { Pen } from "../../../templates/bridge/toon";
import { bootSplash, manFront, manSide } from "./man";
import { U, LAMPS, GLOW_X0, GLOW_X1, lit, glowMat, groundMat, skyMat, rainMesh } from "./night";
import { BRICKS, SHOP, Shop, WIN_X, facade, radial, shopfront, signTex, tex, tower } from "./paint";
import { CARD_H, FPS, MAN_Z, PUDDLE_X, SHOTS, SPLASH_AT, blinkAt, camAt, manX, phaseAt, shotAt } from "./story";

/** canvas pixels per design unit in each shot: just above what the lens resolves at 1080 x 1920 */
const MAN_RES = SHOTS.map((s) => {
  let px = 0;
  for (let f = s.a; f < s.b; f++) { const c = camAt(f), d = Math.hypot(c.pos[0] - manX(f), c.pos[2] - MAN_Z); px = Math.max(px, (1920 * CARD_H) / (2 * d * Math.tan((c.fov * Math.PI) / 360))); }
  return Math.min(2.4, Math.ceil((px * 1.15) / 100) / 10);
});

type V3 = [number, number, number];
/** collects flat-coloured parts into one mesh */
class Kit {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, col: string, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
    const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv");
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
    const c = new THREE.Color(col), n = q.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute("color", new THREE.BufferAttribute(a, 3)); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, col: string, at: V3, rot?: V3) { return this.add(new THREE.BoxGeometry(w, h, d), col, at, rot); }
  cyl(r0: number, r1: number, h: number, col: string, at: V3, rot?: V3, n = 14) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), col, at, rot); }
  mesh(m: THREE.Material) { return new THREE.Mesh(mergeGeometries(this.parts), m); }
}

const profile = (pts: [number, number][], depth: number) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g; };
/** toon car, nose to +x, wheels on y = 0 */
const car = (k: Kit, e: Kit, col: string, x: number, y: number, z: number, dir = 1, lamps = false) => {
  const r: V3 = [0, dir > 0 ? 0 : Math.PI, 0], at: V3 = [x, y, z];
  k.add(profile([[-2.1, 0.32], [2.1, 0.32], [2.15, 0.62], [2.0, 0.84], [1.1, 0.96], [-1.75, 0.98], [-2.12, 0.86]], 1.7), col, at, r);
  k.add(profile([[-1.55, 0.97], [1.05, 0.95], [0.45, 1.46], [-1.15, 1.48]], 1.46), "#25305a", at, r);
  k.add(profile([[-1.2, 1.46], [0.5, 1.44], [0.35, 1.53], [-1.05, 1.54]], 1.5), col, at, r);
  for (const wx of [-1.3, 1.3]) for (const s of [-1, 1]) { k.cyl(0.34, 0.34, 0.2, "#15151f", [x + wx * dir, y + 0.34, z + s * 0.8], [Math.PI / 2, 0, 0], 18); k.cyl(0.17, 0.17, 0.22, "#9aa0b0", [x + wx * dir, y + 0.34, z + s * 0.8], [Math.PI / 2, 0, 0], 12); }
  for (const s of [-1, 1]) {
    (lamps ? e : k).box(0.08, 0.17, 0.34, lamps ? "#fff0c0" : "#c9ccd8", [x + 2.1 * dir, y + 0.7, z + s * 0.58]);
    e.box(0.08, 0.15, 0.3, lamps ? "#ff4030" : "#a02828", [x - 2.13 * dir, y + 0.74, z + s * 0.6]);
  }
};

const ROW: Shop[] = ["flowers", "books", "noodles", "bakery", "laundry"];
const FIRST = -73.5, UNITS = 17; // 7 m each, x = -73.5 .. 45.5

export class Street {
  root = new THREE.Group();
  /** things the wet ground must not mirror */
  dry: THREE.Object3D[] = [];
  private man: THREE.Mesh; private pen: CanvasRenderingContext2D; private manTex: THREE.CanvasTexture;
  private splash: THREE.Mesh; private spl: CanvasRenderingContext2D; private splTex: THREE.CanvasTexture;
  private blob: THREE.Mesh; private taxi = new THREE.Group(); private bill: THREE.Object3D[] = [];
  private mirror = new THREE.PerspectiveCamera(); private rt = new THREE.WebGLRenderTarget(432, 768, { type: THREE.HalfFloatType });

  constructor() {
    const { root } = this, k = new Kit(), e = new Kit();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), skyMat()); sky.layers.set(NOINK); root.add(sky);
    const fronts = {} as Record<Shop, THREE.Material>, signs = {} as Record<Shop, THREE.Material>;
    ROW.forEach((s, i) => { fronts[s] = lit({ ...shopfront(s, i + 1), glow: 1.12 }); signs[s] = lit({ ...signTex(s), glow: 1.0 }); });
    const walls = BRICKS.map((c, i) => ({ floors: 3 + (i * 2) % 3, m: lit({ ...facade(c, 3 + (i * 2) % 3, i + 1), glow: 0.95 }) }));
    // ---- buildings: the shop row, facing the road (+z) ----
    for (const side of [1]) {
      const z = side > 0 ? -3 : 13.4, ry = side > 0 ? 0 : Math.PI;
      for (let i = 0; i < UNITS; i++) {
        const kind = ROW[(i + (side > 0 ? 0 : 2)) % 5], S = SHOP[kind], w = walls[(i * (side > 0 ? 1 : 3) + (side > 0 ? 0 : 1)) % 5], x = FIRST + 7 * i + 3.5;
        const G = (g: THREE.BufferGeometry, m: THREE.Material, lx: number, y: number, lz: number) => { const o = new THREE.Mesh(g, m); o.position.set(x + lx * side, y, z + lz * side); o.rotation.y = ry; root.add(o); };
        const B = (bw: number, bh: number, bd: number, c: string, lx: number, y: number, lz: number, rx = 0) => k.box(bw, bh, bd, c, [x + lx * side, y, z + lz * side], [rx * side, 0, 0]);
        const H = w.floors * 3.2, y0 = 4.45;
        G(new THREE.PlaneGeometry(6.8, 3.7), fronts[kind], 0, 1.85, 0);
        G(new THREE.PlaneGeometry(7, H), w.m, 0, y0 + H / 2, 0);
        B(0.24, y0, 0.28, "#5a5468", -3.4, y0 / 2, 0.05); B(0.24, y0, 0.28, "#5a5468", 3.4, y0 / 2, 0.05);
        B(7, 0.2, 0.34, "#8d8794", 0, y0 - 0.02, 0.1); B(7.1, 0.5, 0.55, "#5d5a72", 0, y0 + H + 0.1, 0.1); B(7, H + 4, 6, "#3a3f62", 0, (H + 4) / 2, -3.2);
        B(6.2, 0.86, 0.16, S.frame, 0, 4.0, 0.12);
        G(new THREE.PlaneGeometry(5.9, 0.72), signs[kind], 0, 4.0, 0.215);
        for (let j = 0; j < w.floors; j++) for (const wx of WIN_X) B(1.35, 0.1, 0.24, "#a9a3ac", wx - 3.5, y0 + H - (j * 3.2 + (82 + 190) / 110) - 0.05, 0.1);
        if (S.awn) for (let s = 0; s < 8; s++) { B(0.76, 0.05, 1.25, S.awn[s % 2], -2.66 + s * 0.76, 3.32, 0.62, 0.42); B(0.76, 0.24, 0.05, S.awn[s % 2], -2.66 + s * 0.76, 2.96, 1.19); }
        if (kind === "noodles") for (let s = 0; s < 3; s++) { e.add(new THREE.SphereGeometry(0.22, 14, 10), "#ff5a2c", [x + (-2.4 + s * 1.5) * side, 3.12, z + 0.5 * side]); k.cyl(0.1, 0.1, 0.07, "#2a1820", [x + (-2.4 + s * 1.5) * side, 3.35, z + 0.5 * side]); }
        if (i % 3 === 1) { // fire escape
          for (let j = 1; j < w.floors; j++) { const y = y0 + j * 3.2 + 0.25; B(3.4, 0.07, 0.95, "#2a2e4c", 1.1, y, 0.5); B(3.4, 0.05, 0.05, "#2a2e4c", 1.1, y + 0.85, 0.95); for (let q = 0; q < 8; q++) B(0.04, 0.85, 0.04, "#2a2e4c", -0.55 + q * 0.472, y + 0.42, 0.95); }
        }
      }
    }
    // ---- skyline that closes the street ----
    for (let i = 0; i < 12; i++) {
      const t = tower(i), h = 24 + ((i * 37) % 26), m = new THREE.Mesh(new THREE.BoxGeometry(9, h, 9), lit({ ...t, glow: 0.9 }));
      m.position.set(i < 8 ? -96 - (i % 3) * 9 : 66, h / 2 - 1, -14 + ((i * 8.2) % 42)); root.add(m);
    }
    // ---- lamps ----
    const halo = new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(255,205,130,1)"], [0.16, "rgba(255,170,90,.5)"], [0.5, "rgba(255,130,70,.13)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const flare = (x: number, y: number, z: number, s: number, parent: THREE.Object3D = root) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s), halo); o.position.set(x, y, z); o.layers.set(NOINK); parent.add(o); this.bill.push(o); return o; };
    for (const [x, y, z] of LAMPS) {
      k.cyl(0.055, 0.075, y - 0.2, "#26304c", [x, (y - 0.2) / 2, z]); k.cyl(0.13, 0.17, 0.5, "#26304c", [x, 0.25, z]); k.cyl(0.2, 0.09, 0.12, "#26304c", [x, y - 0.18, z]); k.cyl(0.05, 0.27, 0.2, "#26304c", [x, y + 0.36, z]);
      e.cyl(0.21, 0.15, 0.4, "#ffd890", [x, y + 0.06, z]); flare(x, y, z, 3.4);
    }
    // ---- street furniture and parked cars (kept clear of every lens) ----
    const hyd = (x: number) => { k.cyl(0.13, 0.15, 0.55, "#d23b34", [x, 0.27, 0.85]); k.add(new THREE.SphereGeometry(0.14, 14, 8), "#d23b34", [x, 0.56, 0.85]); k.cyl(0.06, 0.06, 0.4, "#b8302e", [x, 0.4, 0.85], [0, 0, Math.PI / 2]); k.cyl(0.18, 0.18, 0.06, "#8a2830", [x, 0.03, 0.85]); };
    hyd(-1.7); hyd(-26);
    for (const x of [-11, -39]) { k.box(0.6, 0.95, 0.55, "#2d5aa8", [x, 0.72, 0.7]); k.cyl(0.275, 0.275, 0.6, "#2d5aa8", [x, 1.2, 0.7], [0, 0, Math.PI / 2], 18); for (const a of [-0.22, 0.22]) for (const b of [-0.2, 0.2]) k.box(0.07, 0.26, 0.07, "#1c2a50", [x + a, 0.13, 0.7 + b]); }
    for (const [x, c] of [[-9.6, "#c8483f"], [-15.4, "#3f8a8c"], [-23, "#8a86a8"], [-30, "#44609c"], [-42, "#c8483f"], [20, "#3f8a8c"], [27, "#c8483f"]] as [number, string][]) car(k, e, c, x, -0.14, 2.35);
    for (const [x, c] of [[-6, "#5a6a9c"], [-13, "#a8584c"], [-27, "#4c8a78"], [6, "#a8584c"]] as [number, string][]) car(k, e, c, x, -0.14, 9.1, -1);
    k.box(130, 0.18, 0.17, "#8f8c9c", [-14, -0.09, 1.255]); // kerb stone
    root.add(k.mesh(lit({ vertexColors: true })), e.mesh(glowMat()));
    // ---- the moving car ----
    const tk = new Kit(), te = new Kit(); car(tk, te, "#e8e4ee", 0, -0.14, 0, 1, true);
    this.taxi.add(tk.mesh(lit({ vertexColors: true })), te.mesh(glowMat())); flare(2.35, 0.56, -0.58, 1.9, this.taxi); flare(2.35, 0.56, 0.58, 1.9, this.taxi); root.add(this.taxi);
    // ---- ground ----
    const gm = (x: number, w: number, z0: number, z1: number, y: number, road: number) => { const g = new THREE.PlaneGeometry(w, z1 - z0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, groundMat(road)); m.position.set(x, y, (z0 + z1) / 2); root.add(m); this.dry.push(m); };
    gm(-24, 150, -3, 1.17, 0, 0); gm(-24, 150, 1.3, 10.2, -0.14, 1); gm(-24, 150, 10.2, 13.4, 0, 0);
    // ---- colour of the shop light along the street ----
    const n = 256, d = new Float32Array(n * 4), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = GLOW_X0 + ((i + 0.5) / n) * (GLOW_X1 - GLOW_X0), q = (x - FIRST) / 7, id = Math.floor(q), f = q - id;
      if (id >= 0 && id < UNITS) c.set(SHOP[ROW[id % 5]].glow); else c.set("#000");
      const s = Math.min(1, Math.min(f, 1 - f) * 7) * 0.85 + 0.15; d.set([c.r * s, c.g * s, c.b * s, 1], i * 4);
    }
    const gt = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.FloatType); gt.magFilter = gt.minFilter = THREE.LinearFilter; gt.needsUpdate = true; U.uGlow.value = gt;
    U.uPuddle.value.set(PUDDLE_X + 0.05, MAN_Z + 0.02, 0.6, 0.34); U.uRefl.value = this.rt.texture;
    // ---- the man, his contact shadow and the splash: cards that face the lens ----
    const card = (w: number, h: number, cw: number, ch: number, tint: string) => {
      const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const t = tex(cv); t.generateMipmaps = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, color: tint, side: THREE.DoubleSide, fog: false }));
      m.layers.set(NOINK); root.add(m); return [m, cv.getContext("2d", { willReadFrequently: true })!, t] as const;
    };
    [this.man, this.pen, this.manTex] = card(CARD_H * 0.8, CARD_H, 1600, 2000, "#f4eef6"); this.man.renderOrder = 5;
    [this.splash, this.spl, this.splTex] = card(1.15, 1.15, 800, 800, "#d6e2ff"); this.splash.renderOrder = 6;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(6,6,26,.72)"], [0.45, "rgba(6,6,26,.5)"], [1, "rgba(6,6,26,0)"]]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.layers.set(NOINK); this.blob.renderOrder = 1; root.add(this.blob); this.dry.push(this.blob);
    const rain = rainMesh(1700); rain.layers.set(NOINK); rain.renderOrder = 9; root.add(rain); this.dry.push(rain);
  }

  /** frees every GPU resource (the scene passes dispose={null} to its primitives) */
  dispose() {
    this.rt.dispose(); U.uGlow.value?.dispose();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial & Partial<THREE.ShaderMaterial>;
      for (const t of [mat.map, mat.uniforms?.map?.value, mat.uniforms?.emap?.value]) (t as THREE.Texture | null | undefined)?.dispose();
      mat.dispose();
    });
  }

  update(f: number, cam: THREE.PerspectiveCamera) {
    const i = shotAt(f), front = SHOTS[i].view === "front", x = manX(f), t = f / FPS;
    U.uTime.value = t + 10; U.uHit.value = f >= SPLASH_AT ? (f - SPLASH_AT + 0.5) / FPS : -1;
    const g = this.pen, k = MAN_RES[i], cv = g.canvas;
    if (cv.height !== 1000 * k) { cv.width = 800 * k; cv.height = 1000 * k; this.manTex.dispose(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 100 * k, 0);
    const expr = i === 0 ? "neutral" : i === 1 ? (f < 136 ? "neutral" : "smile") : f < 238 ? "grin" : "smile_closed";
    (front ? manFront : manSide)(new Pen(g), { phase: phaseAt(f), expr, blink: blinkAt(f), look: 0, f }); this.manTex.needsUpdate = true;
    const face = (o: THREE.Object3D) => { o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); };
    this.man.position.set(x, CARD_H * (0.5 - 0.025), MAN_Z); face(this.man);
    this.blob.position.set(x, 0.012, MAN_Z); this.blob.scale.set(front ? 0.7 : 1.1, front ? 0.8 : 0.5, 1);
    const s = (f - SPLASH_AT + 0.5) / 20; this.splash.visible = s >= 0 && s < 1;
    if (this.splash.visible) { const q = this.spl; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 800, 800); bootSplash(new Pen(q), s); this.splTex.needsUpdate = true; this.splash.position.set(PUDDLE_X + 0.05, 0.42, MAN_Z + 0.1); face(this.splash); }
    this.taxi.position.set(-52 + 0.42 * f, 0, 6.6); U.uCar.value.set(this.taxi.position.x, 6.6, 1);
    const w = new THREE.Vector3(); for (const o of this.bill) { o.getWorldPosition(w); o.rotation.y = Math.atan2(cam.position.x - w.x, cam.position.z - w.z); }
  }

  /** mirrored view of the street for the wet ground (plane y = 0) */
  reflect(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const m = this.mirror, d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    cam.getWorldDirection(d); m.position.set(cam.position.x, -cam.position.y, cam.position.z); m.up.set(up.x, -up.y, up.z);
    m.lookAt(m.position.x + d.x, m.position.y - d.y, m.position.z + d.z); m.updateMatrixWorld(true); m.layers.enable(NOINK);
    m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    for (const o of this.dry) o.visible = false;
    const old = gl.getRenderTarget(), ac = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(this.rt); gl.render(scene, m); gl.setRenderTarget(old); gl.autoClear = ac;
    for (const o of this.dry) o.visible = true;
  }
}
