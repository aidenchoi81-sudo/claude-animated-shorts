// Models for the Napoleon short: the superyacht, its party deck, the prison rock, a frigate, a jet ski, a meadow. Ships: bow to +x, waterline y = 0.
import * as THREE from "three";
import { Kit, type HullOpts, type V3, deckAt, deckGeo, foamGeo, hull, sideZ } from "../postmaster/kit";
import { lit } from "../postmaster/mats";
import { planks, seeded } from "../postmaster/paint";
import { palm, plane } from "../postmaster/sets";
import { NOINK } from "../../../templates/bridge/ink";
import { soft } from "../crijnssen/mats";
import { art } from "../crijnssen/art";

const M = () => lit({ colors: true });
const noink = <T extends THREE.Object3D>(o: T) => { o.layers.set(NOINK); return o; };
const group = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); return g; };
const W = "#e4e8ec", GLASS = "#1b2747", GOLD = "#d9b45a";
const glass = (w: number, h: number, at: V3, yaw = 0) => { const m = noink(new THREE.Mesh(new THREE.PlaneGeometry(w, h), soft(null, { color: "#bfeaf8", opacity: 0.32 }))); m.position.set(...at); m.rotation.y = yaw; return m; };
/** side outline pushed out to a width, centred on z = 0 */
const slab = (pts: [number, number][], w: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); return g; };

export const YA: HullOpts = { len: 90, beam: 15, deck: 5, draft: 2, sheer: 3, bulwark: 0.7, bow: 0.46, stern: 0.1, rake: 0.1, bands: [[0.24, "#a83a36"], [0.3, "#1d2a4c"], [0.74, W], [0.8, "#2f6fb0"], [1, W]] };
export const yaDeck = (x: number) => deckAt(YA, x);
/** heights of the three upper decks */
export const TOP = [5 + 4.75, 5 + 9.1, 5 + 13.1];
export const yacht = () => {
  const k = new Kit(), D = 5, o = new THREE.Group(); hull(k, YA);
  const tier = (x0: number, x1: number, y: number, h: number, w: number) => {
    const f = h * 1.15; k.add(slab([[x0, 0], [x1, 0], [x1 - f, h], [x0 + 1, h]], w), W, [0, y, 0]);
    k.add(slab([[x0 + 1.6, h * 0.34], [x1 - f * 0.34 + 0.1, h * 0.34], [x1 - f * 0.8 + 0.1, h * 0.8], [x0 + 2.2, h * 0.8]], w + 0.16), GLASS, [0, y, 0]);
    for (let x = x0 + 6; x < x1 - f; x += 5.5) k.box(0.35, h * 0.5, w + 0.26, W, [x, y + h * 0.57, 0], [0, 0, 0.25]);
    k.box(x1 - x0 - f + 3, 0.3, w + 1.5, "#e9edf0", [(x0 + x1 - f) / 2 - 1.2, y + h + 0.12, 0]); k.box(x1 - x0 - f + 3.1, 0.1, w + 1.6, GOLD, [(x0 + x1 - f) / 2 - 1.2, y + h - 0.08, 0]);
  };
  tier(-32, 24, D, 4.6, 12.4); tier(-25, 15, TOP[0], 4.2, 10.6); tier(-15, 6, TOP[1], 3.8, 8.4);
  // radar arch, domes, mast
  k.add(slab([[-11, 0], [-7.5, 0], [-9.5, 3.4], [-12, 3.4]], 7.6), W, [0, TOP[2], 0]); k.box(5, 0.35, 8.4, "#e9edf0", [-10.4, TOP[2] + 3.5, 0]); for (const z of [-2.6, 2.6]) k.ball(1.15, "#ffffff", [-10.4, TOP[2] + 4.6, z]); k.cyl(0.1, 0.18, 5, W, [-9.4, TOP[2] + 6, 0]); k.box(0.3, 0.3, 3.4, "#33405e", [-9.4, TOP[2] + 6.6, 0]);
  // horn on the wheelhouse roof
  k.add(new THREE.CylinderGeometry(0.9, 0.2, 2.2, 18), GOLD, [1, TOP[2] + 1, 0], [0, 0, -Math.PI / 2]);
  for (const [y, x0, x1, z] of [[TOP[0] + 0.25, -33, -25, 6.4], [TOP[1] + 0.25, -26, -15, 5.6]] as const) k.rail([[x1, y, z], [x0, y, z], [x0, y, -z], [x1, y, -z]], 1.3, "#cfd8de", 1.8, 0.05);
  k.cyl(4.3, 4.5, 1.1, W, [33.5, yaDeck(33.5) + 0.5, 0], [0, 0, 0], 40); k.cyl(4.1, 4.1, 0.1, "#c79a62", [33.5, yaDeck(33.5) + 1.08, 0], [0, 0, 0], 40); // sun deck on the bow
  for (let x = -34; x <= 26; x += 6) for (const s of [-1, 1]) { const z = sideZ(YA, x, 2.9); k.box(2.8, 0.75, 0.16, GLASS, [x, 2.9, s * z]); }
  for (const s of [-1, 1]) for (const x of [-30.5, -28]) { k.box(2, 0.35, 1.5, "#4fb7c9", [x, TOP[0] + 0.7, s * 3.6]); k.box(0.3, 1.1, 1.5, "#4fb7c9", [x - 1, TOP[0] + 1.1, s * 3.6], [0, 0, 0.5]); }
  k.box(6, 0.5, 11, "#d8dfe4", [-47, 0.8, 0]); // swim platform
  const foam = noink(new THREE.Mesh(foamGeo(YA, 1), soft(null, { color: "#eafcff", opacity: 0.7 }))); foam.position.y = 0.06;
  o.add(k.mesh(M()), new THREE.Mesh(deckGeo(YA), lit({ map: planks("#c79a62") })), foam); return o;
};
/** white V of foam; scale and place it like the ship it belongs to */
export const wake = (len: number, w: number) => () => { const m = noink(new THREE.Mesh(new THREE.PlaneGeometry(len * 1.8, w).rotateX(-Math.PI / 2), soft(art.wake()))); m.position.set(len / 2 - len * 0.9 + 1, 0.09, 0); return group(m); };

/** the party deck: floor at y = 0 from x -13 to 13 and z -8 to 5, open to the sea at the back */
export const deck = () => {
  const k = new Kit(), o = new THREE.Group(); o.add(plane(34, 15, lit({ map: planks("#c79a62") }), [0, 0, -1.5], [-Math.PI / 2, 0, 0], [8, 3.6]));
  k.box(34, 1, 0.5, W, [0, -0.1, -8.6]); k.box(34, 0.14, 0.3, GOLD, [0, 1.95, -8.6]); for (let x = -16; x <= 16; x += 4) k.box(0.18, 1.6, 0.2, "#cfd8de", [x, 1.1, -8.6]); o.add(glass(34, 1.4, [0, 1.1, -8.55]));
  k.box(4, 9, 11, W, [-14.6, 4.5, -3.2]); k.box(0.2, 5, 7, GLASS, [-12.55, 3.6, -3]); for (const z of [-5, -1]) k.box(0.3, 5, 0.3, W, [-12.5, 3.6, z]); k.box(9, 0.5, 13, "#e9edf0", [-12, 9.2, -3]); k.box(9.1, 0.14, 13.1, GOLD, [-12, 8.95, -3]);
  for (const x of [8.5, 12]) { k.box(2.2, 0.5, 4.6, "#4fb7c9", [x, 0.7, -5]); k.box(2.2, 0.4, 1.8, "#4fb7c9", [x, 1.5, -7], [0.7, 0, 0]); k.box(2.3, 0.4, 4.7, W, [x, 0.3, -5]); }
  k.box(34, 1.3, 9, W, [0, -0.72, -1.5]); o.add(k.mesh(M())); return o;
};
/** round tub: rim at y = 1.75, so somebody standing on the deck sits in it up to the chest */
export const tub = () => { const k = new Kit(); k.add(new THREE.CylinderGeometry(3.5, 3.4, 1.7, 40, 1, true), W, [0, 0.85, 0]); k.torus(3.45, 0.28, "#ffffff", [0, 1.72, 0], [Math.PI / 2, 0, 0]); k.cyl(3.54, 3.54, 0.18, GOLD, [0, 1.2, 0], [0, 0, 0], 40); k.cyl(4.4, 4.4, 0.3, "#b98a5a", [0, 0.15, 0], [0, 0, 0], 40); const w = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#6fe0ee" })); w.position.y = 1.5; return group(k.mesh(M()), noink(w)); };
const FOOD = ["#d8343c", "#f2b632", "#6fa544", "#ff8f5a", "#c8743f"];
export const buffet = (eaten: boolean) => () => {
  const k = new Kit(), r = seeded(eaten ? 9 : 4); k.box(9.4, 1.9, 2.4, "#fdfaf2", [0, 0.95, 0]); k.box(9.6, 0.16, 2.6, "#ffffff", [0, 1.95, 0]); for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(0.42, 10, 8, 0, 6.29, 0, 1.57), GOLD, [-4.4 + i * 0.8, 1.87, 1.24], [Math.PI, 0, 0], [1, 0.8, 0.2]);
  const plate = (x: number, z: number) => k.cyl(0.62, 0.45, 0.1, "#ffffff", [x, 2.08, z], [0, 0, 0], 20);
  if (!eaten) { for (let i = 0; i < 6; i++) { const x = -4 + i * 1.6; plate(x, 0.55); for (let j = 0; j < 5; j++) k.ball(0.2 + 0.1 * r(), FOOD[(i + j) % 5], [x + 0.6 * (r() - 0.5), 2.3 + 0.2 * r(), 0.55 + 0.5 * (r() - 0.5)]); } }
  else { for (let i = 0; i < 9; i++) { const x = -4.2 + 8.4 * r(); k.cyl(0.62, 0.45, 0.1, "#ffffff", [x, 2.08 + (i % 3) * 0.12, 0.4 + 0.8 * r()], [0.12 * r(), 0, 0.12 * r()], 20); } for (let i = 0; i < 9; i++) { const x = -4.3 + 8.6 * r(), z = 0.5 + 0.7 * r(); k.bar([x, 2.35, z], [x + 0.6, 2.4, z + 0.2], 0.07, "#fff6e2"); for (const d of [0, 0.6]) k.ball(0.13, "#fff6e2", [x + d, 2.36 + d * 0.08, z + d / 3]); } for (let i = 0; i < 9; i++) { const a = -7 + 14 * r(); k.cyl(0.6, 0.45, 0.1, "#ffffff", [a, 0.12, 1.8 + 1.6 * r()], [0, 0, 0], 20); k.ball(0.14, FOOD[i % 5], [a + 0.9, 0.1, 2 + r()]); } }
  return group(k.mesh(M()));
};
/** steering stand with screens, a wheel and room for the button at [2.1, 2.2, 0.35] */
export const helm = () => { const k = new Kit(); k.box(7, 1.9, 1.7, W, [0, 0.95, 0]); k.box(7.3, 0.25, 2.1, "#33405e", [0, 2.0, 0.05]); k.box(7.1, 0.12, 0.1, GOLD, [0, 1.3, 0.88]); for (const x of [-2.4, -0.7]) { k.box(1.5, 1.05, 0.16, "#1c2340", [x, 2.6, 0.2], [-0.35, 0, 0]); k.box(1.3, 0.85, 0.05, "#58d0e0", [x, 2.62, 0.31], [-0.35, 0, 0]); } k.torus(0.75, 0.1, GOLD, [-1.5, 1.05, 1.05]); for (let i = 0; i < 3; i++) k.box(0.1, 1.4, 0.08, GOLD, [-1.5, 1.05, 1.05], [0, 0, (i * Math.PI) / 3]);
  k.box(1.5, 0.12, 1.4, "#f2c23f", [2.1, 2.17, 0.35]); for (let i = 0; i < 4; i++) k.box(0.16, 0.14, 1.42, "#1b1a26", [1.5 + i * 0.4, 2.175, 0.35]); k.cyl(0.58, 0.62, 0.16, "#d5dade", [2.1, 2.28, 0.35], [0, 0, 0], 28); return group(k.mesh(M())); };
export const button = () => { const k = new Kit(); k.cyl(0.46, 0.48, 0.34, "#e0262e", [0, 0.17, 0], [0, 0, 0], 28); k.add(new THREE.SphereGeometry(0.46, 24, 10, 0, 6.29, 0, 1.57), "#ff3a40", [0, 0.34, 0], [0, 0, 0], [1, 0.35, 1]); return group(k.mesh(M())); };

/** the prison: a sandy rock in the ocean with one hut. Flat ground at y = 0.62, about 9 across */
export const rock = () => {
  const k = new Kit(), g = new Kit(), r = seeded(21); const blob = (R: number, h: number, col: string, y: number) => { const s = new THREE.CylinderGeometry(R * 0.92, R * 1.1, h, 30), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q * 0.8); } s.computeVertexNormals(); k.add(s, col, [0, y, 0]); };
  blob(9, 1.1, "#e8cf9a", 0.08); for (let i = 0; i < 16; i++) { const a = 3.3 + (i / 16) * 2.9; k.add(new THREE.DodecahedronGeometry(0.9 + 1.1 * r()), ["#8f7a6c", "#7d6a62", "#a08a78"][i % 3], [Math.cos(a) * 7.6, 0.6, Math.sin(a) * 5.7], [r() * 3, r() * 3, 0], [1.1, 0.9, 1]); }
  k.box(4.2, 2.9, 3, "#cbbba4", [-4, 2, -2.6]); k.add(new THREE.CylinderGeometry(2.05, 2.05, 4.8, 3), "#8a5a3c", [-4, 4.2, -2.6], [Math.PI / 2, 0, Math.PI / 2], [0.7, 1, 1]); k.box(1.1, 2, 0.1, "#6b4632", [-3.6, 1.6, -1.06]); k.box(0.8, 0.8, 0.1, GLASS, [-5.2, 2.2, -1.06]); for (const d of [-0.2, 0.2]) k.box(0.07, 0.8, 0.14, "#c9ccd2", [-5.2 + d, 2.2, -1.04]);
  palm(g, 5.6, 0.6, -2.6, 6, 5); return group(k.mesh(M()), g.mesh(M()));
};

const FR: HullOpts = { len: 42, beam: 9.5, deck: 5, draft: 1.8, sheer: 1.8, bulwark: 0.9, bow: 0.34, stern: 0.2, rake: 0.05, bands: [[0.32, "#6b3a34"], [0.52, "#2b2834"], [0.76, "#e0b04a"], [1, "#2b2834"]] };
export const frDeck = (x: number) => deckAt(FR, x);
/** Royal Navy ship with every sail set, yards turned so they show from the side */
export const frigate = () => {
  const k = new Kit(), sails = new Kit(), o = new THREE.Group(); hull(k, FR);
  for (let x = -16; x <= 13; x += 3.6) for (const s of [-1, 1]) { const z = sideZ(FR, x, 3); k.box(1.2, 0.95, 0.2, "#17131d", [x, 3.05, s * z]); k.cyl(0.2, 0.24, 1.2, "#3a3d47", [x, 3, s * (z + 0.4)], [Math.PI / 2, 0, 0], 10); }
  const sail = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h, 10, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, v = p.getY(i) / h; p.setZ(i, 1.5 * (1 - 4 * u * u) * (0.75 - v * 0.9)); p.setX(i, p.getX(i) * (1 - 0.14 * v)); } g.computeVertexNormals(); const b = g.clone(); b.scale(-1, 1, 1); b.computeVertexNormals(); return [g]; };
  for (const [x, H, w] of [[12, 23, 10.5], [-0.5, 27, 12], [-13, 20, 9]] as const) {
    k.cyl(0.18, 0.42, H, "#a8743f", [x, 4 + H / 2, 0]); let y = 8.4; for (const [f, hh] of [[1, 0.3], [0.82, 0.25], [0.6, 0.19]] as const) { const h = H * hh, ww = w * f; for (const g of sail(ww, h)) sails.add(g, "#fbf4e2", [x + 0.5, y + h / 2, 0], [0, 0.72, 0]); k.add(new THREE.CylinderGeometry(0.14, 0.14, ww * 1.05, 8), "#8a5a34", [x + 0.3, y + h, 0], [0, 0.72, Math.PI / 2]); y += h + 0.35; } k.cyl(1, 0.7, 0.4, "#8a5a34", [x, 4 + H * 0.62, 0]);
  }
  k.bar([19, 7, 0], [28, 11, 0], 0.24, "#a8743f"); k.bar([27, 10.6, 0], [12, 24, 0], 0.05, "#2a2233", 5); k.bar([12, 26, 0], [-0.5, 30, 0], 0.05, "#2a2233", 5); k.bar([-0.5, 30, 0], [-13, 23, 0], 0.05, "#2a2233", 5); k.box(6, 1.6, 8, "#6b4632", [-17, 6.6, 0]); k.bar([-21, 7, 0], [-23, 13, 0], 0.12, "#efe6d6");
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.1).translate(-2.6, 0, 0), lit({ map: art.flag("british") })); flag.position.set(-22.6, 11.4, 0); const cloth = M(); cloth.side = THREE.DoubleSide; (flag.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
  const foam = noink(new THREE.Mesh(foamGeo(FR, 0.8), soft(null, { color: "#eafcff", opacity: 0.7 }))); foam.position.y = 0.06; o.add(k.mesh(M()), sails.mesh(cloth), new THREE.Mesh(deckGeo(FR), lit({ map: planks("#b08a62") })), flag, foam); return o;
};
/** jet ski; the rider stands at [-0.4, 0.55, 0] */
export const jetski = () => { const k = new Kit(), R = "#e8343c"; k.add(slab([[-2.6, 0], [1.4, 0], [3.1, 0.95], [1.5, 1.2], [-2.6, 0.75]], 1.7), W, [0, 0, 0]); k.add(slab([[-2.2, 0.75], [1.5, 1.15], [2.7, 1], [1.3, 1.95], [0.55, 1.95], [0.1, 1.15], [-2.2, 1.05]], 1.1), R, [0, 0, 0]); k.box(1.9, 0.3, 0.85, "#23232f", [-1.2, 1.2, 0]); k.box(0.16, 0.16, 2.1, "#23232f", [0.75, 2.15, 0]); k.box(0.3, 0.5, 0.4, "#23232f", [0.8, 1.95, 0]); for (const s of [-1, 1]) k.add(slab([[-2.4, 0.3], [1.6, 0.3], [2.3, 0.62], [-2.4, 0.55]], 0.06), "#2f57b0", [0, 0, s * 0.86]); return group(k.mesh(M())); };
/** hunting ground: flat grass, round hills and hedges */
export const meadow = () => {
  const k = new Kit(), r = seeded(33); const p = new THREE.PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2); k.add(p, "#8fb84e", [0, 0, 0]);
  for (let i = 0; i < 9; i++) k.add(new THREE.SphereGeometry(1, 26, 12, 0, 6.29, 0, 1.57), i % 2 ? "#7aa848" : "#6b9a4a", [-90 + i * 23, -1, -70 - 20 * r()], [0, 0, 0], [26 + 10 * r(), 9 + 9 * r(), 20]);
  for (let i = 0; i < 26; i++) { const x = -60 + 120 * r(), z = -34 - 18 * r(), h = 2.4 + 2 * r(); k.cyl(0.25, 0.35, h, "#7a5236", [x, h / 2, z]); for (let j = 0; j < 4; j++) k.ball(1.4 + 0.8 * r(), ["#4f8a42", "#5f9a48", "#3f7a40"][j % 3], [x + 2 * (r() - 0.5), h + 1.4 * r(), z + 1.4 * (r() - 0.5)]); }
  for (let i = 0; i < 90; i++) { const x = -26 + 52 * r(), z = -26 + 44 * r(); k.add(new THREE.ConeGeometry(0.1, 0.5, 4), "#5f8f38", [x, 0.2, z], [0.2, 0, 0.3]); if (i % 3 === 0) k.ball(0.14, ["#f7f3ea", "#f2c23f", "#e8788a"][i % 9 / 3 | 0], [x + 0.3, 0.35, z]); }
  return group(k.mesh(M()));
};
/** a plain wooden stage */
export const wood = (w: number, h: number, d: number) => new Kit().box(w, h, d, "#c79a62", [0, h / 2, 0]).box(w + 0.2, 0.16, d + 0.2, "#f6f7f8", [0, h * 0.8, 0]).mesh(M());
