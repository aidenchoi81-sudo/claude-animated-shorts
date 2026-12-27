// The people (and two monkeys), what they carry, and drawn effects. Every helper returns a Card for world.card().
import { Pen, type P2, INK, type Outfit, type FrontOpts, type SideOpts, type Expr, bodyFront, bodySide, curve, rad, rnd } from "../../../templates/bridge/toon";
import { HELD as OLD, blast, geyser, gull, smoke, type Card } from "../postmaster/cast";
import type { V3 } from "../postmaster/kit";

export type { Card, Expr };
const GOLD = "#e8c45a", W = "#f6f2e6", NAVY = "#2d3a66";
const hair = (h: string, hairline = 0.3) => ({ hat: "hair", hairline, hair: h });
export const O = {
  captain: { jacket: W, pants: "#ece6d6", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, skin: "#ffd9b8", moustache: "#7a4a2a" },
  dekker: { jacket: W, pants: "#ece6d6", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, skin: "#f5c9a0", build: "stout" },
  dekkerOld: { jacket: "#6b7080", pants: "#4a4f5e", boots: INK, ...hair("#b8b4ae"), buttons: "#3a3f4c", skin: "#f5c9a0", build: "stout" },
  admiral: { jacket: "#2f3f73", pants: "#2d3452", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, moustache: "#f4f1ea", skin: "#ffd2b4", build: "stout" },
  judge: { jacket: "#2f3f73", pants: "#2d3452", boots: INK, ...hair("#8f8a88"), buttons: GOLD, skin: "#ffe2c2" },
  mate: { jacket: "#e9e4d4", pants: NAVY, boots: INK, hat: "beanie", cap: "#2f4070", skin: "#ffe2c2", moustache: "#c98f4a" },
  sailorA: { jacket: "#f3efe2", pants: NAVY, boots: INK, hat: "beanie", cap: "#2f4070", skin: "#ffe2c2" },
  sailorB: { jacket: "#7fa3cc", pants: NAVY, boots: INK, hat: "beanie", cap: "#f3efe2", skin: "#f5c9a0", moustache: "#5a3b22" },
  sailorC: { jacket: "#f3efe2", pants: "#5b6a8c", boots: INK, ...hair("#d9a45a"), skin: "#ffd6b8" },
  sailorD: { jacket: "#c8d3dc", pants: NAVY, boots: INK, hat: "beanie", cap: "#8a3a3c", skin: "#ffe2c2", build: "stout" },
  javaA: { jacket: "#f3efe2", pants: NAVY, boots: INK, hat: "beanie", cap: "#2f4070", skin: "#c48a5c" },
  javaB: { jacket: "#f3efe2", pants: NAVY, boots: INK, ...hair("#231a20"), skin: "#b87f54" },
  merchant: { jacket: "#c8743f", pants: "#4a4f5e", boots: INK, hat: "beanie", cap: "#3f5a4a", skin: "#ffd6b8", moustache: "#8a8078" },
  fulco: { jacket: "#4f7fae", pants: "#41668c", boots: INK, ...hair("#c98f3f"), skin: "#ffe2c2", buttons: "#dfe6ea" },
  fulcoOld: { jacket: "#8a5a5c", pants: "#4a4f5e", boots: INK, ...hair("#f1eee6"), skin: "#ffe2c2", buttons: "#f2ecdf" },
  pilot: { jacket: "#7a5a3a", pants: "#4a4636", boots: INK, hat: "beanie", cap: "#5a3b22", skin: "#f3cfa6", buttons: "#3a2a1c" },
  envoy: { jacket: "#8a2f4a", pants: "#3a2a4a", boots: "#a87048", hat: "beanie", cap: "#1f1c28", dress: "#c9893f", skin: "#b87f54", buttons: GOLD, moustache: "#231a20" },
  envoyB: { jacket: "#2f6d6a", pants: "#3a2a4a", boots: "#a87048", hat: "beanie", cap: "#1f1c28", dress: "#7a4a2c", skin: "#a87048", buttons: GOLD },
  villager: { jacket: "#e8b84a", pants: "#6b452c", boots: "#a87048", ...hair("#231a20"), dress: "#9a4a5a", skin: "#b87f54" },
  aussieA: { jacket: "#d9c08a", pants: "#8a7a4c", boots: INK, hat: "peaked", cap: "#c9ab6b", skin: "#ffd2b4", moustache: "#c8683a" },
  aussieB: { jacket: "#8fb8a8", pants: "#5b4a3c", boots: INK, ...hair("#8a4a2a"), skin: "#ffd6b8" },
  aussieC: { jacket: "#d98f72", pants: "#6f5b8f", boots: INK, hat: "bonnet", dress: "#d98f72", skin: "#ffe2c2" },
  chapman: { jacket: "#33457c", pants: "#2d3452", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, skin: "#ffd2b4", moustache: "#3a2a20" },
  visitorA: { jacket: "#e07a4a", pants: "#3f5f8a", boots: "#f3efe2", ...hair("#5a3b22"), skin: "#ffe2c2" },
  visitorB: { jacket: "#4fa39a", pants: "#4a4f5e", boots: "#f3efe2", ...hair("#231a20"), skin: "#8f5f3f" },
  kid: { jacket: "#f2c23f", pants: "#3f5f8a", boots: "#c8483f", ...hair("#c98f3f"), skin: "#ffe2c2", build: "kid" },
} satisfies Record<string, Outfit>;
export type Who = keyof typeof O;

const leaf = (p: Pen, x: number, y: number, a: number, L: number, u: number, c: string) => { const X = (d: number, s: number): P2 => [x + (Math.cos(a) * d - Math.sin(a) * s) * u, y + (Math.sin(a) * d + Math.cos(a) * s) * u]; p.poly([...curve(X(0, 0), X(L * 0.45, -L * 0.3), X(L, 0), 6), ...curve(X(L, 0), X(L * 0.45, L * 0.3), X(0, 0), 6)], c, 1.8 * u); };
const LG = ["#4f9a45", "#3a7d4a", "#6fa544", "#2f7a48"];
const branch = (p: Pen, x: number, y: number, a: number, L: number, u: number, s = 0) => { const X = (d: number): P2 => [x + Math.cos(a) * d * u, y + Math.sin(a) * d * u]; p.stroke([X(-14), X(L)], 3.4 * u, "#7a5236"); for (let i = 0; i < 9; i++) { const d = 10 + (i / 9) * (L - 8), [lx, ly] = X(d), sg = i % 2 ? 1 : -1; leaf(p, lx, ly, a + sg * (0.75 + 0.2 * rnd(i, s)), 24 - i * 0.8, u, LG[(i + s) % 4]); } const e = X(L); leaf(p, e[0], e[1], a, 22, u, LG[s % 4]); };
type Hold = (p: Pen, l: P2, r: P2, u: number, k: number) => void;
const pic = (kind: "queen" | "king" | "star"): Hold => (p, l, r, u) => { const cx = (l[0] + r[0]) / 2, y = Math.min(l[1], r[1]), w = 27 * u, h = 36 * u, B = { queen: "#7f3a4a", king: "#3a5a6b", star: "#e8b0b8" }[kind], H = { queen: "#cfcac4", king: "#6b4a30", star: "#c8552f" }[kind], C = { queen: "#f0e9da", king: "#25386f", star: "#2f8a78" }[kind];
  p.poly([[cx - w, y - h], [cx + w, y - h], [cx + w, y + h], [cx - w, y + h]], "#d9a441", 2.6 * u); p.poly([[cx - w + 5 * u, y - h + 5 * u], [cx + w - 5 * u, y - h + 5 * u], [cx + w - 5 * u, y + h - 5 * u], [cx - w + 5 * u, y + h - 5 * u]], B, 1.6 * u);
  p.poly([[cx - 17 * u, y + h - 6 * u], [cx - 12 * u, y + 12 * u], [cx + 12 * u, y + 12 * u], [cx + 17 * u, y + h - 6 * u]], C, 2 * u); p.ell(cx, y - 5 * u, 14.5 * u, 16 * u, H, 2 * u); p.ell(cx, y - 2 * u, 10.5 * u, 13 * u, "#ffdcc0", 1.8 * u); for (const s of [-1, 1]) p.dot(cx + s * 4 * u, y - 3 * u, 1.5 * u); p.arc(cx, y + 2 * u, 3.5 * u, 3 * u, 20, 160, 1.5 * u); if (kind === "queen") p.poly([[cx - 9 * u, y - 18 * u], [cx - 9 * u, y - 26 * u], [cx - 4 * u, y - 21 * u], [cx, y - 28 * u], [cx + 4 * u, y - 21 * u], [cx + 9 * u, y - 26 * u], [cx + 9 * u, y - 18 * u]], "#f2c94a", 1.6 * u); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); };
const HELD: Record<string, Hold> = {
  ...OLD,
  branch: (p, _l, [x, y], u, k) => { branch(p, x, y, -1.25 + 0.35 * k, 74, u, 1); p.dot(x, y, 5.5 * u); },
  bundle: (p, l, r, u) => { const cx = (l[0] + r[0]) / 2, cy = (l[1] + r[1]) / 2; for (let i = 0; i < 5; i++) branch(p, cx + (i - 2) * 11 * u, cy + 4 * u, -1.57 + (i - 2) * 0.3, 56 + 8 * rnd(i, 3), u, i); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  twigs: (p, l, r, u) => { branch(p, l[0], l[1], -2.0, 58, u, 2); branch(p, r[0], r[1], -1.1, 58, u, 3); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  saw: (p, _l, [x, y], u) => { p.poly([[x - 4 * u, y - 5 * u], [x - 62 * u, y - 9 * u], [x - 62 * u, y + 2 * u], [x - 4 * u, y + 7 * u]], "#c9d2da", 2 * u); for (let i = 0; i < 8; i++) p.stroke([[x - (10 + i * 7) * u, y + 5 * u], [x - (13 + i * 7) * u, y + 9 * u]], 1.6 * u); p.band([[x - 2 * u, y - 6 * u], [x + 9 * u, y + 5 * u]], "#8a5a34", 10 * u, 1.8 * u, "round"); p.dot(x, y, 5.5 * u); },
  brush: (p, _l, [x, y], u) => { p.band([[x, y + 10 * u], [x, y - 26 * u]], "#c98f4a", 4 * u, 1.6 * u, "round"); p.poly([[x - 9 * u, y - 26 * u], [x + 9 * u, y - 26 * u], [x + 8 * u, y - 44 * u], [x - 8 * u, y - 44 * u]], "#4f7a3c", 2 * u); p.poly([[x - 10 * u, y - 24 * u], [x + 10 * u, y - 24 * u], [x + 10 * u, y - 30 * u], [x - 10 * u, y - 30 * u]], "#b8c0c8", 1.8 * u); p.dot(x, y, 5.5 * u); },
  coconuts: (p, l, r, u) => { const cx = (l[0] + r[0]) / 2, cy = (l[1] + r[1]) / 2; for (const [dx, dy, s] of [[-15, 0, 15], [15, 0, 15], [0, -4, 16], [-8, -20, 14], [9, -21, 14]] as const) { p.ell(cx + dx * u, cy + dy * u, s * u, s * u, "#7a4f30", 2.2 * u); for (const d of [-3, 3]) p.dot(cx + (dx + d) * u, cy + (dy - 3) * u, 1.3 * u); } p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  coconut: (p, _l, [x, y], u) => { p.ell(x, y - 12 * u, 15 * u, 15 * u, "#7a4f30", 2.2 * u); for (const [a, b] of [[-4, -4], [4, -4], [0, 3]]) p.dot(x + a * u, y - 12 * u + b * u, 1.6 * u); p.dot(x, y + 2 * u, 5.5 * u); },
  bucket: (p, _l, [x, y], u) => { p.arc(x, y + 14 * u, 13 * u, 15 * u, 180, 360, 2.2 * u); p.poly([[x - 14 * u, y + 13 * u], [x + 14 * u, y + 13 * u], [x + 11 * u, y + 38 * u], [x - 11 * u, y + 38 * u]], "#9fb0bc", 2.4 * u); p.ell(x, y + 13 * u, 14 * u, 4 * u, "#6fc4e4", 2 * u); p.dot(x, y, 5.5 * u); },
  pan: (p, _l, [x, y], u) => { p.band([[x, y], [x - 20 * u, y - 4 * u]], "#3a3d47", 5 * u, 1.6 * u, "round"); p.ell(x - 38 * u, y - 6 * u, 20 * u, 6.5 * u, "#3a3d47", 2.2 * u); p.ell(x - 38 * u, y - 8 * u, 11 * u, 3.6 * u, "#fff8e6", 1.6 * u); p.ell(x - 37 * u, y - 9 * u, 4 * u, 2 * u, "#f2b632", 0); p.dot(x, y, 5.5 * u); },
  compass: (p, l, r, u) => { const cx = (l[0] + r[0]) / 2, cy = (l[1] + r[1]) / 2; p.ell(cx, cy, 26 * u, 26 * u, "#d9a441", 2.6 * u); p.ell(cx, cy, 20 * u, 20 * u, "#f7f3ea", 2 * u); p.poly([[cx - 4 * u, cy], [cx, cy - 17 * u], [cx + 4 * u, cy]], "#c8323a", 1 * u); p.poly([[cx - 4 * u, cy], [cx, cy + 17 * u], [cx + 4 * u, cy]], "#3a4a5a", 1 * u); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  chartpaper: (p, l, r, u) => { p.poly([[l[0] - 4 * u, l[1] - 22 * u], [r[0] + 4 * u, r[1] - 24 * u], [r[0] + 6 * u, r[1] + 18 * u], [l[0] - 6 * u, l[1] + 20 * u]], "#e9dfc0", 2.4 * u); p.poly([[l[0] + 6 * u, l[1] - 8 * u], [l[0] + 30 * u, l[1] - 14 * u], [l[0] + 34 * u, l[1] - 2 * u], [l[0] + 12 * u, l[1] + 6 * u]], "#8fae62", 1.6 * u); p.stroke([[l[0] + 24 * u, l[1] + 4 * u], [r[0] - 14 * u, r[1] + 8 * u]], 2 * u, "#c8323a"); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  medal: (p, _l, [x, y], u) => { p.poly([[x - 8 * u, y], [x + 8 * u, y], [x + 5 * u, y + 20 * u], [x - 5 * u, y + 20 * u]], "#e88f3a", 2 * u); p.ell(x, y + 29 * u, 11 * u, 11 * u, "#e8c45a", 2.2 * u); p.stroke([[x - 6 * u, y + 29 * u], [x + 6 * u, y + 29 * u]], 2 * u, "#a8782a"); p.stroke([[x, y + 23 * u], [x, y + 35 * u]], 2 * u, "#a8782a"); p.dot(x, y, 5.5 * u); },
  kitbag: (p, _l, [x, y], u) => { p.ell(x, y + 30 * u, 17 * u, 30 * u, "#e4d9b8", 2.6 * u); p.stroke([[x - 9 * u, y + 5 * u], [x + 9 * u, y + 5 * u]], 2.4 * u); p.dot(x, y, 5.5 * u); },
  bomb: (p, l, r, u) => { const cx = (l[0] + r[0]) / 2, cy = (l[1] + r[1]) / 2; for (const d of [-14, 0, 14]) p.band([[cx + d * u, cy + 14 * u], [cx + d * u, cy - 24 * u]], "#c8483f", 11 * u, 2 * u); p.ell(cx, cy - 4 * u, 14 * u, 14 * u, "#f7f3ea", 2.4 * u); p.stroke([[cx, cy - 4 * u], [cx, cy - 13 * u]], 2 * u); p.stroke([[cx, cy - 4 * u], [cx + 6 * u, cy - 1 * u]], 2 * u); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  phones: () => undefined, queen: pic("queen"), king: pic("king"), star: pic("star"),
};
/** leaves stuck on a head; drawn from the hand height, since the pen only passes the hands on */
const leafHat = (p: Pen, chinY: number, u: number, big: number) => { for (let i = 0; i < 9; i++) { const a = -1.57 + (i - 4) * 0.27, x = 300 + (i - 4) * 9 * u; leaf(p, x, chinY - 88 * u, a, (34 + 10 * rnd(i, 4)) * big, u, LG[i % 4]); } };

const SU = 0.0032, q = (v: number, n: number) => Math.round(v * n) / n;
let F = 0; export const setClock = (t: number) => { F = Math.round(t * 30); };
const lid = (seed: number) => { let t = 14 + 40 * rnd(seed, 40), i = 0; const f = F % 9000; while (t < f - 4) t += 32 + 44 * rnd(seed + (i++ % 400), 41); const n = f - Math.floor(t); return n >= 0 && n < 4 ? (n === 0 || n === 3 ? 0.5 : 1) : 0; };
export type Extra = { held?: string; k?: number; s?: number; tint?: string; ship?: string; roll?: number; mirror?: boolean; res?: number; blink?: boolean; leaves?: number };
export const front = (who: Who, seed: number, at: V3, o: FrontOpts = {}, x: Extra = {}): Card => {
  const fo: FrontOpts = { mode: "stand", seed, blink: x.blink === false ? 0 : lid(seed), ...o };
  if ((x.held || x.leaves) && !fo.hands) fo.hands = [[-34, 0.86], [34, 0.86]];
  if (fo.hands) fo.hands = fo.hands.map(([a, b]) => [q(a, 1), q(b, 40)]) as [P2, P2];
  if (fo.phase !== undefined) fo.phase = q(fo.phase, 48); if (fo.tilt !== undefined) fo.tilt = q(fo.tilt, 2); if (fo.headTilt !== undefined) fo.headTilt = q(fo.headTilt, 2);
  const hk = q(x.k ?? 0, 20), s = x.s ?? 1, h = x.held, lv = x.leaves ?? 0, y0 = fo.hands?.[0][1] ?? 0;
  return { key: `f|${who}|${JSON.stringify(fo)}|${h}|${hk}|${lv}`, cw: 800, ch: 1100, k: x.res ?? 0.8, at, w: 800 * SU * s, h: 1100 * SU * s, pivot: 25 / 1100, roll: x.roll, tint: x.tint, ship: x.ship, mirror: x.mirror,
    draw: (p) => { p.g.translate(100, 100); bodyFront(p, O[who], { ...fo, held: h || lv ? (pp, l, r, u) => { if (lv) leafHat(pp, l[1] - y0 * 104 * u, u, lv); if (h) HELD[h](pp, l, r, u, hk); } : undefined }); } };
};
export const side = (who: Who, seed: number, at: V3, o: SideOpts, x: Extra = {}): Card => {
  const so: SideOpts = { seed, blink: lid(seed), ...o, phase: q(o.phase ?? 0, 48) }, s = x.s ?? 1;
  return { key: `s|${who}|${JSON.stringify(so)}`, cw: 800, ch: 1100, k: x.res ?? 0.8, at, w: 800 * SU * s, h: 1100 * SU * s, pivot: 25 / 1100, tint: x.tint, ship: x.ship, mirror: x.mirror, roll: x.roll, draw: (p) => { p.g.translate(100, 100); bodySide(p, O[who], so); } };
};
export const wob = (t: number, sp: number, p = 0) => Math.sin(t * sp + p);
/** jumping, waving */
export const cheer = (who: Who, seed: number, at: V3, t: number, x: Extra & { expr?: Expr } = {}): Card => { const a = wob(t, 8.5, seed); return front(who, seed, [at[0], at[1] + 0.09 * Math.max(0, a), at[2]], { expr: x.expr ?? "grin", hands: [[-70 - 5 * a, -0.55 - 0.18 * a], [70 - 5 * a, -0.55 + 0.18 * a]], tilt: 3 * a }, x); };

// ---------------- drawn effects ----------------
export const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, o: Partial<Card> = {}): Card => ({ key, cw, ch, k: 1, draw, at, w, h: (w * ch) / cw, pivot: 0.5, tint: "#ffffff", ...o });
const q24 = (t: number) => q(Math.max(0, Math.min(1, t)), 24);
export const boom = (at: V3, t: number, w: number): Card[] => (t > 0 && t < 1 ? [fx(`blast${q24(t)}`, 500, 500, (p) => blast(p, q24(t)), at, w, { order: 5 })] : []);
export const splash = (at: V3, t: number, w: number): Card[] => (t > 0 && t < 1 ? [fx(`gey${q24(t)}`, 800, 800, (p) => geyser(p, q24(t)), at, w, { pivot: 0.05, order: 4, tint: undefined })] : []);
export const puff = (at: V3, t: number, w: number, cols: [string, string] = ["#5b5566", "#6f6a7a"], tint = "#ffffff"): Card[] => (t > 0 && t < 1 ? [fx(`smk${cols[0]}${q24(t)}`, 500, 500, (p) => smoke(p, q24(t), cols), at, w * (0.7 + 0.6 * t), { order: 4, tint })] : []);
/** a rising column of smoke puffs */
export const plume = (at: V3, t: number, w: number, h: number, cols?: [string, string], tint?: string): Card[] => Array.from({ length: 7 }, (_, i) => { const u = (((t * 0.16 + i / 7) % 1) + 1) % 1; return puff([at[0] + u * h * 0.35 + Math.sin(i * 3 + t) * 0.3, at[1] + u * h, at[2] - 0.05 * i], 0.12 + 0.86 * u, w * (0.5 + 1.0 * u), cols, tint); }).flat();
export const bird = (at: V3, t: number, w: number, shock = false): Card => { const f = q(wob(t, 9), 6); return fx(`gull${f}${shock}`, 500, 360, (p) => gull(p, f, shock), at, w); };
export const blob = (at: V3, w = 0.95, ship?: string): Card => fx("blob", 128, 64, (p) => { const g = p.g.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, "rgba(14,10,34,.55)"); g.addColorStop(0.55, "rgba(14,10,34,.34)"); g.addColorStop(1, "rgba(14,10,34,0)"); p.g.save(); p.g.scale(1, 0.5); p.g.fillStyle = g; p.g.fillRect(0, 0, 128, 128); p.g.restore(); }, [at[0], at[1] + 0.03, at[2]], w, { flat: true, soft: true, ship });
/** the plane's shadow sliding over the water */
export const planeShadow = (at: V3, w: number, yaw = 0, a = 0.5): Card => fx(`psh${a}`, 512, 512, (p) => { const g = p.g; g.fillStyle = `rgba(8,20,40,${a})`; g.beginPath(); g.ellipse(256, 256, 190, 34, 0, 0, 7); g.ellipse(300, 256, 40, 235, 0, 0, 7); g.ellipse(86, 256, 22, 80, 0, 0, 7); g.fill(); }, at, w, { flat: true, soft: true, roll: yaw });
export const mark = (kind: "?" | "!" | "..." | "x" | "tick", at: V3, w: number, col = "#fff6df"): Card => fx(`mk${kind}${col}`, 300, 300, (p) => { const g = p.g; if (kind === "x" || kind === "tick") { const s: P2[][] = kind === "x" ? [[[70, 70], [230, 230]], [[230, 70], [70, 230]]] : [[[60, 160], [125, 225], [245, 80]]]; for (const k of s) p.stroke(k, 66); for (const k of s) p.stroke(k, 42, col); return; } g.font = "240px Anton"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 34; g.strokeStyle = INK; g.strokeText(kind, 150, 160); g.fillStyle = col; g.fillText(kind, 150, 160); }, at, w, { order: 7 });
/** a monkey, sitting or hanging on */
export const monkey = (at: V3, t: number, w: number, o: { seed?: number; mood?: "calm" | "happy" | "shock"; mirror?: boolean; ship?: string; tint?: string } = {}): Card => {
  const tail = q(wob(t, 3, o.seed), 5), arm = o.mood === "happy" ? q(wob(t, 10, o.seed), 4) : 0, bl = lid((o.seed ?? 1) + 60) >= 1;
  return fx(`mky${tail}${arm}${o.mood}${bl}`, 500, 560, (p) => {
    const B = "#8a5f3f", L = "#eac79a"; p.stroke([...curve([330, 470], [450, 460], [440, 360 + 20 * tail], 10), ...curve([440, 360 + 20 * tail], [430, 290], [470, 270 + 24 * tail], 8)], 24); p.stroke([...curve([330, 470], [450, 460], [440, 360 + 20 * tail], 10), ...curve([440, 360 + 20 * tail], [430, 290], [470, 270 + 24 * tail], 8)], 12, B);
    for (const s of [-1, 1]) p.ell(250 + s * 72, 508, 58, 26, B, 9); p.ell(250, 425, 92, 100, B, 10); p.ell(250, 440, 56, 72, L, 0);
    for (const s of [-1, 1]) { const h: P2 = arm || o.mood === "happy" ? [250 + s * 175, 250 + s * arm * 26] : [250 + s * 60, 440]; for (const [w2, c] of [[34, INK], [18, B]] as const) p.stroke(curve([250 + s * 78, 372], [250 + s * 150, 400], h, 8), w2, c); p.ell(h[0], h[1], 18, 18, L, 7); }
    for (const s of [-1, 1]) { p.ell(250 + s * 118, 215, 44, 46, B, 9); p.ell(250 + s * 118, 215, 24, 26, L, 0); } p.ell(250, 215, 116, 112, B, 10); p.ell(250 - 36, 200, 48, 52, L, 0); p.ell(250 + 36, 200, 48, 52, L, 0); p.ell(250, 258, 74, 52, L, 0);
    for (const s of [-1, 1]) if (o.mood === "shock") { p.ell(250 + s * 36, 198, 25, 27, "#ffffff", 6); p.dot(250 + s * 36, 200, 8); } else if (bl) p.stroke([[250 + s * 36 - 14, 202], [250 + s * 36 + 14, 202]], 7); else p.ell(250 + s * 36, 200, 11, 15, INK, 0);
    p.dot(242, 240, 4); p.dot(258, 240, 4); if (o.mood === "shock") p.ell(250, 278, 14, 16, "#5a1e28", 5); else p.arc(250, 254, 32, 24, 20, 160, 7);
  }, at, w, { pivot: 0.05, mirror: o.mirror, ship: o.ship, tint: o.tint ?? "#fffaf2", order: 2 });
};
/** a sailor on a bicycle, riding to the right (seen from the side) */
export const cyclist = (at: V3, t: number, w: number): Card => { const ph = q((t * 1.5) % 1, 16); return fx(`cyc${ph}`, 900, 800, (p) => {
  const wheel = (x: number) => { p.ell(x, 640, 122, 122, null, 26); p.ell(x, 640, 122, 122, null, 6); p.g.strokeStyle = "#cfd6dc"; for (let i = 0; i < 6; i++) { const a = ph * 6.28 + i * 1.047; p.stroke([[x + 110 * Math.cos(a), 640 + 110 * Math.sin(a)], [x - 110 * Math.cos(a), 640 - 110 * Math.sin(a)]], 3, "#5b6170"); } p.dot(x, 640, 14); };
  wheel(230); wheel(650); const bb: P2 = [410, 640], seat: P2 = [350, 440], head: P2 = [590, 430], foot = (o: number): P2 => { const a = ph * 6.28 + o; return [bb[0] + 48 * Math.cos(a), bb[1] + 48 * Math.sin(a)]; };
  const leg = (o: number, c: string) => { const f = foot(o), hip: P2 = [345, 405], k: P2 = [(hip[0] + f[0]) / 2 + 78, (hip[1] + f[1]) / 2 - 34]; p.stroke(curve(hip, k, f), 34); p.stroke(curve(hip, k, f), 20, c); p.stroke([[f[0] - 12, f[1] + 6], [f[0] + 40, f[1] + 6]], 24); };
  leg(3.14, "#25305a"); for (const [w2, c] of [[22, INK], [12, "#c8483f"]] as const) { p.stroke([[230, 640], bb, head, seat, bb], w2, c); p.stroke([[230, 640], seat], w2, c); p.stroke([[650, 640], head, [580, 385]], w2, c); } p.stroke([[580, 385], [530, 372]], 18); p.stroke([[318, 430], [385, 430]], 30);
  p.g.save(); p.g.translate(60, -500); p.g.beginPath(); p.g.rect(0, 0, 800, 926); p.g.clip(); bodySide(p, O.sailorA, { mode: "stand", expr: "whistle", seed: 4 }); p.g.restore(); leg(0, "#2d3a66"); for (const [w2, c] of [[24, INK], [13, "#d8d3c4"]] as const) p.stroke(curve([390, 270], [450, 390], [540, 376], 8), w2, c); p.dot(540, 376, 15);
}, at, w, { pivot: 0.06, tint: "#fffaf2" }); };
/** text lying on the map or standing in the scene */
export const sign = (txt: string, at: V3, w: number, o: { col?: string; line?: string; flat?: boolean; size?: number; tint?: string } = {}): Card => fx(`sg${txt}${o.col}${o.line}`, 900, 220, (p) => { const g = p.g; let s = 170; g.font = `${s}px Anton`; while (g.measureText(txt).width > 850) g.font = `${(s -= 6)}px Anton`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = o.line ?? INK; g.strokeText(txt, 450, 118); g.fillStyle = o.col ?? "#ffffff"; g.fillText(txt, 450, 118); }, at, w, { flat: o.flat ?? false, order: 8, soft: true });
export { rad, rnd };
