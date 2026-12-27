// The fleet, drawn short and chunky. Every ship: bow to +x, water line at y = 0, `deck(x)` = deck height for people.
import * as THREE from "three";
import { Kit, HullOpts, V3, deckAt, deckGeo, foamGeo, hull, sideZ } from "./kit";
import { glow, lit } from "./mats";
import { flag, planks } from "./paint";
import { NOINK } from "../../../templates/bridge/ink";

export type Ship = { o: THREE.Group; h: HullOpts; deck: (x: number) => number; side: (x: number, y: number) => number; chain?: THREE.Object3D; flags: THREE.Mesh[]; foam: THREE.Mesh };
const LAMP = "#ffc766";

const flagMesh = (kind: "spain" | "italy" | "jack" | "ensign", w: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.62, 10, 1).translate(w / 2, 0, 0), lit({ map: flag(kind) })); return m; };
export const waveFlag = (m: THREE.Mesh, t: number, seed = 0) => {
  const p = m.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, 0.16 * x * Math.sin(x * 2.6 - t * 6 + seed)); }
  p.needsUpdate = true; m.geometry.computeVertexNormals();
};
export const finish = (k: Kit, e: Kit | null, h: HullOpts, wood: string, flags: THREE.Mesh[] = [], chain?: THREE.Object3D): Ship => {
  const o = new THREE.Group(); o.add(k.mesh(lit({ colors: true })), new THREE.Mesh(deckGeo(h), lit({ map: planks(wood) })));
  if (e) o.add(e.mesh(glow()));
  for (const f of flags) o.add(f);
  if (chain) o.add(chain);
  const foam = new THREE.Mesh(foamGeo(h, h.len > 20 ? 0.55 : 0.32), new THREE.MeshBasicMaterial({ color: "#a9c8ee", transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); foam.position.y = 0.05; foam.layers.set(NOINK); o.add(foam);
  return { o, h, deck: (x) => deckAt(h, x), side: (x, y) => sideZ(h, x, y), chain, flags, foam };
};
export const windows = (k: Kit, e: Kit, x0: number, x1: number, y: number, z: number, n: number, lit01 = 1, w = 0.5, hgt = 0.55) => {
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; for (const s of [-1, 1]) { k.box(w + 0.16, hgt + 0.16, 0.08, "#6b5a4a", [x, y, s * z]); ((i * 7) % 5) / 5 < lit01 ? e.box(w, hgt, 0.12, LAMP, [x, y, s * z]) : k.box(w, hgt, 0.12, "#26305a", [x, y, s * z]); } }
};
export const ring = (k: Kit, x: number, y: number, z: number, side: number) => { k.torus(0.32, 0.09, "#f3efe4", [x, y, z + side * 0.06]); for (let a = 0; a < 4; a++) k.box(0.14, 0.2, 0.21, "#d0393a", [x + 0.32 * Math.cos((a * Math.PI) / 2 + 0.78), y + 0.32 * Math.sin((a * Math.PI) / 2 + 0.78), z + side * 0.06], [0, 0, (a * Math.PI) / 2 + 0.78]); };
/** oval links along a line, alternating by 90 degrees */
export const chainKit = (k: Kit, a: V3, b: V3, size: number, col = "#6d6a72") => {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), n = Math.max(2, Math.round(d.length() / (size * 1.45))), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(size * 0.5, size * 0.15, 8, 18); g.scale(0.78, 1.15, 1); g.rotateY((i % 2) * Math.PI / 2); g.applyQuaternion(q);
    const c = A.clone().addScaledVector(d, (i + 0.5) / n); k.add(g, col, [c.x, c.y, c.z]);
  }
};

export const LINER: HullOpts = { len: 48, beam: 9.4, deck: 4.4, draft: 2, sheer: 1.7, bulwark: 0.9, bow: 0.36, stern: 0.2, rake: 0.07, bands: [[0.33, "#a83a36"], [0.36, "#f0e9da"], [0.88, "#2b2c3f"], [0.925, "#f0e9da"], [1, "#2b2c3f"]] };
export const liner = (): Ship => {
  const k = new Kit(), e = new Kit(), h = LINER, W = "#f2ecdf", D = 4.4; hull(k, h);
  for (const x of [-17, -13.5, -10, -6.5, -3, 0.5, 4, 7.5]) for (const s of [-1, 1]) { const z = sideZ(h, x, 3.1); k.cyl(0.34, 0.34, 0.12, "#8b7a58", [x, 3.1, s * z], [Math.PI / 2, 0, 0]); e.cyl(0.24, 0.24, 0.16, LAMP, [x, 3.1, s * z], [Math.PI / 2, 0, 0]); }
  // midship house: three tiers, bridge, funnel
  k.box(17, 2.5, 7.4, W, [-1, D + 1.25, 0]); k.box(18, 0.18, 8.6, "#c9a273", [-1, D + 2.6, 0]); windows(k, e, -9, 7, D + 1.4, 3.72, 8, 0.7, 0.62, 0.7);
  k.box(12.5, 2.3, 6.2, W, [0, D + 3.85, 0]); k.box(13.8, 0.18, 7.6, "#c9a273", [0, D + 5.1, 0]); windows(k, e, -5.5, 5.8, D + 3.95, 3.12, 6, 0.6, 0.62, 0.7);
  k.box(4.4, 2.1, 7.4, W, [4, D + 6.2, 0]); k.box(5, 0.2, 8.2, "#8a5a3c", [4, D + 7.35, 0]); windows(k, e, 2.2, 5.8, D + 6.5, 3.72, 3, 1, 0.7, 0.7);
  for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) e.box(0.12, 0.75, 1, LAMP, [6.24, D + 6.5, z]);
  for (const s of [-1, 1]) { k.rail([[-10, D + 2.7, s * 4.2], [7.9, D + 2.7, s * 4.2]], 0.95, W); k.rail([[-6.8, D + 5.2, s * 3.7], [1.6, D + 5.2, s * 3.7]], 0.9, W); }
  k.cyl(1.45, 1.6, 5, "#e0a23c", [-3.2, D + 7.4, 0], [0, 0, 0.09], 24); k.cyl(1.5, 1.52, 1.3, "#23232f", [-3.5, D + 10.2, 0], [0, 0, 0.09], 24); k.cyl(1.56, 1.58, 0.45, "#f2ecdf", [-3.4, D + 9.1, 0], [0, 0, 0.09], 24);
  for (const x of [-1, 1.2]) for (const s of [-1, 1]) { k.cyl(0.22, 0.28, 1.5, "#e0a23c", [x, D + 5.8, s * 1.9]); k.ball(0.42, "#e0a23c", [x + 0.15, D + 6.7, s * 1.9]); }
  for (const x of [-7, -1.5]) for (const s of [-1, 1]) { k.ball(1, "#f7f3ea", [x, D + 6.05, s * 3.6], [1.9, 0.5, 0.62]); k.box(3.4, 0.1, 1.0, "#b5653f", [x, D + 6.4, s * 3.6]); for (const d of [-1.3, 1.3]) { k.bar([x + d, D + 5.1, s * 3.1], [x + d, D + 7.1, s * 3.2], 0.07, W); k.bar([x + d, D + 7.1, s * 3.2], [x + d, D + 6.9, s * 3.8], 0.07, W); } }
  // masts, derricks, hatches
  for (const x of [14, -15]) { k.cyl(0.17, 0.27, 13, "#c98f4a", [x, D + 6.6, 0]); k.box(0.2, 0.2, 5, "#c98f4a", [x, D + 8.5, 0]); for (const s of [-1, 1]) { k.bar([x, D + 1.4, s * 0.6], [x + (x > 0 ? -5.2 : 4.6), D + 6.4, s * 1.7], 0.11, "#c98f4a"); k.bar([x, D + 11.6, 0], [x + (x > 0 ? -5.2 : 4.6), D + 6.4, s * 1.7], 0.03, "#2a2233", 5); } k.bar([x, D + 12.6, 0], [x > 0 ? 24.5 : -23, D + 2.6, 0], 0.03, "#2a2233", 5); }
  k.bar([14, D + 12.6, 0], [-15, D + 12.6, 0], 0.03, "#2a2233", 5);
  for (const x of [10.4, 16.6, -12.2, -18]) { const y = deckAt(h, x); k.box(3.2, 0.75, 3.6, "#6b5548", [x, y + 0.35, 0]); k.box(3.4, 0.14, 3.8, "#8f9a86", [x, y + 0.78, 0]); }
  for (const s of [-1, 1]) { ring(k, -8.6, D + 1.4, s * 3.76, s); const z = sideZ(h, 20.6, 4.3); k.cyl(0.34, 0.34, 0.3, "#55525c", [20.6, 4.3, s * z], [Math.PI / 2, 0, 0]); }
  k.cyl(0.55, 0.6, 0.8, "#55525c", [20.4, deckAt(h, 20.4) + 0.4, 0], [Math.PI / 2, 0, 0]);
  k.bar([-23.6, 5.4, 0], [-24.4, 8.6, 0], 0.06, "#c98f4a"); const f = flagMesh("italy", 2.6); f.position.set(-24.2, 7.9, 0); f.rotation.y = Math.PI;
  const c = new Kit(), z = sideZ(h, 20.6, 4.3) + 0.25; chainKit(c, [20.6, 4.3, z], [23.4, -0.8, z + 1.6], 0.55); chainKit(c, [20.6, 4.3, -z], [23.4, -0.8, -z - 1.6], 0.55);
  return finish(k, e, h, "#b98a5a", [f], c.mesh(lit({ colors: true })));
};

type TugLook = { len: number; hull: string; band: string; cabin: string; funnel: string; ring: string; lamps: number };
const tug = (L: TugLook, chain = false): Ship => {
  const h: HullOpts = { len: L.len, beam: L.len * 0.31, deck: 1.35, draft: 0.9, sheer: 1.0, bulwark: 0.6, bow: 0.42, stern: 0.3, rake: 0.05, bands: [[0.36, "#a83a36"], [0.9, L.hull], [1, L.band]] };
  const k = new Kit(), e = new Kit(), D = 1.35; hull(k, h);
  k.box(L.len * 0.34, 1.9, 2.5, L.cabin, [-0.4, D + 0.95, 0]); k.box(L.len * 0.37, 0.14, 2.9, "#6b4a3a", [-0.4, D + 1.95, 0]);
  k.box(2.3, 1.75, 2.3, L.cabin, [1.0, D + 2.85, 0]); k.box(2.8, 0.16, 2.8, L.band, [1.0, D + 3.8, 0]);
  const P = L.lamps ? e : k, pc = L.lamps ? LAMP : "#26305a";
  for (const z of [-0.65, 0.65]) P.box(0.1, 0.75, 0.9, pc, [2.17, D + 3.05, z]);
  for (const s of [-1, 1]) { P.box(1.4, 0.75, 0.1, pc, [1.0, D + 3.05, s * 1.17]); for (const x of [-1.9, -0.4, 1.0]) { k.cyl(0.3, 0.3, 0.1, "#8b7a58", [x, D + 1.1, s * 1.26], [Math.PI / 2, 0, 0]); P.cyl(0.2, 0.2, 0.14, pc, [x, D + 1.1, s * 1.26], [Math.PI / 2, 0, 0]); } ring(k, 0.2, D + 2.55, s * 1.35, s); }
  k.cyl(0.55, 0.62, 2.9, L.funnel, [-1.7, D + 3.2, 0], [0, 0, 0.06], 20); k.cyl(0.6, 0.6, 0.5, "#23232f", [-1.8, D + 4.6, 0], [0, 0, 0.06], 20); k.cyl(0.61, 0.62, 0.35, L.ring, [-1.76, D + 3.9, 0], [0, 0, 0.06], 20);
  k.cyl(0.07, 0.1, 4, "#c98f4a", [0.2, D + 5.4, 0]); k.box(0.1, 0.1, 1.6, "#c98f4a", [0.2, D + 6.4, 0]);
  k.cyl(0.28, 0.34, 0.8, "#55525c", [-L.len * 0.36, D + 0.45, 0]); k.box(0.3, 0.2, 1.3, "#55525c", [-L.len * 0.36, D + 0.85, 0]);
  k.torus(0.55, 0.16, "#c9a273", [L.len * 0.27, deckAt(h, L.len * 0.27) + 0.16, 0.2], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = -L.len * 0.38 + i * L.len * 0.14, z = sideZ(h, x, D * 0.85); k.torus(0.36, 0.14, "#22202b", [x, D * 0.85, s * (z + 0.08)]); }
  k.torus(0.5, 0.2, "#22202b", [L.len * 0.52, deckAt(h, L.len * 0.48) - 0.1, 0], [0, Math.PI / 2, 0]);
  const c = new Kit(); if (chain) { const x = L.len * 0.42; chainKit(c, [x, 1.7, 0.7], [x + 1.6, -0.6, 1.5], 0.32); }
  return finish(k, L.lamps ? e : null, h, "#a87a50", [], chain ? c.mesh(lit({ colors: true })) : undefined);
};
export const vulcan = () => tug({ len: 17, hull: "#33364d", band: "#d9a441", cabin: "#d8c7a6", funnel: "#c8483f", ring: "#f2ecdf", lamps: 0 });
export const nuneaton = () => tug({ len: 13.5, hull: "#3d5a50", band: "#e8ddc4", cabin: "#c2b394", funnel: "#4f6d94", ring: "#f2ecdf", lamps: 0 });
export const likomba = () => tug({ len: 15, hull: "#5b606f", band: "#2b2c3f", cabin: "#efe6d2", funnel: "#2f3240", ring: "#c8483f", lamps: 1 }, true);

export const barge = (): Ship => {
  const h: HullOpts = { len: 14, beam: 5.2, deck: 1.0, draft: 0.8, sheer: 0.5, bulwark: 0.35, bow: 0.25, stern: 0.12, rake: 0.05, bands: [[0.4, "#a83a36"], [0.88, "#7a5a44"], [1, "#e0a23c"]] };
  const k = new Kit(), e = new Kit(); hull(k, h);
  k.box(3, 1.9, 3, "#b7c2a4", [-4.4, 1.95, 0]); k.box(3.5, 0.15, 3.5, "#8a4a3c", [-4.4, 2.95, 0]); for (const s of [-1, 1]) e.box(1, 0.7, 0.1, LAMP, [-4.4, 2.2, s * 1.52]); e.box(0.1, 0.7, 1.2, LAMP, [-2.88, 2.2, 0]);
  k.cyl(0.2, 0.22, 1.4, "#2f3240", [-5.2, 3.6, 0.8]);
  for (const [x, z, s, y] of [[0, -1, 1.2, 0], [1.4, 0.6, 1.35, 0], [0.1, 0.9, 1.0, 0], [0.4, -0.3, 0.9, 1.2], [3, -0.9, 1.1, 0]] as const) { k.box(s, s, s, "#b98a5a", [x, 1.05 + y + s / 2, z]); for (const d of [-0.5, 0.5]) k.box(s * 1.04, 0.12, s * 1.04, "#8a5f3c", [x, 1.05 + y + s / 2 + d * s * 0.8, z]); }
  return finish(k, e, h, "#a87a50");
};

/** HMS Violet, a Flower-class corvette */
export const VIOLET: HullOpts = { len: 31, beam: 6.6, deck: 2.6, draft: 1.4, sheer: 1.9, bulwark: 0.7, bow: 0.4, stern: 0.22, rake: 0.08, bands: [[0.33, "#a83a36"], [0.37, "#2b2c3f"], [1, "#93a3b4"]] };
export const violet = (): Ship => {
  const h = VIOLET, k = new Kit(), D = 2.6, A = "#a9b7c5", B = "#7f90a2"; hull(k, h);
  k.box(11, 2.1, 4.4, A, [-1.6, D + 1.05, 0]); k.box(11.6, 0.15, 5, B, [-1.6, D + 2.15, 0]); k.box(4, 2.2, 4, A, [2.4, D + 3.3, 0]); k.box(4.6, 0.15, 5.6, B, [2.4, D + 4.4, 0]);
  k.rail([[0.2, D + 4.45, 2.7], [4.6, D + 4.45, 2.7], [4.6, D + 4.45, -2.7], [0.2, D + 4.45, -2.7]], 1.0, "#e6ebee");
  for (const z of [-1.2, 0, 1.2]) k.box(0.1, 0.7, 0.8, "#26305a", [4.42, D + 3.6, z]); for (const s of [-1, 1]) for (const x of [-6, -4, -2, 0]) { k.cyl(0.3, 0.3, 0.1, "#e6ebee", [x, D + 1.2, s * 2.22], [Math.PI / 2, 0, 0]); k.cyl(0.2, 0.2, 0.14, "#26305a", [x, D + 1.2, s * 2.22], [Math.PI / 2, 0, 0]); }
  k.cyl(0.85, 0.95, 4.2, A, [-3, D + 4, 0], [0, 0, 0.08], 22); k.cyl(0.9, 0.9, 0.6, "#2b2c3f", [-3.2, D + 6, 0], [0, 0, 0.08], 22);
  k.cyl(0.1, 0.17, 8.5, A, [0.2, D + 6.4, 0]); k.box(0.12, 0.12, 3, A, [0.2, D + 8.6, 0]); k.cyl(0.6, 0.45, 0.8, A, [0.2, D + 7.2, 0]);
  const gy = deckAt(h, 9.4); k.cyl(1.4, 1.5, 0.7, B, [9.4, gy + 0.35, 0], [0, 0, 0], 22); k.box(1.5, 1.3, 1.9, A, [9.2, gy + 1.3, 0]); k.bar([9.8, gy + 1.45, 0], [13.2, gy + 2.1, 0], 0.15, "#5b6775", 12);
  for (const x of [-9.5, -11.3]) for (const z of [-1.3, 0, 1.3]) k.cyl(0.36, 0.36, 0.9, "#4d5866", [x, D + 0.6, z], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { k.rail([[-13.6, D + 0.5, s * 2.6], [-7.6, D + 0.4, s * 3.1]], 0.8, "#e6ebee"); ring(k, -5, D + 1.3, s * 2.3, s); }
  k.bar([-14.6, D + 0.6, 0], [-15.2, D + 4.4, 0], 0.06, "#e6ebee"); const f = flagMesh("ensign", 2.8); f.position.set(-15.1, D + 3.6, 0); f.rotation.y = Math.PI;
  return finish(k, null, h, "#9aa3a6", [f]);
};

/** folding kayak for two; the cockpits sit at x = 0.75 and x = -0.75 */
export const kayak = (): THREE.Group => {
  const k = new Kit(), o = new THREE.Group();
  k.ball(1, "#6d7348", [0, 0.1, 0], [2.7, 0.3, 0.46]); k.ball(1, "#4d5236", [0, 0.06, 0], [2.74, 0.16, 0.5]);
  for (const x of [0.75, -0.75]) { k.torus(0.42, 0.06, "#33341f", [x, 0.36, 0], [Math.PI / 2, 0, 0], [1.1, 1, 0.75]); k.cyl(0.38, 0.38, 0.04, "#23212c", [x, 0.36, 0]); }
  o.add(k.mesh(lit({ colors: true }))); return o;
};

/** rope or cable between two moving points, rebuilt each frame */
export class Rope {
  o: THREE.InstancedMesh; private n: number;
  constructor(r = 0.06, col = "#c9b48a", n = 16) { this.n = n; const g = new THREE.CylinderGeometry(r, r, 1, 6), c = new THREE.Color(col), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); this.o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), n); this.o.frustumCulled = false; this.o.layers.set(NOINK); }
  set(a: V3, b: V3, sag: number) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = (t: number) => { const p = A.clone().lerp(B, t); p.y -= sag * 4 * t * (1 - t); return p; };
    for (let i = 0; i < this.n; i++) { const p = P(i / this.n), r = P((i + 1) / this.n), d = r.clone().sub(p), L = d.length() || 1e-3; q.setFromUnitVectors(up, d.divideScalar(L)); m.compose(p.add(r).multiplyScalar(0.5), q, new THREE.Vector3(1, L * 1.04, 1)); this.o.setMatrixAt(i, m); }
    this.o.instanceMatrix.needsUpdate = true;
  }
}
export { flagMesh };
