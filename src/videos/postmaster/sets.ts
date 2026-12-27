// The places. Harbour: water at y = 0 for z > 0, quay edge at z = 0, town and volcano behind it (z < 0), open sea to +z.
// The casino restaurant stands on the quay around x = 0; its big window looks out over the harbour (+z).
// Consulate, London office and sea bed are separate rooms far away along x; world.ts shows one place at a time.
import * as THREE from "three";
import { Kit, V3 } from "./kit";
import { glow, lit } from "./mats";
import { beamTex, chart, colonial, flag, londonView, panel, planks, radial, seeded, stones, tex, tiles } from "./paint";
import { chainKit, flagMesh } from "./ships";
import { NOINK } from "../../../templates/bridge/ink";

export const QY = 2.2, FL = 2.6; // quay top, restaurant floor
export const GUN: V3 = [30, QY + 0.9, -4], POLE: V3 = [-19, QY, -2.2];
export const CON_X = 2000, LON_X = 3000, DEEP_X = 4000;
const LAMP = "#ffc766";

export const plane = (w: number, h: number, m: THREE.Material, at: V3, rot: V3 = [0, 0, 0], rep?: [number, number]) => {
  const g = new THREE.PlaneGeometry(w, h);
  if (rep) { const u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * rep[0], u.getY(i) * rep[1]); }
  const o = new THREE.Mesh(g, m); o.position.set(...at); o.rotation.set(...rot); return o;
};
export const leafGeo = (() => { // drooping palm frond along +x
  const pos: number[] = [], idx: number[] = [], N = 7;
  for (let i = 0; i <= N; i++) { const t = i / N, x = 2.7 * t, y = 0.75 * Math.sin(t * 2.0) - 1.5 * t * t, w = 0.42 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.07)); pos.push(x, y - 0.2 * w, -w, x, y + 0.12, 0, x, y - 0.2 * w, w); }
  for (let i = 0; i < N; i++) { const a = i * 3; for (const j of [0, 1]) idx.push(a + j, a + j + 1, a + j + 4, a + j, a + j + 4, a + j + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
})();
export const palm = (k: Kit, x: number, y: number, z: number, h: number, seed: number) => {
  const r = seeded(seed * 77 + 3), lean = (r() - 0.5) * 2.4; let p: V3 = [x, y, z];
  for (let i = 1; i <= 6; i++) { const t = i / 6, q: V3 = [x + lean * t * t, y + h * t, z + 0.3 * t]; k.bar(p, q, 0.2 - 0.07 * t, i % 2 ? "#8a6a4c" : "#7a5c44", 9); p = q; }
  for (let i = 0; i < 9; i++) k.add(leafGeo, i % 2 ? "#3f8f4c" : "#2f7a48", p, [0, (i / 9) * Math.PI * 2 + r() * 0.4, (r() - 0.5) * 0.4], [0.9 + 0.35 * r(), 1, 1]);
  for (let i = 0; i < 3; i++) k.ball(0.2, "#6b4a30", [p[0] + 0.25 * Math.cos(i * 2.1), p[1] - 0.2, p[2] + 0.25 * Math.sin(i * 2.1)]);
};
const house = (k: Kit, x: number, y: number, z: number, w: number, h: number, wall: string, roof: string) => {
  k.box(w, h, 8, wall, [x, y + h / 2, z - 4.06]); k.box(w + 0.5, 0.35, 8.6, "#efe6d6", [x, y + h + 0.1, z - 4]);
  const s = new THREE.Shape([new THREE.Vector2(-4.7, 0), new THREE.Vector2(4.7, 0), new THREE.Vector2(0, 2.5)]), g = new THREE.ExtrudeGeometry(s, { depth: w + 0.9, bevelEnabled: false }); g.translate(0, 0, -(w + 0.9) / 2); g.rotateY(Math.PI / 2);
  k.add(g, roof, [x, y + h + 0.25, z - 4]);
};
const WALLS: [string, string][] = [["#e8c987", "#3f7f6a"], ["#d98f72", "#3a5f8a"], ["#e9dcc0", "#8a4a3c"], ["#9fbfae", "#6b4a3a"], ["#d9a9a0", "#3f7f6a"]];

export type Harbour = { o: THREE.Group; fronts: THREE.ShaderMaterial[]; halos: THREE.Object3D[]; room: THREE.Group; flag: THREE.Mesh; gun: THREE.Group; barrel: THREE.Group; beams: THREE.Mesh[]; moon: THREE.Mesh; townGlow: THREE.Object3D[]; candles: THREE.Object3D[] };
export const harbour = (): Harbour => {
  const o = new THREE.Group(), k = new Kit(), e = new Kit(), leaves = new Kit(), r = seeded(42), halos: THREE.Object3D[] = [];
  // ---- quay ----
  const st = lit({ map: stones() });
  o.add(plane(320, QY + 3, st, [0, QY / 2 - 1.5, 0], [0, 0, 0], [80, 1.3]), plane(320, 11, st, [0, QY, -5.5], [-Math.PI / 2, 0, 0], [80, 2.8]));
  k.box(320, 0.3, 0.7, "#d8ccb8", [0, QY + 0.05, -0.2]);
  for (const s of [-1, 1]) k.box(153, 4, 0.5, "#a89a88", [s * 83.5, QY + 0.2, -11.2]); // open behind the restaurant
  for (let x = -96; x <= 96; x += 12) if (Math.abs(x) > 8) { k.cyl(0.24, 0.3, 0.7, "#2c2f44", [x + 3, QY + 0.45, -0.75]); k.ball(0.34, "#2c2f44", [x + 3, QY + 0.85, -0.75], [1, 0.55, 1]);
    k.cyl(0.07, 0.11, 4, "#2c3550", [x, QY + 2, -1.5]); k.cyl(0.32, 0.12, 0.15, "#2c3550", [x, QY + 4.4, -1.5]); e.ball(0.25, LAMP, [x, QY + 4.15, -1.5]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), haloMat()); m.position.set(x, QY + 4.15, -1.4); m.layers.set(NOINK); o.add(m); halos.push(m); }
  // ---- terraces and houses ----
  const fronts = WALLS.map(([w, s], i) => lit({ ...colonial(w, s, i + 1), color: "#ffffff" }));
  const roofs = ["#b5533c", "#a3483a", "#c4694a"], front = (i: number, x: number, y: number, z: number, w: number, h: number) => { const m = plane(w, h, fronts[i % 5], [x, y + h / 2, z]); o.add(m); house(k, x, y, z - 0.05, w, h, WALLS[i % 5][0], roofs[i % 3]); };
  for (let i = 0; i < 24; i++) { const x = -98 + i * 8.6 + (r() - 0.5); if (Math.abs(x) < 10.5) continue; front(i * 2 + 1, x, QY + 0.1, -12, 7.9, 6.6 + 1.6 * r()); }
  k.box(260, 9, 0.5, "#8f8576", [0, 3, -21.5]); for (let i = 0; i < 20; i++) { const x = -90 + i * 9.4 + 2 * r(); if (Math.abs(x + 20) < 9) continue; front(i * 3 + 2, x, 7.5, -22, 7.6, 6.4 + 1.6 * r()); }
  for (let i = 0; i < 14; i++) front(i * 3, -78 + i * 11.6 + 3 * r(), 13.5, -36, 7.4, 6.4);
  // cathedral with two pointed towers
  { const X = -20, Y = 7.5, Z = -23, C = "#e4d6bf"; k.box(12, 12, 14, C, [X, Y + 6, Z - 7]); const g = new THREE.ConeGeometry(8.8, 5, 4); g.rotateY(Math.PI / 4); k.add(g, "#b5533c", [X, Y + 14.4, Z - 7], [0, 0, 0], [0.98, 1, 1.1]);
    for (const s of [-1, 1]) { k.box(3.6, 19, 3.6, C, [X + s * 6, Y + 9.5, Z]); k.box(4.1, 0.5, 4.1, "#f2ead9", [X + s * 6, Y + 13.4, Z]); k.box(4.2, 0.5, 4.2, "#f2ead9", [X + s * 6, Y + 19.1, Z]); const c = new THREE.ConeGeometry(2.7, 8.5, 4); c.rotateY(Math.PI / 4); k.add(c, "#4f7f86", [X + s * 6, Y + 23.5, Z]); k.box(0.15, 1.6, 0.15, "#e8c45a", [X + s * 6, Y + 28.4, Z]); k.box(0.8, 0.15, 0.15, "#e8c45a", [X + s * 6, Y + 28.6, Z]); e.box(1, 2.4, 0.1, "#ffb65a", [X + s * 6, Y + 16.3, Z + 1.82]); k.box(1, 3, 0.1, "#2a3560", [X + s * 6, Y + 8.5, Z + 1.82]); }
    k.torus(1.6, 0.25, "#f2ead9", [X, Y + 8.6, Z + 0.05]); e.cyl(1.4, 1.4, 0.1, "#ffa64a", [X, Y + 8.6, Z + 0.02], [Math.PI / 2, 0, 0], 24); k.box(3, 4.4, 0.2, "#6b4a3a", [X, Y + 2.2, Z + 0.05]); }
  // ---- jungle hills, headlands, volcano ----
  const hill = (x: number, z: number, R: number, H: number, c: string) => leaves.add(new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), c, [x, -2, z], [0, 0, 0], [R, H, R * 0.8]);
  const G = ["#2f6b48", "#3a7d4a", "#2a5f4a", "#478a4a"];
  hill(-70, -95, 70, 34, "#2f6b48"); hill(40, -100, 90, 40, "#2a5f4a"); hill(125, -60, 60, 30, "#2f6b48"); hill(-150, -50, 62, 32, "#2a5f4a"); hill(152, 26, 44, 17, "#2f6b48"); hill(-160, 40, 52, 20, "#2f6b48");
  for (let i = 0; i < 170; i++) { // tree crowns over the slopes and headlands
    const s = i % 5, x = s < 3 ? -120 + 240 * r() : s === 3 ? 116 + 40 * r() : -166 + 42 * r(), z = s < 3 ? -47 - 24 * r() : -16 + 62 * r(), y = s < 3 ? 13 + (-47 - z) * 0.55 + 4 * r() : 2 + 8 * r(), R = 2.4 + 2.8 * r();
    leaves.add(new THREE.SphereGeometry(R, 10, 7), G[Math.floor(r() * 4)], [x, y, z], [0, r() * 3, 0], [1.15, 0.8, 1]);
  }
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push(new THREE.Vector2(16 + 300 * (1 - t) ** 1.9, 150 * t)); } prof.push(new THREE.Vector2(9, 143));
  const vol = new THREE.LatheGeometry(prof, 40); vol.computeVertexNormals(); k.add(vol, "#5a7a78", [30, -4, -400]);
  for (const [x, h, s] of [[-10.6, 8.5, 1], [10.9, 9.2, 2], [-32, 7.5, 3], [22, 7, 4], [44, 8.4, 5], [-50, 8, 6], [61, 7.4, 7], [-72, 8.6, 8], [80, 8, 9]] as const) palm(k, x, QY, -8.5 + (s % 3), h, s);
  for (let i = 0; i < 14; i++) { const x = -60 + 120 * r(); if (Math.abs(x) < 9 || Math.abs(x - 30) < 6 || Math.abs(x + 18) < 7) continue; const s = 0.8 + 0.5 * r(); r() < 0.5 ? k.box(s, s, s, "#a87a4c", [x, QY + s / 2, -2.6 - 3 * r()]) : k.cyl(0.42, 0.42, 1.1, "#8a5a3c", [x, QY + 0.55, -2.6 - 3 * r()]); }
  // ---- flag pole, gun platform ----
  k.cyl(0.07, 0.1, 9, "#efe6d6", [POLE[0], POLE[1] + 4.5, POLE[2]]); k.ball(0.18, "#e8c45a", [POLE[0], POLE[1] + 9.1, POLE[2]]); k.box(1.4, 0.5, 1.4, "#d8ccb8", [POLE[0], POLE[1] + 0.25, POLE[2]]);
  const sp = flagMesh("spain", 3.4); sp.position.set(POLE[0] + 0.05, POLE[1] + 7.7, POLE[2]); o.add(sp);
  k.cyl(4.4, 4.7, 0.9, "#b8aa98", [GUN[0], QY + 0.45, GUN[2]], [0, 0, 0], 28);
  for (let i = 0; i < 18; i++) for (const row of [0, 1]) { const a = ((i + row * 0.5) / 18) * Math.PI * 2; if (Math.sin(a) < -0.75) continue; k.ball(0.62, row ? "#cdb788" : "#bda678", [GUN[0] + 3.9 * Math.cos(a), GUN[1] + 0.22 + row * 0.42, GUN[2] + 3.9 * Math.sin(a)], [1, 0.42, 0.62]); }
  const gun = new THREE.Group(), barrel = new THREE.Group(), g1 = new Kit(), g2 = new Kit();
  g1.cyl(0.7, 1.0, 0.3, "#4d5866", [0, 0.15, 0]); g1.cyl(0.18, 0.3, 1.1, "#5b6775", [0, 0.8, 0]); g1.box(0.9, 0.4, 0.5, "#6d7a88", [0, 1.3, 0]);
  for (const s of [-1, 1]) { g2.cyl(0.075, 0.1, 3.0, "#3a4250", [s * 0.22, 1.7, 0]); g2.cyl(0.13, 0.13, 0.4, "#2b303c", [s * 0.22, 3.1, 0]); } g2.box(0.8, 0.9, 0.5, "#5b6775", [0, 0.1, 0]); g2.torus(0.32, 0.04, "#2b303c", [0, 0.9, 0.35]);
  barrel.add(g2.mesh(lit({ colors: true }))); barrel.position.y = 1.5; gun.add(g1.mesh(lit({ colors: true })), barrel); gun.position.set(...GUN); o.add(gun);
  const beams = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(7, 0.7, 90, 20, 1, true).translate(0, 45, 0), new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.55 })); m.position.set(GUN[0] + (i ? 13 : -10), QY + 1, -9); m.layers.set(NOINK); o.add(m); return m; });
  // ---- moon ----
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial([[0, "#fffdf0"], [0.36, "#fff8df"], [0.385, "rgba(190,210,255,.55)"], [0.6, "rgba(150,180,255,.16)"], [1, "rgba(120,150,255,0)"]]), transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.5, 1.5, 1.5) })); moon.layers.set(NOINK); moon.renderOrder = -0.5;
  // ---- restaurant shell ----
  { const wall = "#dfa97a", y0 = FL; k.box(13, 0.5, 18.4, "#d8ccb8", [0, FL - 0.25, -9.2]);
    k.box(13, 1.2, 0.35, wall, [0, y0 + 0.6, -0.95]); k.box(13, 1.2, 0.35, wall, [0, y0 + 5.0, -0.95]); // under and over the window
    for (const x of [-6.1, 6.1]) k.box(0.9, 5.6, 0.36, wall, [x, y0 + 2.8, -0.95]);
    for (const x of [-1.95, 1.95]) k.box(0.32, 3.3, 0.36, "#efe6d6", [x, y0 + 2.8, -0.95]); k.box(11.6, 0.18, 0.6, "#efe6d6", [0, y0 + 1.24, -0.95]); k.box(11.6, 0.2, 0.5, "#efe6d6", [0, y0 + 4.42, -0.95]);
    for (const x of [-6.5, 6.5]) k.box(0.3, 5.6, 17, wall, [x, y0 + 2.8, -9.3]);
    const rf = new THREE.ConeGeometry(10.6, 3.2, 4); rf.rotateY(Math.PI / 4); k.add(rf, "#b5533c", [0, y0 + 7.35, -6.5], [0, 0, 0], [0.98, 1, 0.98]); k.box(14.6, 0.3, 14.6, "#efe6d6", [0, y0 + 5.75, -6.5]); }
  o.add(k.mesh(lit({ colors: true })), leaves.mesh(lit({ colors: true })), e.mesh(glow(1.9)));
  // ---- dining room ----
  const room = new THREE.Group(), q = new Kit(), qe = new Kit(), IN = { inside: true };
  room.add(plane(12.6, 17, lit({ map: tiles("#8a4a3c", "#e9d9b8"), ...IN }), [0, FL + 0.01, -9.4], [-Math.PI / 2, 0, 0], [3, 4]));
  for (const s of [-1, 1]) room.add(plane(17, 5.6, lit({ map: panel("#c9705a", "#6b3f34"), ...IN }), [s * 6.3, FL + 2.8, -9.4], [0, -s * Math.PI / 2, 0], [2, 1]));
  q.box(12.6, 0.2, 16.5, "#8a5a44", [0, FL + 5.5, -9.2]); for (let z = -2.5; z > -16; z -= 2.6) q.box(12.6, 0.35, 0.3, "#5a3a30", [0, FL + 5.25, z]);
  q.box(12.4, 1.2, 0.1, "#c9705a", [0, FL + 0.6, -1.18]); q.box(12.4, 1.1, 0.1, "#c9705a", [0, FL + 5.0, -1.18]); for (const x of [-6, 6]) q.box(0.8, 5.5, 0.12, "#c9705a", [x, FL + 2.75, -1.18]);
  for (const x of [-1.95, 1.95]) q.box(0.36, 3.2, 0.12, "#f2e4c8", [x, FL + 2.8, -1.2]); q.box(11.6, 0.16, 0.5, "#f2e4c8", [0, FL + 1.26, -1.3]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) q.cyl(0.15, 0.2, 3.4, i % 2 ? "#a8323a" : "#c03e42", [s * (5.62 - i * 0.24), FL + 2.9, -1.42], [0, 0, 0], 10); q.bar([-5.8, FL + 4.6, -1.42], [5.8, FL + 4.6, -1.42], 0.06, "#e8c45a");
  // long table
  const TZ = -5.6; q.box(8.8, 0.1, 1.5, "#fbf5e8", [0, FL + 1.02, TZ]); for (let i = 0; i < 22; i++) q.cyl(0.2, 0.27, 0.62, i % 2 ? "#efe6d6" : "#fbf5e8", [-4.2 + i * 0.4, FL + 0.72, TZ - 0.66], [0, 0, 0], 8); q.box(8.6, 0.7, 1.2, "#e6dac4", [0, FL + 0.66, TZ + 0.1]);
  for (let i = 0; i < 9; i++) { const x = -3.9 + i * 0.975; q.cyl(0.3, 0.2, 0.05, "#dfe6ee", [x, FL + 1.1, TZ + 0.1], [0, 0, 0], 20); q.ball(0.15, i % 3 === 0 ? "#c9743c" : i % 3 === 1 ? "#d9a441" : "#8fae52", [x, FL + 1.15, TZ + 0.1], [1.2, 0.7, 1]);
    if (i % 2) { q.cyl(0.09, 0.09, 0.34, "#2f5a44", [x + 0.4, FL + 1.24, TZ + 0.35], [0, 0, 0], 12); q.cyl(0.035, 0.08, 0.2, "#2f5a44", [x + 0.4, FL + 1.5, TZ + 0.35], [0, 0, 0], 12); q.box(0.13, 0.14, 0.19, "#f2e4c8", [x + 0.4, FL + 1.24, TZ + 0.35]); } }
  const candles: THREE.Object3D[] = [];
  for (const x of [-2.44, 0.49, 2.93]) { q.cyl(0.05, 0.16, 0.3, "#e8c45a", [x, FL + 1.2, TZ - 0.35]); q.cyl(0.05, 0.05, 0.3, "#fbf5e8", [x, FL + 1.5, TZ - 0.35]); qe.ball(0.06, "#ffd27a", [x, FL + 1.74, TZ - 0.35], [0.8, 1.7, 0.8]); const h = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), haloMat()); h.position.set(x, FL + 1.75, TZ - 0.4); h.layers.set(NOINK); room.add(h); candles.push(h); halos.push(h); }
  for (const x of [-2.7, 2.7]) { q.bar([x, FL + 5.4, -7], [x, FL + 4.5, -7], 0.03, "#2a2233"); q.cyl(0.18, 0.62, 0.4, "#2f6d6a", [x, FL + 4.4, -7]); qe.ball(0.24, LAMP, [x, FL + 4.15, -7]); const h = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), haloMat()); h.position.set(x, FL + 4.15, -7.1); h.layers.set(NOINK); room.add(h); halos.push(h); }
  room.add(q.mesh(lit({ colors: true, ...IN })), qe.mesh(glow(1.7))); o.add(room);
  return { o, fronts, halos, room, flag: sp, gun, barrel, beams, moon, townGlow: [], candles };
};
let halo: THREE.MeshBasicMaterial | null = null;
export const haloMat = () => (halo ??= new THREE.MeshBasicMaterial({ map: radial([[0, "rgba(255,214,140,.9)"], [0.14, "rgba(255,180,95,.42)"], [0.45, "rgba(255,140,70,.12)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));

/** consulate: back wall at z = -4, camera on the +z side; double door on the left, desk on the right */
export type Consulate = { o: THREE.Group; doors: THREE.Group[] };
export const consulate = (): Consulate => {
  const o = new THREE.Group(), k = new Kit(), e = new Kit(), X0 = -2.75, X1 = -0.85, H = 3.1;
  const wall = lit({ map: panel("#5f8f86", "#6b4632") });
  o.add(plane(X0 + 6, 6, wall, [(X0 - 6) / 2, 3, -4], [0, 0, 0], [(X0 + 6) / 6, 1]), plane(6 - X1, 6, wall, [(6 + X1) / 2, 3, -4], [0, 0, 0], [(6 - X1) / 6, 1]));
  k.box(X1 - X0, 6 - H, 0.1, "#5f8f86", [(X0 + X1) / 2, H + (6 - H) / 2, -4]);
  for (const x of [X0, X1]) k.box(0.22, H + 0.2, 0.3, "#efe6d6", [x, H / 2, -3.95]); k.box(X1 - X0 + 0.5, 0.26, 0.34, "#efe6d6", [(X0 + X1) / 2, H + 0.1, -3.95]);
  o.add(plane(12, 10, lit({ map: planks("#a8693e") }), [0, 0, 0], [-Math.PI / 2, 0, 0], [3, 2.5])); k.box(12, 0.2, 10, "#e9dcc0", [0, 6, 0]);
  k.cyl(2.5, 2.5, 0.03, "#8f3038", [-0.1, 0.02, -1.2], [0, 0, 0], 40); k.cyl(2.2, 2.2, 0.035, "#c9574a", [-0.1, 0.022, -1.2], [0, 0, 0], 40); k.cyl(1.9, 1.9, 0.04, "#8f3038", [-0.1, 0.024, -1.2], [0, 0, 0], 40);
  // street outside the door
  k.box(6, 0.1, 5, "#5a6a9c", [-1.8, -0.06, -6.6]); e.box(5, 5, 0.05, "#1d3476", [-1.8, 2.4, -8]); e.ball(0.3, "#ffe9b0", [-1.35, 2.6, -7.8]);
  // desk, lamp, papers
  k.box(2.5, 0.12, 1.2, "#8a4f32", [1.75, 1.05, -2.3]); k.box(2.2, 1, 0.9, "#6b3a28", [1.75, 0.5, -2.35]); for (const x of [1.2, 2.3]) k.box(0.9, 0.8, 0.06, "#7d4630", [x, 0.52, -1.88]);
  k.cyl(0.16, 0.2, 0.06, "#e8c45a", [2.6, 1.14, -2.2]); k.bar([2.6, 1.15, -2.2], [2.6, 1.65, -2.2], 0.03, "#e8c45a"); k.cyl(0.12, 0.3, 0.24, "#2f7a5a", [2.6, 1.72, -2.2]); e.ball(0.09, LAMP, [2.6, 1.6, -2.2]);
  for (let i = 0; i < 4; i++) k.box(0.34, 0.03, 0.44, "#f7f3ea", [1.1 + 0.03 * i, 1.13 + i * 0.03, -2.1], [0, i * 0.2, 0]); k.box(0.5, 0.18, 0.3, "#23232f", [1.75, 1.2, -2.1]); k.cyl(0.09, 0.09, 0.03, "#f7f3ea", [1.75, 1.3, -1.98], [0.5, 0, 0]); k.bar([1.5, 1.38, -2.15], [2.0, 1.38, -2.15], 0.045, "#23232f");
  // flags, chart, cabinet, plant, picture
  k.cyl(0.03, 0.03, 3.4, "#c98f4a", [0.1, 1.7, -3.7]); k.ball(0.08, "#e8c45a", [0.1, 3.45, -3.7]); const fl = plane(1.55, 0.96, lit({ map: flag("jack") }), [0.92, 2.9, -3.68]); o.add(fl);
  o.add(plane(1.5, 1.12, lit({ map: chart() }), [2.75, 3.05, -3.93])); k.box(1, 2.2, 0.6, "#6b3a28", [4.2, 1.1, -3.6]);
  k.cyl(0.3, 0.22, 0.5, "#b5653f", [-3.35, 0.25, -3.1]); for (let i = 0; i < 8; i++) k.add(leafGeo, i % 2 ? "#3f8f4c" : "#2f7a48", [-3.35, 0.6, -3.1], [0, i * 0.8, 0.7], [0.42, 0.5, 0.5]);
  o.add(k.mesh(lit({ colors: true })), e.mesh(glow(1.3)));
  const doors = [-1, 1].map((s) => { const g = new THREE.Group(), d = new Kit(), w = (X1 - X0) / 2 - 0.1; d.box(w, H - 0.05, 0.1, "#8a4f32", [(-s * w) / 2, H / 2, 0]); for (const y of [0.85, 2.2]) for (const z of [-0.06, 0.06]) d.box(w * 0.66, 0.95, 0.04, "#a8693e", [(-s * w) / 2, y, z]); d.ball(0.06, "#e8c45a", [-s * (w - 0.12), 1.45, 0.1]); g.add(d.mesh(lit({ colors: true }))); g.position.set(s > 0 ? X1 - 0.1 : X0 + 0.1, 0, -3.95); o.add(g); return g; });
  o.position.x = CON_X; return { o, doors };
};

/** London: a grey-lit panelled room with a lectern in front of a tall window */
export const london = () => {
  const o = new THREE.Group(), k = new Kit(), wall = lit({ map: panel("#7a4a34", "#5f3626") });
  o.add(plane(16, 8, wall, [0, 4, -4], [0, 0, 0], [2.4, 1]), plane(16, 12, lit({ map: planks("#8a5a3a") }), [0, 0, 0], [-Math.PI / 2, 0, 0], [4, 3]));
  o.add(plane(2.7, 4.5, new THREE.MeshBasicMaterial({ map: londonView(), color: new THREE.Color(0.95, 0.95, 0.95) }), [1.75, 4.05, -3.94]));
  for (const x of [0.32, 1.75, 3.18]) k.box(x === 1.75 ? 0.08 : 0.2, 4.8, 0.2, "#efe6d6", [x, 4.05, -3.88]); for (const y of [1.72, 3.2, 4.8, 6.4]) k.box(3.05, y === 1.72 || y === 6.4 ? 0.2 : 0.08, 0.2, "#efe6d6", [1.75, y, -3.88]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cyl(0.13, 0.18, 5.2, i % 2 ? "#2f4a86" : "#3a5a9c", [1.75 + s * (1.75 + i * 0.2), 3.9, -3.7], [0, 0, 0], 10);
  k.box(16, 0.3, 0.5, "#c9a273", [0, 7.6, -3.8]);
  // lectern with an anchor
  k.box(1.5, 1.25, 0.7, "#6b3a28", [0, 0.75, -1]); k.box(1.75, 0.14, 0.95, "#8a4f32", [0, 1.42, -1], [0.16, 0, 0]); k.box(1.7, 0.2, 0.9, "#4f2a20", [0, 0.1, -1]);
  k.torus(0.1, 0.03, "#e8c45a", [0, 1.18, -0.62]); k.box(0.06, 0.62, 0.05, "#e8c45a", [0, 0.78, -0.62]); k.box(0.36, 0.06, 0.05, "#e8c45a", [0, 1.0, -0.62]); k.add(new THREE.TorusGeometry(0.28, 0.035, 8, 20, Math.PI), "#e8c45a", [0, 0.76, -0.62], [0, 0, Math.PI]);
  for (const x of [-0.42, 0.42]) { k.bar([x, 1.45, -0.9], [x * 0.75, 1.72, -0.72], 0.022, "#23232f"); k.box(0.13, 0.2, 0.13, "#3a3d47", [x * 0.72, 1.78, -0.7], [0.4, 0, 0]); }
  // two flags
  for (const s of [-1]) { k.cyl(0.035, 0.035, 4, "#c98f4a", [-1.75, 2, -3.2]); k.ball(0.1, "#e8c45a", [-1.75, 4.05, -3.2]); o.add(plane(1.6, 1.0, lit({ map: flag("ensign") }), [-0.93 + (s + 1), 3.4, -3.17])); }
  o.add(k.mesh(lit({ colors: true }))); o.position.x = LON_X; return o;
};

/** the sea bed under the liner: chain down from the light to a half-buried anchor */
export const deep = () => {
  const o = new THREE.Group(), k = new Kit(), r = seeded(77);
  const sand = new THREE.PlaneGeometry(90, 90, 60, 60); sand.rotateX(-Math.PI / 2); const p = sand.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, 0.35 * Math.sin(p.getX(i) * 0.7) * Math.cos(p.getZ(i) * 0.5) + 0.12 * Math.sin(p.getX(i) * 2.1 + p.getZ(i))); sand.computeVertexNormals(); k.add(sand, "#d9c48e");
  const IR = "#7c6a62"; k.box(0.34, 3.4, 0.34, IR, [0, 1.7, 0], [0, 0, 0.34]); k.box(0.24, 0.24, 2.2, "#6b5a54", [-0.95, 2.95, 0], [0, 0, 0.34]); k.add(new THREE.TorusGeometry(1.35, 0.2, 10, 24, Math.PI), IR, [0.42, 1.25, 0], [0, 0, Math.PI + 0.34]); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.42, 0.8, 4), IR, [0.42 + s * 1.27, 1.45 + s * 0.45, 0], [0, 0, 0.34 - s * 0.35]);
  k.torus(0.32, 0.09, "#8a8790", [-1.18, 3.55, 0]);
  chainKit(k, [-1.25, 3.8, 0], [-6.2, 21, -1], 0.62, "#8a8790");
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, R = 4 + 11 * r(), s = 0.5 + 1.3 * r(); k.ball(s, i % 2 ? "#6f7f8f" : "#7f6f8a", [R * Math.cos(a), 0.1, -3 + R * Math.sin(a) * 0.7 - 3], [1.2, 0.8, 1]); }
  for (let i = 0; i < 22; i++) { const x = -9 + 18 * r(), z = -9 + 9 * r(); if (Math.abs(x) < 2.6 && z > -3) continue; const h = 1 + 2 * r(); for (let j = 0; j < 3; j++) k.add(new THREE.ConeGeometry(0.14, h, 5), i % 3 ? "#3f9f6a" : "#e07a6a", [x + 0.25 * j, h / 2, z], [0, 0, (j - 1) * 0.22]); }
  o.add(k.mesh(lit({ colors: true })));
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8 + i * 0.5, 26), new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32, color: "#a8f0ff", side: THREE.DoubleSide })); m.scale.y = -1; m.position.set(-7 + i * 3.4, 10, -6 - i); m.rotation.z = -0.28; m.layers.set(NOINK); o.add(m); }
  o.position.x = DEEP_X; return o;
};
export { tex };
