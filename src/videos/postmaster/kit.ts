// Small modelling kit: flat-coloured parts merged into one mesh, plus lofted hulls and planked decks.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export type Bands = [number, string][]; // [upper edge 0..1 of the hull side, colour]

export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, col: string, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
    const q = g.index ? g.toNonIndexed() : g.clone(), n = q.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 3);
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.deleteAttribute("uv"); this.parts.push(q); return this;
  }
  box(w: number, h: number, d: number, col: string, at: V3, rot?: V3) { return this.add(new THREE.BoxGeometry(w, h, d), col, at, rot); }
  cyl(r0: number, r1: number, h: number, col: string, at: V3, rot?: V3, n = 16) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), col, at, rot); }
  ball(r: number, col: string, at: V3, scale?: V3) { return this.add(new THREE.SphereGeometry(r, 18, 12), col, at, [0, 0, 0], scale); }
  torus(r: number, t: number, col: string, at: V3, rot?: V3, scale?: V3) { return this.add(new THREE.TorusGeometry(r, t, 8, 20), col, at, rot, scale); }
  /** round bar from a to b */
  bar(a: V3, b: V3, r: number, col: string, n = 8) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return this.add(g, col, [A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2]);
  }
  rail(pts: V3[], h: number, col: string, step = 1.2, r = 0.035) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / step));
      for (const k of [0.5, 1]) this.bar([a[0], a[1] + h * k, a[2]], [b[0], b[1] + h * k, b[2]], r, col, 6);
      for (let j = 0; j <= n; j++) { const t = j / n, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; this.bar(p, [p[0], p[1] + h, p[2]], r, col, 6); }
    }
    return this;
  }
  mesh(m: THREE.Material) { return new THREE.Mesh(mergeGeometries(this.parts), m); }
}

export type HullOpts = { len: number; beam: number; deck: number; draft?: number; sheer?: number; bow?: number; stern?: number; rake?: number; bands: Bands; bulwark?: number };
/** half width (0..1) along the hull, t = 0 stern .. 1 bow */
const plan = (t: number, o: HullOpts) => {
  const bow = o.bow ?? 0.32, stern = o.stern ?? 0.16;
  if (t > 1 - bow) { const u = (t - (1 - bow)) / bow; return Math.max(0.0, 1 - u ** 2.1); }
  if (t < stern) { const u = 1 - t / stern; return Math.sqrt(Math.max(0, 1 - 0.62 * u * u)); }
  return 1;
};
export const deckAt = (o: HullOpts, x: number) => { const t = x / o.len + 0.5; return o.deck + (o.sheer ?? 0) * Math.abs(2 * t - 1) ** 2.4 * (t > 0.5 ? 1 : 0.55); };
/** lofted hull, bow to +x, waterline at y = 0. Returns the coloured shell (added to k) and the deck outline */
export const hull = (k: Kit, o: HullOpts) => {
  const N = 40, dr = o.draft ?? 1.2, top = (x: number) => deckAt(o, x) + (o.bulwark ?? 0);
  // a point on the side: x station t, v 0 (keel) .. 1 (top)
  const pt = (t: number, y01: number, s: number): V3 => {
    const x0 = (t - 0.5) * o.len, Y = -dr + (top(x0) + dr) * y01, flare = 0.72 + 0.28 * Math.min(1, y01 * 1.15) ** 0.7;
    const x = x0 + (t > 0.75 ? (o.rake ?? 0.06) * o.len * ((t - 0.75) / 0.25) ** 2 * (y01 - 0.4) : 0);
    return [x, Y, s * (o.beam / 2) * plan(t, o) * (t > 0.7 ? 1 - (1 - flare) * (1 + (t - 0.7) * 3) : flare)];
  };
  let lo = 0;
  for (const [hi, col] of o.bands) {
    for (const s of [-1, 1]) {
      const pos: number[] = [], idx: number[] = [], M = Math.max(1, Math.round((hi - lo) * 8));
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...pt(i / N, lo + ((hi - lo) * j) / M, s));
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; if (s > 0) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, b + 1, b, a, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, col);
      if (s > 0) { // transom
        const q: number[] = [], qi: number[] = [];
        for (let j = 0; j <= M; j++) { const v = lo + ((hi - lo) * j) / M; q.push(...pt(0, v, -1), ...pt(0, v, 1)); }
        for (let j = 0; j < M; j++) qi.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2);
        const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); h.setIndex(qi); h.computeVertexNormals(); k.add(h, col);
      }
    }
    lo = hi;
  }
  // rounded cap rail along the top edge
  const cap = o.bands[o.bands.length - 1][1];
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => new THREE.Vector3(...pt(i / N, 1, s)))); k.add(new THREE.TubeGeometry(c, 60, 0.07, 6), cap); }
};
/** z of the hull side at x and height y (for portholes, ladders and people climbing) */
export const sideZ = (o: HullOpts, x: number, y: number) => {
  const t = x / o.len + 0.5, dr = o.draft ?? 1.2, v = (y + dr) / (deckAt(o, x) + (o.bulwark ?? 0) + dr), flare = 0.72 + 0.28 * Math.min(1, v * 1.15) ** 0.7;
  return (o.beam / 2) * plan(t, o) * (t > 0.7 ? 1 - (1 - flare) * (1 + (t - 0.7) * 3) : flare);
};
/** deck surface with plank UVs (1 tile = 4 m) */
export const deckGeo = (o: HullOpts, drop = 0) => {
  const N = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const t = i / N, x = (t - 0.5) * o.len, w = (o.beam / 2) * plan(t, o) * 0.97, y = deckAt(o, x) - drop; for (const s of [-1, 1]) { pos.push(x + (t > 0.75 ? (o.rake ?? 0.06) * o.len * ((t - 0.75) / 0.25) ** 2 * 0.5 : 0), y, s * w); uv.push((s * w) / 4, x / 4); } }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
/** broken white water line around a hull, flat on the sea */
export const foamGeo = (o: HullOpts, wide = 0.35) => {
  const N = 90, pos: number[] = [], idx: number[] = [];
  const P = (i: number, e: number): V3 => { const half = N / 2, s = i <= half ? 1 : -1, t = i <= half ? i / half : 2 - i / half, x = (t - 0.5) * o.len * (1 + (e * 2) / o.len), z = s * ((o.beam / 2) * plan(t, o) * 0.8 + e); return [x, 0, z]; };
  for (let i = 0; i <= N; i++) { const j = Math.sin(i * 12.9) * 0.5 + 0.5; pos.push(...P(i, -0.2), ...P(i, wide * (0.35 + 0.65 * j))); }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
