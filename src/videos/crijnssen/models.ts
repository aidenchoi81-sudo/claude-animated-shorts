// Ships, planes, islands and rooms for the island ship. Ships: bow to +x, waterline at y = 0. All drawn short and chunky.
import * as THREE from "three";
import { Kit, type HullOpts, type V3, deckAt, deckGeo, foamGeo, hull, sideZ } from "../postmaster/kit";
import { glow, lit } from "../postmaster/mats";
import { beamTex, panel, planks, radial, seeded, stones, tex } from "../postmaster/paint";
import { leafGeo, palm, plane } from "../postmaster/sets";
import { ring, windows } from "../postmaster/ships";
import { NOINK } from "../../../templates/bridge/ink";
import { leafMat, paintMat, soft } from "./mats";
import { art } from "./art";
import land from "./land.json";

const M = () => lit({ colors: true });
let leafM: THREE.ShaderMaterial | null = null; const G1 = () => (leafM ??= leafMat());
const noink = <T extends THREE.Object3D>(o: T) => { o.layers.set(NOINK); return o; };
const group = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); return g; };
const GREENS = ["#2f7a48", "#3f8f4c", "#2a6446", "#5a9a45", "#3a7d4a", "#6fa544"];

// ---------------- greenery ----------------
/** a lumpy ball of leaves */
const bush = (R: number, seed: number, nx = 16, ny = 11) => { const g = new THREE.SphereGeometry(R, nx, ny), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().divideScalar(R), k = 1 + 0.09 * Math.sin(n.x * 5.1 + seed) * Math.sin(n.y * 4.3 + seed * 2) + 0.07 * Math.sin(n.z * 7 + n.x * 6 + seed * 3); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); return g; };
const frond = (k: Kit, at: V3, yaw: number, s: number, i: number, tilt = 0) => k.add(leafGeo, GREENS[i % 4], at, [0, yaw, tilt], [s, s, s]);
/** the pieces the crew ties on: 0-2 leaf heaps, 3-4 leaves hanging over the side, 5 palm top, 6 small tree */
const clumpGeos = () => Array.from({ length: 7 }, (_, n) => {
  const k = new Kit(), r = seeded(n * 91 + 5), ball = (R: number, at: V3, sc: V3) => k.add(bush(R, r() * 50), GREENS[Math.floor(r() * 6)], at, [0, 0, 0], sc);
  if (n < 3) { for (let i = 0; i < 6; i++) ball(0.5 + 0.35 * r(), [(r() - 0.5) * 1.7, 0.25 + 0.55 * r(), (r() - 0.5) * 1.4], [1.1, 0.8, 1]); for (let i = 0; i < 6; i++) frond(k, [0, 0.55 + 0.3 * r(), 0], (i / 6) * 6.28 + r(), 0.5 + 0.22 * r(), i, 0.35 * r()); }
  else if (n < 5) { for (let i = 0; i < 9; i++) ball(0.42 + 0.3 * r(), [(r() - 0.5) * 1.9, 0.5 - 2.5 * (i / 9) - 0.3 * r(), 0.08 + 0.2 * r()], [1.05, 0.95, 0.55]); for (let i = 0; i < 4; i++) frond(k, [(i - 1.5) * 0.5, 0.35 - 0.9 * r(), 0.2], -1.57 + (r() - 0.5) * 0.9, 0.62, i, -0.5); }
  else if (n === 5) palm(k, 0, 0, 0, 2.6, 7);
  else { k.cyl(0.13, 0.2, 2.2, "#7a5c44", [0, 1.1, 0]); for (let i = 0; i < 7; i++) ball(0.65 + 0.4 * r(), [(r() - 0.5) * 1.8, 2.2 + 1.1 * r(), (r() - 0.5) * 1.6], [1.1, 0.8, 1]); }
  return k.mesh(n === 5 ? M() : G1());
});
let clumps: THREE.Mesh[] | null = null;
const clump = (n: number) => { const m = (clumps ??= clumpGeos())[n]; return new THREE.Mesh(m.geometry, m.material); };

// ---------------- the minesweeper ----------------
export const SW: HullOpts = { len: 31, beam: 6.2, deck: 2.3, draft: 1.3, sheer: 1.7, bulwark: 0.65, bow: 0.4, stern: 0.22, rake: 0.08, bands: [[0.36, "#a83a36"], [0.4, "#2b2c3f"], [1, "#94a5b5"]] };
export const swDeck = (x: number) => deckAt(SW, x);
export type Boat = { o: THREE.Group; flag?: THREE.Mesh; mats: THREE.ShaderMaterial[]; green: { m: THREE.Mesh; at: number; s: number }[]; foam: THREE.Mesh; bow: THREE.Mesh; dinghy?: THREE.Object3D };
const foamOf = (h: HullOpts) => { const f = noink(new THREE.Mesh(foamGeo(h, 0.5), soft(null, { color: "#dff2ff", opacity: 0.6 }))); f.position.y = 0.05; return f; };
/** white V behind and beside a moving hull, flat on the water; bow at x = 0, running to -x */
const wakeMesh = () => { const m = noink(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), soft(art.wake()))); m.position.y = 0.06; return m; };
let swGeo: { hull: THREE.Mesh; deck: THREE.BufferGeometry; boat: THREE.Mesh } | null = null;
const swParts = () => {
  const h = SW, k = new Kit(), D = 2.3, A = "#a9b9c6", B = "#7f92a3", W = "#dfe6ea"; hull(k, h);
  k.box(10.5, 2, 4.1, A, [-1.7, D + 1, 0]); k.box(11.1, 0.15, 4.8, B, [-1.7, D + 2.05, 0]);
  k.box(4, 2.1, 4, A, [2.3, D + 3.15, 0]); k.box(4.7, 0.15, 5.6, B, [2.3, D + 4.25, 0]); k.box(2.2, 1.3, 2.6, A, [1.9, D + 4.95, 0]);
  k.rail([[0.1, D + 4.3, 2.7], [4.6, D + 4.3, 2.7], [4.6, D + 4.3, -2.7], [0.1, D + 4.3, -2.7]], 0.95, W); k.box(0.1, 0.8, 5.4, A, [4.62, D + 4.7, 0]);
  for (const z of [-1.25, 0, 1.25]) k.box(0.1, 0.75, 0.85, "#1c2340", [4.33, D + 3.4, z]);
  for (const s of [-1, 1]) for (const x of [1.4, 3.1]) k.box(0.9, 0.7, 0.1, "#1c2340", [x, D + 3.4, s * 2.02]);
  for (const s of [-1, 1]) for (const x of [-6, -4.2, -2.4, -0.6, 1.2, 3]) { k.cyl(0.32, 0.32, 0.1, W, [x, D + 1.15, s * 2.07], [Math.PI / 2, 0, 0]); k.cyl(0.21, 0.21, 0.14, "#1c2340", [x, D + 1.15, s * 2.07], [Math.PI / 2, 0, 0]); }
  for (const x of [-9, -5, -1, 3, 7]) for (const s of [-1, 1]) { const z = sideZ(h, x, 1.5); k.cyl(0.26, 0.26, 0.12, "#1c2340", [x, 1.5, s * z], [Math.PI / 2, 0, 0], 12); }
  k.cyl(0.85, 0.95, 3.8, A, [-3.2, D + 3.7, 0], [0, 0, 0.08], 22); k.cyl(0.9, 0.9, 0.6, "#23232f", [-3.36, D + 5.6, 0], [0, 0, 0.08], 22); k.cyl(0.12, 0.14, 3, W, [-2.2, D + 3.5, 0.5]);
  k.cyl(0.1, 0.17, 8.2, A, [0.2, D + 6, 0]); k.box(0.12, 0.12, 3, A, [0.2, D + 8.4, 0]); k.cyl(0.6, 0.45, 0.8, A, [0.2, D + 6.9, 0]); for (const s of [-1, 1]) k.bar([0.2, D + 9.6, 0], [-7, D + 2.1, s * 2], 0.025, "#2a2233", 5); k.bar([0.2, D + 9.8, 0], [14.2, deckAt(h, 14) + 0.8, 0], 0.025, "#2a2233", 5);
  // three-inch gun with a shield
  const gy = deckAt(h, 9); k.cyl(1.15, 1.3, 0.5, B, [9, gy + 0.25, 0], [0, 0, 0], 20); k.cyl(0.4, 0.6, 0.8, "#5b6775", [9, gy + 0.8, 0]); k.box(0.14, 1.5, 2.1, A, [9.6, gy + 1.4, 0], [0, 0, 0.18]); k.bar([8.4, gy + 1.35, 0], [12.4, gy + 2.0, 0], 0.13, "#4d5866", 12); k.box(1, 0.5, 0.5, "#5b6775", [8.7, gy + 1.35, 0]);
  // small guns pointing at the sky
  for (const [x, y] of [[-6, D + 2.1], [-12.4, deckAt(h, -12.4)]] as const) { k.cyl(0.25, 0.45, 0.9, "#4d5866", [x, y + 0.45, 0]); for (const s of [-1, 1]) k.bar([x, y + 0.95, s * 0.16], [x - 1, y + 2.6, s * 0.16], 0.06, "#3a4250", 8); }
  // sweeping gear: winch, floats, davits
  k.cyl(0.55, 0.55, 2, "#55525c", [-8.6, deckAt(h, -8.6) + 0.7, 0], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { k.cyl(0.8, 0.8, 0.14, B, [-8.6, deckAt(h, -8.6) + 0.7, s * 1.05], [Math.PI / 2, 0, 0], 20);
    const y = deckAt(h, -11) + 0.5; k.add(new THREE.CapsuleGeometry(0.34, 1.7, 6, 12), "#c8483f", [-10.6, y, s * 1.7], [0, 0, Math.PI / 2]); k.box(0.5, 0.5, 0.06, "#e8c45a", [-11.7, y + 0.2, s * 1.7]);
    k.bar([-14, deckAt(h, -14), s * 1.6], [-14, deckAt(h, -14) + 2, s * 1.7], 0.09, W); k.bar([-14, deckAt(h, -14) + 2, s * 1.7], [-15.3, deckAt(h, -14) + 2.4, s * 1.8], 0.09, W); }
  ring(k, 0, D + 1.2, 2.1, 1); ring(k, 0, D + 1.2, -2.1, -1); k.cyl(0.3, 0.34, 0.6, "#55525c", [12, deckAt(h, 12) + 0.3, 0]);
  const b = new Kit(); for (const s of [-1, 1]) { b.ball(1, "#efe9da", [-4.6, D + 2.75, s * 2.1], [1.7, 0.5, 0.6]); b.box(3, 0.09, 0.95, "#b5653f", [-4.6, D + 3.08, s * 2.1]); }
  return { hull: k.mesh(M()), deck: deckGeo(h), boat: b.mesh(M()) };
};
/** `green` pieces grow in by their `at` value (0..1), so a cover value of 0.3 is a badly hidden ship and 1 an island */
export const sweeper = (seed = 1): Boat => {
  const p = (swGeo ??= swParts()), r = seeded(seed * 57 + 11), D = 2.3, paint = paintMat(), green: Boat["green"] = [];
  const o = group(new THREE.Mesh(p.hull.geometry, paint), new THREE.Mesh(p.deck, lit({ map: planks("#b08a62") })), new THREE.Mesh(p.boat.geometry, paint));
  const add = (n: number, x: number, y: number, z: number, s: number, yaw = r() * 6.28) => { const m = clump(n); m.position.set(x, y, z); m.rotation.y = yaw; o.add(m); green.push({ m, at: 0.06 + 0.9 * r(), s }); };
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const x = -14 + i * 1.75, y = deckAt(SW, x) + 0.12; add(3 + (i % 2), x, y, s * sideZ(SW, x, y - 0.6), 1.12 + 0.2 * r(), s > 0 ? 0 : Math.PI); }
  for (const s of [-1, 1]) { add(3, 14.6, 3.9, s * 0.75, 1.15, s > 0 ? 0.35 : Math.PI - 0.35); add(4, 15.9, 4.1, s * 0.35, 1, s > 0 ? 0.5 : Math.PI - 0.5); } add(0, 16.2, 4.2, 0, 0.8); add(3, -15.4, 2.9, 0, 1.2, -Math.PI / 2); add(4, -15.3, 2.9, 1.2, 1.1, -1.2); add(4, -15.3, 2.9, -1.2, 1.1, -1.9);
  for (const [x, z] of [[-14, 0], [-12, 1.4], [-10.6, -1.2], [-8.6, 0.9], [-7.3, -1.4], [6.4, 1.5], [6.6, -1.5], [8.6, 0.6], [10.2, -0.6], [11.4, 0.5], [13, 0]] as const) add(Math.floor(r() * 3), x, deckAt(SW, x), z, 1.1 + 0.4 * r());
  for (const [x, z] of [[-6.4, 1], [-5, -0.6], [-1.6, 1.3], [-1.4, -1.4], [-4.2, 1.8], [-3.6, -1.8]] as const) add(Math.floor(r() * 3), x, D + 2.1, z, 1.25);
  for (const [x, z] of [[1.2, 1.9], [1.2, -1.9], [3.9, 1.6], [3.9, -1.6], [2, 0]] as const) add(Math.floor(r() * 3), x, D + 4.4, z, 1.1);
  add(5, -11.2, deckAt(SW, -11), 0.4, 1.35); add(5, 6.4, deckAt(SW, 6.4), 0, 1.45); add(5, -6.6, D + 2.1, 0.2, 1.0); add(6, 11.6, deckAt(SW, 11.6), 0, 1.1); add(6, 1.6, D + 4.4, 0, 1.15); add(6, -8.8, deckAt(SW, -8.8), -0.4, 1.35); add(2, -3.3, D + 5.4, 0, 1.15); add(2, 0.2, D + 6.7, 0, 1); add(5, 0.2, D + 8.2, 0, 0.8);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7, 10, 1).translate(1.3, 0, 0), lit({ map: art.flag("dutch") })); flag.position.set(-15.4, D + 4.2, 0); flag.rotation.y = Math.PI;
  const pole = new Kit(); pole.bar([-15.1, D + 1.4, 0], [-15.45, D + 5.2, 0], 0.06, "#efe6d6"); const pm = pole.mesh(M()); flag.add(pm); pm.position.set(-15.4, -D - 4.2, 0); pm.rotation.y = Math.PI;
  const foam = foamOf(SW), bow = wakeMesh(); o.add(flag, foam, bow);
  return { o, flag, mats: [paint], green, foam, bow };
};

// ---------------- other ships ----------------
const WAR = (len: number, beam: number, col: string): HullOpts => ({ len, beam, deck: 2.6, draft: 1.4, sheer: 1.8, bulwark: 0.4, bow: 0.42, stern: 0.2, rake: 0.09, bands: [[0.34, "#a83a36"], [0.38, "#23232f"], [1, col]] });
export type WarKind = "arashio" | "dutch" | "british" | "american" | "australian";
export const warship = (kind: WarKind): Boat => {
  const jp = kind === "arashio", big = kind === "dutch", col = jp ? "#6b7480" : { dutch: "#9aa9b6", british: "#a8b0b0", american: "#8fa0b8", australian: "#a5aea0" }[kind], h = WAR(jp ? 42 : big ? 44 : 36, jp ? 5.2 : 6.4, col), k = new Kit(), D = 2.6, s0 = h.len / 42, dk = "#4d5866", lt = new THREE.Color(col).multiplyScalar(1.12), A = "#" + lt.getHexString(); hull(k, h);
  const X = (x: number) => x * s0;
  k.box(X(20), 1.7, 3.6, A, [X(-2), D + 0.85, 0]); k.box(X(4.6), 2.6, 3.4, A, [X(6), D + 3, 0]); k.box(X(3.4), 1.6, 2.8, A, [X(5.6), D + 5, 0]); k.box(X(4.2), 0.16, 4.2, dk, [X(5.8), D + 4.3, 0]); k.box(X(3.8), 0.16, 3.4, dk, [X(5.6), D + 5.9, 0]);
  for (const z of [-0.9, 0, 0.9]) k.box(0.1, 0.55, 0.65, "#1c2340", [X(7.32), D + 5.1, z]);
  for (const [x, y] of [[13.4, 0], ...(big ? [[10.6, 1.2]] : []), [-13, 0], [-9.6, 1.3]] as [number, number][]) { const f = x > 0 ? 1 : -1, yy = deckAt(h, X(x)) + y; k.cyl(1.3, 1.4, 0.5 + y, dk, [X(x), yy - y / 2 + 0.2, 0], [0, 0, 0], 20); k.box(2.4, 1.3, 2.2, A, [X(x), yy + 1, 0]); for (const z of [-0.45, 0.45]) k.bar([X(x) + f * 1.2, yy + 1.1, z], [X(x) + f * 4, yy + 1.5, z], 0.13, dk, 10); }
  for (const x of jp ? [1.6, -3.6] : [0.8, -4]) { k.cyl(0.95, 1.1, 3.6, A, [X(x), D + 3.3, 0], [0, 0, jp ? 0.22 : 0.1], 20); k.cyl(1, 1, 0.6, "#23232f", [X(x) - (jp ? 0.45 : 0.2), D + 5.1, 0], [0, 0, jp ? 0.22 : 0.1], 20); if (jp) k.cyl(1.06, 1.08, 0.3, "#efe9da", [X(x) - 0.25, D + 4.2, 0], [0, 0, 0.22], 20); }
  k.cyl(0.1, 0.18, 8.6, A, [X(3), D + 7, 0]); k.box(0.12, 0.12, 3.4, A, [X(3), D + 9.4, 0]); k.cyl(0.08, 0.14, 5, A, [X(-7), D + 4.2, 0]); k.box(X(2.6), 0.8, 1.2, dk, [X(-0.9), D + 2.1, 0]); k.box(X(2.6), 0.8, 1.2, dk, [X(-6.4), D + 2.1, 0]);
  k.cyl(0.55, 0.55, 0.5, "#dfe6ea", [X(4.2), D + 6.6, 0], [0, 0, Math.PI / 2]);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9, 10, 1).translate(1.5, 0, 0), lit({ map: art.flag(jp ? "japan" : kind) })); flag.position.set(-h.len / 2 - 0.2, D + 4, 0); flag.rotation.y = Math.PI; k.bar([-h.len / 2 + 0.3, D + 1, 0], [-h.len / 2 - 0.2, D + 5.1, 0], 0.07, "#efe6d6");
  const foam = foamOf(h), bow = wakeMesh(), mat = M(); return { o: group(new THREE.Mesh(k.mesh(mat).geometry, mat), new THREE.Mesh(deckGeo(h), lit({ map: planks("#9a9490") })), flag, foam, bow), flag, mats: [mat], green: [], foam, bow };
};
/** the ship's little rowing boat, about 5 m */
export const dinghy = () => { const k = new Kit(), h: HullOpts = { len: 5.6, beam: 1.9, deck: 0.35, draft: 0.4, sheer: 0.35, bulwark: 0.3, bow: 0.45, stern: 0.2, rake: 0.05, bands: [[0.75, "#efe9da"], [1, "#b5653f"]] }; hull(k, h); for (const x of [-1.5, 0, 1.4]) k.box(0.4, 0.08, 1.6, "#b98a5a", [x, 0.5, 0]); return group(k.mesh(M()), new THREE.Mesh(deckGeo(h, 0.25), lit({ map: planks("#a87a50") })), foamOf(h)); };
export const cargo = () => { const h: HullOpts = { len: 34, beam: 7.4, deck: 3, draft: 1.5, sheer: 1.3, bulwark: 0.7, bow: 0.34, stern: 0.2, rake: 0.05, bands: [[0.36, "#a83a36"], [0.92, "#33364d"], [1, "#e8ddc4"]] }, k = new Kit(), D = 3; hull(k, h); k.box(8, 2.4, 5, "#efe6d2", [-1, D + 1.2, 0]); k.box(5, 2.2, 5.4, "#efe6d2", [0, D + 3.5, 0]); k.box(5.6, 0.2, 6, "#6b4a3a", [0, D + 4.7, 0]); k.cyl(1, 1.1, 4, "#c8843f", [-3, D + 4.4, 0], [0, 0, 0.06], 20); k.cyl(1.05, 1.05, 0.8, "#23232f", [-3.1, D + 6.4, 0], [0, 0, 0.06], 20);
  for (const x of [9, -10]) { k.cyl(0.14, 0.22, 9, "#c98f4a", [x, D + 4.5, 0]); for (const s of [-1, 1]) k.bar([x, D + 1, 0], [x + s * 4, D + 6, 0.6 * s], 0.1, "#c98f4a"); k.box(3, 0.7, 3.4, "#6b5548", [x + 3, D + 0.6, 0]); }
  const foam = foamOf(h), bow = wakeMesh(), mat = M(); return { o: group(new THREE.Mesh(k.mesh(mat).geometry, mat), new THREE.Mesh(deckGeo(h), lit({ map: planks("#b98a5a") })), foam, bow), mats: [mat], green: [], foam, bow } as Boat; };

// ---------------- aircraft ----------------
export type Plane = { o: THREE.Group; prop: THREE.Object3D };
/** Japanese floatplane: nose to +x */
export const floatplane = (): Plane => {
  const k = new Kit(), G = "#66785a", L = "#c3c8b8", K = "#23232f", R = "#d0282e";
  const body = new THREE.LatheGeometry([[0.05, -5], [0.32, -4.6], [0.55, -3], [0.85, -0.6], [0.95, 1.4], [0.9, 2.8], [0.75, 3.3]].map(([x, y]) => new THREE.Vector2(x, y)), 18); body.rotateZ(-Math.PI / 2); k.add(body, G); k.cyl(0.82, 0.9, 1.1, K, [3.4, 0, 0], [0, 0, -Math.PI / 2], 18); k.ball(0.35, "#c8483f", [4.1, 0, 0], [1.3, 1, 1]);
  const wing = (span: number, c0: number, c1: number) => { const s = new THREE.Shape(); s.moveTo(c0 / 2, 0); s.lineTo(c1 / 2, span * 0.86); s.quadraticCurveTo(c1 / 2 - 0.2, span, 0, span); s.quadraticCurveTo(-c1 / 2, span, -c1 / 2, span * 0.86); s.lineTo(-c0 / 2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g; };
  for (const s of [-1, 1]) { const w = wing(6.6, 2.4, 1.5); if (s < 0) w.scale(1, 1, -1); k.add(w, G, [0.9, -0.25, 0], [s * -0.08, 0, 0]); const t = wing(2.3, 1.2, 0.8); if (s < 0) t.scale(1, 1, -1); k.add(t, G, [-4.2, 0.25, 0]);
    for (const y of [0.22, -0.0]) k.cyl(0.82, 0.82, 0.05, R, [0.9, -0.12 + (y > 0.1 ? 0.28 : 0) + 0.0, s * 4.4], [s * -0.08, 0, 0], 24); k.cyl(0.52, 0.52, 0.06, R, [-1.9, 0.1, s * 0.7], [Math.PI / 2, 0, s * -0.12], 24);
    k.add(new THREE.CapsuleGeometry(0.42, 5, 8, 14), L, [1, -2.3, s * 2.1], [0, 0, Math.PI / 2]); for (const x of [-0.4, 2]) k.bar([x, -0.4, s * 1.6], [x + 0.2, -2.1, s * 2.1], 0.09, L); }
  k.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0.6, 0), new THREE.Vector2(-0.7, 0), new THREE.Vector2(-0.9, 1.7), new THREE.Vector2(-0.3, 1.8)]), { depth: 0.14, bevelEnabled: false }), G, [-4.2, 0.2, -0.07]);
  k.ball(1, "#9fd0ee", [0, 0.85, 0], [2.1, 0.55, 0.55]); for (const x of [-1, 0, 1]) k.torus(0.56, 0.05, G, [x, 0.85, 0], [0, Math.PI / 2, 0]);
  const p = new Kit(); for (let i = 0; i < 3; i++) p.box(0.08, 3.2, 0.26, K, [4.05, 0, 0], [(i * Math.PI * 2) / 3, 0, 0]); const prop = p.mesh(M()); prop.geometry.computeBoundingSphere();
  return { o: group(k.mesh(M()), prop), prop };
};
/** a jumbo jet for the size comparison; nose to +x, 70 m long at the ship's scale */
export const jumbo = () => { const k = new Kit(), W = "#f4f1ea", len = 39; const b = new THREE.LatheGeometry([[0.05, -19], [0.8, -17], [1.7, -10], [2, -4], [2, 12], [1.6, 17], [0.8, 19.2], [0.05, 19.8]].map(([x, y]) => new THREE.Vector2(x, y)), 24); b.rotateZ(-Math.PI / 2); k.add(b, W); k.ball(1, W, [11, 1.35, 0], [6.4, 1.6, 1.5]);
  for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(4.5, 0), new THREE.Vector2(-3.5, 0), new THREE.Vector2(-9, 17), new THREE.Vector2(-6.6, 17)]), { depth: 0.35, bevelEnabled: false }); g.rotateX(Math.PI / 2); if (s < 0) g.scale(1, 1, -1); k.add(g, "#c9d2da", [2, -0.7, s * 1.2], [s * -0.1, 0, 0]);
    const t = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(1.8, 0), new THREE.Vector2(-1.8, 0), new THREE.Vector2(-3.8, 6), new THREE.Vector2(-2.4, 6)]), { depth: 0.25, bevelEnabled: false }); t.rotateX(Math.PI / 2); if (s < 0) t.scale(1, 1, -1); k.add(t, "#c9d2da", [-16, 0.6, s * 0.5]);
    for (const [x, z] of [[2.2, 5.6], [-1.6, 10.2]] as const) { k.cyl(0.85, 0.7, 2.8, "#3a5f8a", [x, -1.9, s * z], [0, 0, -Math.PI / 2], 16); k.cyl(0.7, 0.7, 0.1, "#23232f", [x + 1.42, -1.9, s * z], [0, 0, -Math.PI / 2], 16); }
    for (let i = 0; i < 26; i++) k.box(0.4, 0.5, 0.06, "#26305a", [-12 + i * 1, 0.55, s * 1.97]); k.box(25, 0.28, 0.06, "#c8483f", [-0.5, -0.35, s * 2]); }
  k.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(2.6, 0), new THREE.Vector2(-2.4, 0), new THREE.Vector2(-4.6, 6.4), new THREE.Vector2(-2.4, 6.4)]), { depth: 0.3, bevelEnabled: false }), "#c8483f", [-15.6, 1, -0.15]); k.box(0.1, 0.7, 1.7, "#26305a", [17.6, 0.75, 0], [0, 0, 0.5]); void len; return group(k.mesh(M())); };

// ---------------- islands and coasts ----------------
const crownBall = (k: Kit, r: () => number, x: number, y: number, z: number, R: number, C = GREENS) => k.add(bush(R, r() * 50, 12, 8), C[Math.floor(r() * Math.min(5, C.length))], [x, y, z], [0, r() * 3, 0], [1.15, 0.8, 1]);
/** a small island, about 2R across, with a beach, rocks, jungle and palms */
export const islet = (seed: number, R: number, H: number, palms: number) => {
  const k = new Kit(), g = new Kit(), r = seeded(seed * 131 + 3), blob = (s: number) => { const sh = new THREE.CylinderGeometry(s * 0.93, s * 1.08, 1, 26); const p = sh.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.1 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 5 + seed * 2); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q * 0.75); } sh.computeVertexNormals(); return sh; };
  k.add(blob(R), "#e8cf9a", [0, 0.1, 0], [0, 0, 0], [1, 1.1, 1]); g.add(blob(R * 0.8), "#4f9a4c", [0, 0.7, 0]);
  for (let i = 0; i < 9 + R * 1.6; i++) { const a = r() * 6.28, d = R * 0.62 * Math.sqrt(r()), y = H * (1 - (d / (R * 0.7)) ** 2) * 0.62; crownBall(g, r, Math.cos(a) * d, 1 + y, Math.sin(a) * d * 0.72, (0.16 + 0.12 * r()) * R + 0.4); }
  g.add(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, 0, 1.57), "#2f6b48", [0, 0.6, 0], [0, 0, 0], [R * 0.68, H * 0.7, R * 0.5]);
  for (let i = 0; i < palms; i++) { const a = (i / palms) * 6.28 + r(), d = R * 0.72; palm(g, Math.cos(a) * d, 0.9, Math.sin(a) * d * 0.72, 4 + 2.6 * r(), seed * 10 + i); }
  for (let i = 0; i < 7; i++) { const a = r() * 6.28; k.ball(0.4 + 0.5 * r(), "#8f8a84", [Math.cos(a) * R * 1.0, 0.25, Math.sin(a) * R * 0.76], [1.2, 0.8, 1]); }
  return group(k.mesh(M()), g.mesh(G1()));
};
/** long jungle shore: beach edge near z = 0, hills behind it (z < 0) */
export const coast = (seed: number, tone = 0) => {
  const k = new Kit(), g = new Kit(), r = seeded(seed * 77 + 9), G = tone ? ["#8a9a52", "#a3a05a", "#6f8f4c"] : GREENS, W = 150;
  const sh = new THREE.PlaneGeometry(W * 2, 16, 60, 6).rotateX(-Math.PI / 2), p = sh.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = 2.2 * Math.sin(x * 0.07 + seed) + 1.3 * Math.sin(x * 0.19); p.setY(i, 1.7 * (1 - THREE.MathUtils.smoothstep(z + e, -4, 6.4)) - 0.35); p.setZ(i, z + e * 0.5); } sh.computeVertexNormals(); k.add(sh, "#ecd3a0", [0, 0, -6]);
  g.box(W * 2, 3, 40, "#3f7f46", [0, 0.2, -33]);
  for (let i = 0; i < 9; i++) g.add(new THREE.SphereGeometry(1, 26, 12, 0, 6.29, 0, 1.57), tone ? "#7f8f50" : i % 2 ? "#2f6b48" : "#2a5f4a", [-W + i * 38 + 10 * r(), 0, -46 - 18 * r()], [0, 0, 0], [30 + 14 * r(), (tone ? 9 : 20) + 14 * r(), 22]);
  for (let i = 0; i < 230; i++) { const x = -W + 2 * W * r(), u = r(), z = -13 - 40 * u; crownBall(g, r, x, 1.8 + u * (tone ? 7 : 17) + 2 * r(), z, 1.7 + 2.4 * r(), G); }
  for (let i = 0; i < 34; i++) palm(g, -W + (i + r()) * 8.8, 1, -8.5 - 3.5 * r(), 5.5 + 3.5 * r(), seed * 40 + i);
  for (let i = 0; i < 26; i++) k.ball(0.4 + 0.8 * r(), "#8f8a84", [-W + 2 * W * r(), 0.3, -1 - 4 * r()], [1.3, 0.8, 1]);
  return group(k.mesh(M()), g.mesh(G1()));
};
export const volcano = () => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(new THREE.Vector2(10 + 150 * (1 - t) ** 1.8, 78 * t)); } p.push(new THREE.Vector2(6, 74)); const g = new THREE.LatheGeometry(p, 36); g.computeVertexNormals(); return group(new Kit().add(g, "#5f8790").mesh(M())); };

// ---------------- harbours ----------------
const QY = 2; export { QY };
/** naval dockyard at Surabaya: quay edge at z = 0, sheds behind it */
export const dockyard = () => {
  const k = new Kit(), g = new Kit(), r = seeded(8), st = lit({ map: stones() }), o = new THREE.Group();
  o.add(plane(320, QY + 3, st, [0, QY / 2 - 1.5, 0], [0, 0, 0], [80, 1.3]), plane(320, 60, st, [0, QY, -30], [-Math.PI / 2, 0, 0], [80, 15])); k.box(320, 0.3, 0.7, "#d8ccb8", [0, QY + 0.05, -0.2]);
  for (let i = 0; i < 10; i++) { const x = -110 + i * 24, w = 19, h = 7, c = ["#d9c49a", "#c9a27a", "#b8c0b4"][i % 3]; k.box(w, h, 14, c, [x, QY + h / 2, -19]); const rf = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-8, 0), new THREE.Vector2(8, 0), new THREE.Vector2(0, 4)]), { depth: w + 1, bevelEnabled: false }); rf.translate(0, 0, -(w + 1) / 2); rf.rotateY(Math.PI / 2); k.add(rf, ["#b5533c", "#8a4a3c", "#5f7a80"][i % 3], [x, QY + h, -19]);
    for (const d of [-6, 0, 6]) { k.box(3.6, 4.6, 0.2, d ? "#6b5548" : "#3a4a5a", [x + d, QY + 2.3, -11.95]); k.box(4, 0.3, 0.3, "#efe6d6", [x + d, QY + 4.8, -11.9]); } }
  for (const x of [-38, 26, 74]) { for (const s of [-1, 1]) for (const z of [-2, -7]) k.bar([x + s * 2.6, QY, z], [x + s * 1.2, QY + 9, -4.5], 0.24, "#d9903a"); k.box(4.4, 2.6, 4, "#d9a441", [x, QY + 10.2, -4.5]); k.bar([x, QY + 11, -3], [x + 7, QY + 19, 7], 0.32, "#d9903a"); k.bar([x + 7, QY + 19, 7], [x + 7, QY + 9, 7], 0.04, "#2a2233", 5); k.box(0.8, 1, 0.8, "#4d5866", [x + 7, QY + 8.6, 7]); }
  for (let i = 0; i < 26; i++) { const x = -90 + 180 * r(); r() < 0.5 ? k.box(1.3, 1.3, 1.3, "#a87a4c", [x, QY + 0.65, -4 - 5 * r()]) : k.cyl(0.5, 0.5, 1.3, "#8a5a3c", [x, QY + 0.65, -4 - 5 * r()]); }
  for (let x = -96; x <= 96; x += 12) { k.cyl(0.24, 0.3, 0.7, "#2c2f44", [x + 3, QY + 0.45, -0.9]); k.ball(0.34, "#2c2f44", [x + 3, QY + 0.85, -0.9], [1, 0.55, 1]); }
  for (let i = 0; i < 12; i++) palm(g, -100 + i * 18 + 4 * r(), QY, -10.4 - r(), 7 + 2 * r(), i + 300); for (let i = 0; i < 60; i++) crownBall(g, r, -150 + 300 * r(), 8 + 9 * r(), -44 - 10 * r(), 4 + 3 * r());
  for (const x of [-64, -56, 98]) { k.cyl(3.6, 3.6, 7, "#dfe6ea", [x, QY + 3.5, -34], [0, 0, 0], 24); }
  o.add(k.mesh(M()), g.mesh(M())); return o;
};
/** Geraldton: a timber jetty, dry hills, tin roofs, a red and white lighthouse */
export const geraldton = () => {
  const o = coast(5, 1), k = new Kit(), r = seeded(77);
  k.box(7, 0.4, 46, "#a8815a", [0, 2, 10]); for (let z = -10; z < 33; z += 5) for (const s of [-1, 1]) k.cyl(0.3, 0.34, 5, "#7a5c44", [s * 3, 0, z]); for (let i = 0; i < 40; i++) k.box(7.02, 0.06, 0.08, "#6b4a34", [0, 2.21, -12 + i * 1.12]); k.box(60, 0.4, 7, "#a8815a", [0, 2, 33]); for (let x = -29; x < 30; x += 5) for (const s of [-1, 1]) k.cyl(0.3, 0.34, 5, "#7a5c44", [x, 0, 33 + s * 3]); for (let i = 0; i < 53; i++) k.box(0.08, 0.06, 7.02, "#6b4a34", [-29.5 + i * 1.13, 2.21, 33]);
  for (let i = 0; i < 11; i++) { const x = -60 + i * 12, w = 7 + 2 * r(); k.box(w, 3.6, 6, ["#f0e2c4", "#d9b08a", "#e8d9c0"][i % 3], [x, 2.8, -13]); const f = new THREE.ConeGeometry(w * 0.8, 2.4, 4); f.rotateY(Math.PI / 4); k.add(f, ["#b5533c", "#8f9aa0", "#a86a50"][i % 3], [x, 5.8, -13]); k.box(1.2, 2, 0.1, "#6b4a3a", [x, 2, -9.95]); for (const s of [-1, 1]) k.box(1.2, 1.1, 0.1, "#26305a", [x + s * 2.2, 3, -9.95]); }
  for (let i = 0; i < 7; i++) k.cyl(2.6 - i * 0.2, 2.8 - i * 0.2, 3.4, i % 2 ? "#f4f1ea" : "#c8383a", [40, 2 + i * 3.4, -16], [0, 0, 0], 24); k.cyl(1.9, 1.9, 0.4, "#2b2c3f", [40, 24.2, -16], [0, 0, 0], 24); k.cyl(1, 1, 2, "#ffe9a8", [40, 25.4, -16], [0, 0, 0], 16); k.add(new THREE.ConeGeometry(1.6, 1.6, 20), "#c8383a", [40, 27.2, -16]);
  o.add(k.mesh(M())); return o;
};
/** the museum quay at Den Helder, today */
export const museum = () => {
  const k = new Kit(), g = new Kit(), st = lit({ map: stones() }), o = new THREE.Group(), r = seeded(12);
  o.add(plane(240, QY + 3, st, [0, QY / 2 - 1.5, 0], [0, 0, 0], [60, 1.3]), plane(240, 50, st, [0, QY, -25], [-Math.PI / 2, 0, 0], [60, 12])); k.box(240, 0.3, 0.7, "#d8ccb8", [0, QY + 0.05, -0.2]);
  for (const [x, w, h] of [[-34, 30, 9], [0, 28, 12], [32, 26, 9]] as const) { k.box(w, h, 12, "#a8553f", [x, QY + h / 2, -20]); const rf = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-7, 0), new THREE.Vector2(7, 0), new THREE.Vector2(0, 4.6)]), { depth: w + 1, bevelEnabled: false }); rf.translate(0, 0, -(w + 1) / 2); rf.rotateY(Math.PI / 2); k.add(rf, "#4a5568", [x, QY + h, -20]); for (let i = 0; i < 6; i++) for (let j = 0; j < Math.floor(h / 4); j++) { const px = x - w / 2 + (w * (i + 0.5)) / 6; k.box(2, 2.4, 0.16, "#f4f1ea", [px, QY + 2.4 + j * 4, -13.95]); k.box(1.6, 2, 0.2, "#26406a", [px, QY + 2.4 + j * 4, -13.93]); } }
  k.box(3, 20, 3, "#a8553f", [0, QY + 10, -13]); k.add(new THREE.ConeGeometry(2.7, 5, 4).rotateY(Math.PI / 4), "#4a5568", [0, QY + 22.4, -13]); k.cyl(1, 1, 0.2, "#f4f1ea", [0, QY + 16, -11.4], [Math.PI / 2, 0, 0], 20);
  for (let i = 0; i < 14; i++) { const x = -52 + i * 8; k.cyl(0.07, 0.09, 1.1, "#2c2f44", [x, QY + 0.6, -1]); } k.bar([-52, QY + 1.1, -1], [52, QY + 1.1, -1], 0.05, "#2c2f44");
  for (let i = 0; i < 7; i++) { const x = -48 + i * 16 + 3 * r(); k.cyl(0.18, 0.26, 3, "#7a5c44", [x, QY + 1.5, -9]); for (let j = 0; j < 6; j++) crownBall(g, r, x + (r() - 0.5) * 2.4, QY + 4 + 1.6 * r(), -9 + (r() - 0.5) * 2, 1.1 + 0.5 * r()); }
  k.box(6, 0.2, 1.4, "#b98a5a", [0, QY + 0.45, 1.4], [0.0, 0, 0]); o.add(k.mesh(M()), g.mesh(M())); return o;
};

// ---------------- rooms: back wall at z = -4, floor at y = 0, camera on the +z side ----------------
export const engineRoom = () => {
  const k = new Kit(), e = new Kit(), o = new THREE.Group(), S = "#7d6a6a", P = "#c98f4a", rods: THREE.Mesh[] = [];
  k.box(24, 9, 0.3, "#5a4a55", [0, 4.5, -4.2]); for (let x = -11; x <= 11; x += 2) k.box(0.22, 9, 0.3, "#463a48", [x, 4.5, -4]); for (const y of [2.6, 5.4]) k.box(24, 0.2, 0.3, "#463a48", [0, y, -3.98]); k.box(24, 0.2, 12, "#3a3040", [0, -0.1, 1]); for (let x = -11.5; x < 12; x += 0.8) k.box(0.1, 0.06, 12, "#6b5a66", [x, 0.03, 1]); k.box(24, 0.3, 12, "#3a3040", [0, 8.6, 1]);
  // three cylinders of the steam engine, with moving rods
  for (let i = 0; i < 3; i++) { const x = -1.2 + i * 2.3, R = 0.75 + i * 0.16; k.cyl(R, R, 1.9, "#4f7f6a", [x, 5.3, -2.2], [0, 0, 0], 22); k.cyl(R + 0.1, R + 0.1, 0.2, "#d9a441", [x, 6.2, -2.2], [0, 0, 0], 22); k.cyl(R + 0.1, R + 0.1, 0.2, "#d9a441", [x, 4.4, -2.2], [0, 0, 0], 22); for (const s of [-1, 1]) k.bar([x + s * 0.8, 4.4, -2.2], [x + s * 1.0, 0.8, -2.2], 0.15, "#4f7f6a"); const q = new Kit(); q.cyl(0.12, 0.12, 2.6, "#dfe6ea", [0, 0, 0]); q.box(0.5, 0.5, 0.5, "#b8c0c8", [0, -1.3, 0]); const m = q.mesh(M()); m.position.set(x, 3, -2.2); rods.push(m); o.add(m); }
  k.box(8, 0.8, 1.8, "#3f665a", [1.1, 0.5, -2.2]); k.cyl(0.28, 0.28, 8.4, "#b8c0c8", [1.1, 1.2, -2.2], [0, 0, Math.PI / 2]);
  // boiler with a glowing fire door
  k.cyl(2.4, 2.4, 3, "#6b5058", [-7, 2.8, -2.6], [Math.PI / 2, 0, 0], 28); k.cyl(2.5, 2.5, 0.25, "#8a6a60", [-7, 2.8, -1.1], [Math.PI / 2, 0, 0], 28); for (let i = 0; i < 12; i++) k.ball(0.12, "#d9a441", [-7 + 2.2 * Math.cos(i * 0.524), 2.8 + 2.2 * Math.sin(i * 0.524), -0.95]); k.cyl(0.95, 0.95, 0.2, "#33283a", [-7, 2, -0.95], [Math.PI / 2, 0, 0], 22); e.cyl(0.72, 0.72, 0.2, "#ff9a3a", [-7, 2, -0.88], [Math.PI / 2, 0, 0], 22); for (const d of [-0.36, 0, 0.36]) k.box(0.1, 1.5, 0.1, "#33283a", [-7 + d, 2, -0.74]);
  for (const [y, c] of [[7.4, P], [7.9, "#c8483f"], [6.9, "#8fa39a"]] as const) k.cyl(0.18, 0.18, 24, c, [0, y, -3.4], [0, 0, Math.PI / 2]); for (const [x, c] of [[-4, P], [5.4, "#c8483f"], [7.4, P]] as const) { k.cyl(0.18, 0.18, 7.6, c, [x, 3.8, -3.5]); k.torus(0.45, 0.08, "#c8483f", [x, 3, -3.1]); k.cyl(0.07, 0.07, 0.4, S, [x, 3, -3.3], [Math.PI / 2, 0, 0]); }
  const dial = new THREE.MeshBasicMaterial({ map: art.gauge() }); for (const [x, y] of [[-3.3, 5], [-2.5, 5.6], [-3.4, 6], [6.3, 5.2]] as const) { k.cyl(0.4, 0.4, 0.16, "#d9a441", [x, y, -3.8], [Math.PI / 2, 0, 0], 20); const m = noink(new THREE.Mesh(new THREE.CircleGeometry(0.33, 20), dial)); m.position.set(x, y, -3.7); o.add(m); }
  // ladder up to the deck
  for (const s of [-1, 1]) k.bar([9 + s * 0.5, 0, -1.6], [9.6 + s * 0.5, 8.6, -3], 0.09, "#d9a441"); for (let i = 1; i < 14; i++) { const t = i / 14; k.bar([8.5 + 0.6 * t, 8.6 * t, -1.6 - 1.4 * t], [9.5 + 0.6 * t, 8.6 * t, -1.6 - 1.4 * t], 0.06, "#d9a441"); }
  e.ball(0.2, "#ffd890", [-3.4, 7.2, -1.5]); e.ball(0.2, "#ffd890", [4.5, 7.2, -1.5]); o.add(k.mesh(M()), e.mesh(glow(1.7))); return { o, rods };
};
/** panelled room. `what` is hung or set in it by the shot: pictures are separate planes */
export const cabin = (wall: string, wood: string, portholes: boolean) => {
  const k = new Kit(), o = new THREE.Group(); o.add(plane(22, 7, lit({ map: panel(wall, wood) }), [0, 3.5, -4], [0, 0, 0], [2.4, 1]), plane(22, 14, lit({ map: planks("#9a6a42") }), [0, 0, 1], [-Math.PI / 2, 0, 0], [5.5, 3.5])); k.box(22, 0.3, 14, portholes ? "#dfe6ea" : "#e9dcc0", [0, 7, 1]);
  if (portholes) { for (let x = -9; x <= 9; x += 3) k.box(0.3, 0.4, 13, "#b8c4cc", [x, 6.7, 1]); for (const x of [-7.4, 7.4]) { k.torus(0.75, 0.16, "#d9a441", [x, 4.3, -3.95]); const m = noink(new THREE.Mesh(new THREE.CircleGeometry(0.72, 28), new THREE.MeshBasicMaterial({ color: "#9fdcf4" }))); m.position.set(x, 4.3, -3.96); o.add(m); } }
  else { for (const x of [-7.6, 7.6]) { k.box(2.8, 4, 0.2, "#efe6d6", [x, 4, -3.95]); const m = noink(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), new THREE.MeshBasicMaterial({ color: "#bfe6f4" }))); m.position.set(x, 4, -3.82); o.add(m); k.box(0.12, 3.6, 0.1, "#efe6d6", [x, 4, -3.75]); k.box(2.4, 0.12, 0.1, "#efe6d6", [x, 4, -3.75]); } }
  o.add(k.mesh(M())); return o;
};
export const desk = (w: number, cloth: string) => { const k = new Kit(); k.box(w, 0.14, 1.9, "#8a5a3c", [0, 1.15, 0]); k.box(w - 0.4, 1.05, 1.5, cloth, [0, 0.55, 0]); return group(k.mesh(M())); };
export const frame = (kind: "queen" | "king" | "star", w = 1.7) => { const k = new Kit(), h = w * 1.3; k.box(w + 0.3, h + 0.3, 0.14, "#d9a441", [0, 0, 0]); k.box(w + 0.1, h + 0.1, 0.16, "#8a5a2c", [0, 0, 0]); const p = noink(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: art.portrait(kind) }))); p.position.z = 0.1; return group(k.mesh(M()), p); };

// ---------------- the map ----------------
export const K = 2; // units per degree
export const geo = (lon: number, lat: number, y = 0): V3 => [(lon - 113) * K, y, -(lat + 9) * K];
export type Chart = { o: THREE.Group; land: Record<string, THREE.ShaderMaterial>; route: THREE.Mesh; dashes: number; at: (u: number) => { p: V3; yaw: number } };
export const ROUTE: [number, number][] = [[112.75, -7.1], [113.3, -7.55], [113.95, -7.42], [114.6, -7.2], [115.4, -7.15], [116.0, -7.5], [116.62, -8.05], [116.72, -8.55], [116.5, -9.2], [115.6, -12], [114.4, -17], [113.4, -21.4], [112.6, -24.5], [113.2, -27.6], [114.45, -28.75]];
export const chart = (): Chart => {
  const o = new THREE.Group(), mats: Chart["land"] = {};
  for (const l of land as { n: string; p: number[] }[]) { const s = new THREE.Shape(); for (let i = 0; i < l.p.length; i += 2) { const [x, , z] = geo(l.p[i], l.p[i + 1]); i ? s.lineTo(x, -z) : s.moveTo(x, -z); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new Kit().add(g, "#ffffff").mesh(M()), n = l.n || "x"; mats[n] ? (m.material = mats[n]) : (mats[n] = m.material as THREE.ShaderMaterial); o.add(m); }
  { const k = new Kit(); k.cyl(0.34, 0.38, 0.5, "#ffffff", geo(115.35, -6.9, 0.2), [0, 0, 0], 12); const m = k.mesh(M()); (mats.kangean = m.material as THREE.ShaderMaterial); o.add(m); }
  { const k = new Kit(); k.box(100, 0.4, 96, "#2f93bd", [1, -0.25, 5]); k.box(102, 1.6, 98, "#8a5a3c", [1, -1.2, 5]); o.add(k.mesh(M())); }
  const curve = new THREE.CatmullRomCurve3(ROUTE.map(([a, b]) => new THREE.Vector3(...geo(a, b, 0.12))), false, "centripetal"), N = 90, r = new Kit(); curve.arcLengthDivisions = 600;
  for (let i = 0; i < N; i++) { const a = curve.getPointAt(i / N), b = curve.getPointAt((i + 0.58) / N); r.bar([a.x, a.y, a.z], [b.x, b.y, b.z], 0.13, "#fff3d0", 6); }
  const route = r.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); noink(route); o.add(route);
  return { o, land: mats, route, dashes: N, at: (u) => { const v = Math.min(1, Math.max(0, u)), p = curve.getPointAt(v), t = curve.getTangentAt(v); return { p: [p.x, p.y, p.z], yaw: Math.atan2(-t.z, t.x) }; } };
};
export const beam = () => noink(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 0.35, 60, 20, 1, true).translate(0, 30, 0).rotateZ(-Math.PI / 2), soft(beamTex(), { blending: THREE.AdditiveBlending, opacity: 0.5 })));
export const moon = () => { const m = noink(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), soft(radial([[0, "#fffdf0"], [0.36, "#fff8df"], [0.385, "rgba(190,210,255,.55)"], [0.6, "rgba(150,180,255,.16)"], [1, "rgba(120,150,255,0)"]]), { color: new THREE.Color(1.5, 1.5, 1.5) }))); m.renderOrder = -0.5; return m; };
/** cockpit frame seen from in front of the pilot */
export const cockpit = () => { const k = new Kit(), G = "#66785a"; k.box(5.6, 1.5, 1.6, G, [0, -0.6, 0.4]); k.cyl(1.9, 2.2, 1.4, G, [0, -1.35, 1.4], [Math.PI / 2, 0, 0], 28); for (const s of [-1, 1]) { k.bar([s * 1.9, 0, 0.9], [s * 1.35, 3.5, 0.1], 0.08, "#3a4636"); k.bar([s * 2.1, 0, -1.4], [s * 1.6, 3.6, -1.4], 0.08, "#3a4636"); } k.bar([-1.35, 3.5, 0.1], [1.35, 3.5, 0.1], 0.08, "#3a4636"); k.bar([-1.6, 3.6, -1.4], [1.6, 3.6, -1.4], 0.08, "#3a4636"); for (const s of [-1, 1]) { k.bar([s * 1.35, 3.5, 0.1], [s * 1.6, 3.6, -1.4], 0.08, "#3a4636"); k.box(9, 0.3, 2.6, G, [s * 6.6, -0.7, 0], [0, 0, s * 0.06]); k.cyl(1.1, 1.1, 0.08, "#d0282e", [s * 7.6, -0.48, 0], [0, 0, s * 0.06], 26); } return group(k.mesh(M())); };
export { sideZ, windows, tex };

// ---------------- small props ----------------
export const mine = () => { const k = new Kit(); k.ball(1, "#3a3f4c", [0, 0, 0]); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 1 - (2 * (i + 0.5)) / 14, q = Math.sqrt(1 - y * y); k.bar([q * Math.cos(a) * 0.9, y * 0.9, q * Math.sin(a) * 0.9], [q * Math.cos(a) * 1.38, y * 1.38, q * Math.sin(a) * 1.38], 0.12, "#c8483f"); } return group(k.mesh(M())); };
export const barrels = () => { const k = new Kit(); for (const [x, y, z, c] of [[-1.3, 0, 0, "#c8483f"], [0, 0, 0.3, "#3a5f8a"], [1.3, 0, 0, "#d9a441"], [-0.65, 1.5, 0.1, "#3a5f8a"], [0.65, 1.5, 0.1, "#c8483f"]] as const) { k.cyl(0.6, 0.6, 1.45, c, [x, y + 0.73, z], [0, 0, 0], 20); for (const d of [0.3, 0.73, 1.16]) k.cyl(0.63, 0.63, 0.07, "#2b2c3f", [x, y + d, z], [0, 0, 0], 20); } return group(k.mesh(M())); };
export const raft = () => { const k = new Kit(); k.box(5, 0.3, 1.6, "#b98a5a", [0, 0.3, 0]); for (const s of [-1, 1]) k.cyl(0.34, 0.34, 5.2, "#7a5c44", [0, 0.05, s * 0.6], [0, 0, Math.PI / 2]); return group(k.mesh(M())); };
export const gangway = () => { const k = new Kit(); k.box(1.4, 0.14, 4.4, "#b98a5a", [0, 0, 0], [0.12, 0, 0]); for (const s of [-1, 1]) k.rail([[s * 0.65, -0.26, 2.1], [s * 0.65, 0.26, -2.1]], 0.9, "#efe6d6"); return group(k.mesh(M())); };
export const cellBars = () => { const k = new Kit(); for (let x = -5; x <= 5; x += 0.9) k.cyl(0.13, 0.13, 6, "#8a6a44", [x, 3, 0]); for (const y of [0.8, 4.6]) k.cyl(0.13, 0.13, 11, "#8a6a44", [0, y, 0.1], [0, 0, Math.PI / 2]); return group(k.mesh(M())); };
/** radio desk: set, headphones, lamp */
export const radio = () => { const k = new Kit(), e = new Kit(); k.box(5, 0.14, 1.9, "#8a5a3c", [0, 1.15, 0]); for (const x of [-2.2, 2.2]) k.box(0.2, 1.1, 1.6, "#6b452c", [x, 0.55, 0]); k.box(2.4, 1.5, 1, "#4a5a52", [0.9, 1.98, -0.3]); for (const [x, y] of [[0.2, 2.3], [0.9, 2.3], [1.6, 2.3]] as const) { k.cyl(0.25, 0.25, 0.1, "#d9a441", [x, y, 0.22], [Math.PI / 2, 0, 0], 18); e.cyl(0.19, 0.19, 0.12, "#ffe9a8", [x, y, 0.23], [Math.PI / 2, 0, 0], 18); } for (const x of [0.3, 0.75, 1.2, 1.6]) k.cyl(0.09, 0.09, 0.2, "#23232f", [x, 1.7, 0.25], [Math.PI / 2, 0, 0], 12); return group(k.mesh(M()), e.mesh(glow(1.5))); };
export const tree = () => { const k = new Kit(), g = new Kit(), r = seeded(5); palm(k, 0, 0, 0, 7, 21); for (let i = 0; i < 6; i++) g.add(bush(0.7 + 0.35 * r(), r() * 40), GREENS[i], [(r() - 0.5) * 4, 0.4 * r() + 0.3, -1.4 - r()]); return group(k.mesh(M()), g.mesh(G1())); };
export const wallmap = () => { const p = noink(new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshBasicMaterial({ map: art.wallmap() }))); p.position.z = 0.1; return group(new Kit().box(5.3, 3.3, 0.14, "#8a5a2c", [0, 0, 0]).mesh(M()), p); };
export const podium = () => { const k = new Kit(); k.box(3.4, 0.5, 2.2, "#c8483f", [0, 0.25, 0]); return group(k.mesh(M())); };
