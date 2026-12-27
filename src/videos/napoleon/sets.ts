// Models for the Napoleon short: the prison rock, a buffet before and after, the pen, a meadow.
import * as THREE from "three";
import { Kit, type V3 } from "../postmaster/kit";
import { lit } from "../postmaster/mats";
import { seeded } from "../postmaster/paint";
import { palm } from "../postmaster/sets";

const M = () => lit({ colors: true });
const group = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); return g; };
const GLASS = "#1b2747", GOLD = "#d9b45a";
const FOOD = ["#d8343c", "#f2b632", "#6fa544", "#ff8f5a", "#c8743f"];
export const buffet = (eaten: boolean) => () => {
  const k = new Kit(), r = seeded(eaten ? 9 : 4); k.box(9.4, 1.9, 2.4, "#fdfaf2", [0, 0.95, 0]); k.box(9.6, 0.16, 2.6, "#ffffff", [0, 1.95, 0]); for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(0.42, 10, 8, 0, 6.29, 0, 1.57), GOLD, [-4.4 + i * 0.8, 1.87, 1.24], [Math.PI, 0, 0], [1, 0.8, 0.2]);
  const plate = (x: number, z: number) => k.cyl(0.62, 0.45, 0.1, "#ffffff", [x, 2.08, z], [0, 0, 0], 20);
  if (!eaten) { for (let i = 0; i < 6; i++) { const x = -4 + i * 1.6; plate(x, 0.55); for (let j = 0; j < 5; j++) k.ball(0.2 + 0.1 * r(), FOOD[(i + j) % 5], [x + 0.6 * (r() - 0.5), 2.3 + 0.2 * r(), 0.55 + 0.5 * (r() - 0.5)]); } }
  else { for (let i = 0; i < 9; i++) { const x = -4.2 + 8.4 * r(); k.cyl(0.62, 0.45, 0.1, "#ffffff", [x, 2.08 + (i % 3) * 0.12, 0.4 + 0.8 * r()], [0.12 * r(), 0, 0.12 * r()], 20); } for (let i = 0; i < 9; i++) { const x = -4.3 + 8.6 * r(), z = 0.5 + 0.7 * r(); k.bar([x, 2.35, z], [x + 0.6, 2.4, z + 0.2], 0.07, "#fff6e2"); for (const d of [0, 0.6]) k.ball(0.13, "#fff6e2", [x + d, 2.36 + d * 0.08, z + d / 3]); } for (let i = 0; i < 9; i++) { const a = -7 + 14 * r(); k.cyl(0.6, 0.45, 0.1, "#ffffff", [a, 0.12, 1.8 + 1.6 * r()], [0, 0, 0], 20); k.ball(0.14, FOOD[i % 5], [a + 0.9, 0.1, 2 + r()]); } }
  return group(k.mesh(M()));
};
/** the prison: a sandy rock in the ocean with one hut. Flat ground at y = 0.62, about 9 across */
export const rock = () => {
  const k = new Kit(), g = new Kit(), r = seeded(21); const blob = (R: number, h: number, col: string, y: number) => { const s = new THREE.CylinderGeometry(R * 0.92, R * 1.1, h, 30), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q * 0.8); } s.computeVertexNormals(); k.add(s, col, [0, y, 0]); };
  blob(9, 1.1, "#e8cf9a", 0.08); for (let i = 0; i < 16; i++) { const a = 3.3 + (i / 16) * 2.9; k.add(new THREE.DodecahedronGeometry(0.9 + 1.1 * r()), ["#8f7a6c", "#7d6a62", "#a08a78"][i % 3], [Math.cos(a) * 7.6, 0.6, Math.sin(a) * 5.7], [r() * 3, r() * 3, 0], [1.1, 0.9, 1]); }
  k.box(4.2, 2.9, 3, "#cbbba4", [-4, 2, -2.6]); k.add(new THREE.CylinderGeometry(2.05, 2.05, 4.8, 3), "#8a5a3c", [-4, 4.2, -2.6], [Math.PI / 2, 0, Math.PI / 2], [0.7, 1, 1]); k.box(1.1, 2, 0.1, "#6b4632", [-3.6, 1.6, -1.06]); k.box(0.8, 0.8, 0.1, GLASS, [-5.2, 2.2, -1.06]); for (const d of [-0.2, 0.2]) k.box(0.07, 0.8, 0.14, "#c9ccd2", [-5.2 + d, 2.2, -1.04]);
  palm(g, 5.6, 0.6, -2.6, 6, 5); return group(k.mesh(M()), g.mesh(M()));
};

/** hunting ground: flat grass, round hills and hedges */
export const meadow = () => {
  const k = new Kit(), r = seeded(33); const p = new THREE.PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2); k.add(p, "#8fb84e", [0, 0, 0]);
  for (let i = 0; i < 9; i++) k.add(new THREE.SphereGeometry(1, 26, 12, 0, 6.29, 0, 1.57), i % 2 ? "#7aa848" : "#6b9a4a", [-90 + i * 23, -1, -70 - 20 * r()], [0, 0, 0], [26 + 10 * r(), 9 + 9 * r(), 20]);
  for (let i = 0; i < 26; i++) { const x = -60 + 120 * r(), z = -34 - 18 * r(), h = 2.4 + 2 * r(); k.cyl(0.25, 0.35, h, "#7a5236", [x, h / 2, z]); for (let j = 0; j < 4; j++) k.ball(1.4 + 0.8 * r(), ["#4f8a42", "#5f9a48", "#3f7a40"][j % 3], [x + 2 * (r() - 0.5), h + 1.4 * r(), z + 1.4 * (r() - 0.5)]); }
  for (let i = 0; i < 90; i++) { const x = -26 + 52 * r(), z = -26 + 44 * r(); k.add(new THREE.ConeGeometry(0.1, 0.5, 4), "#5f8f38", [x, 0.2, z], [0.2, 0, 0.3]); if (i % 3 === 0) k.ball(0.14, ["#f7f3ea", "#f2c23f", "#e8788a"][i % 9 / 3 | 0], [x + 0.3, 0.35, z]); }
  return group(k.mesh(M()));
};
