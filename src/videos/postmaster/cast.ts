// Who is in each shot, drawn with the shared flat-character pen, plus drawn effects (bursts, splashes, smoke, gull, fish).
import { Pen, P2, INK, Outfit, FrontOpts, SideOpts, Expr, bodyFront, bodySide, fxStars, fxRing, mix, curve, rad, rnd } from "../../../templates/bridge/toon";
import type { V3 } from "./kit";
import { CON_X, DEEP_X, FL, GUN, LON_X, QY } from "./sets";
import { FPS, T, clamp01, ease, L, pop, ramp, Shot, W } from "./story";

const GOLD = "#e8c45a";
const O = {
  leader: { jacket: "#b99052", pants: "#4a4636", boots: INK, hat: "peaked", cap: "#8c8250", moustache: "#5a3b22", skin: "#f7d2ae", belt: null, buttons: "#6b4a2a" },
  comA: { jacket: "#71824c", pants: "#3f4636", boots: INK, hat: "beanie", cap: "#2f4070", skin: "#ffe2c2" },
  comB: { jacket: "#64764a", pants: "#3f4636", boots: INK, hat: "beanie", cap: "#4a4f5e", skin: "#c99067", moustache: "#2a201a" },
  comC: { jacket: "#7d8a55", pants: "#3f4636", boots: INK, hat: "beanie", cap: "#7a3a3c", skin: "#f5c9a0", moustache: "#c98f4a" },
  itaA: { jacket: "#f3eee0", pants: "#e4ddcc", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, moustache: "#2a201a", skin: "#f0c59a" },
  itaB: { jacket: "#f3eee0", pants: "#e4ddcc", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, skin: "#f5c9a0", build: "stout" },
  itaC: { jacket: "#f3eee0", pants: "#e4ddcc", boots: INK, hat: "hair", hairline: 0.3, hair: "#2f2430", buttons: GOLD, moustache: "#2f2430", skin: "#f0c59a" },
  gerCap: { jacket: "#3a4a78", pants: "#2d3452", boots: INK, hat: "peaked", cap: "#33406a", buttons: GOLD, moustache: "#d9a45a", skin: "#ffd6b8", build: "stout" },
  gerMate: { jacket: "#3a4a78", pants: "#2d3452", boots: INK, hat: "peaked", cap: "#33406a", buttons: GOLD, skin: "#ffe2c2" },
  watchA: { jacket: "#c8553f", pants: "#33405f", boots: INK, hat: "beanie", cap: "#2d3452", skin: "#ffe2c2", moustache: "#d9a45a" },
  watchB: { jacket: "#4f6f9c", pants: "#33405f", boots: INK, hat: "hair", hairline: 0.3, hair: "#d9a45a", skin: "#ffe2c2" },
  crew: { jacket: "#efe9da", pants: "#33405f", boots: INK, hat: "beanie", cap: "#f7f3ea", skin: "#f0c59a" },
  crewB: { jacket: "#6f94c4", pants: "#33405f", boots: INK, hat: "hair", hairline: 0.3, hair: "#2f2430", skin: "#e0ad80", moustache: "#2f2430" },
  agent: { jacket: "#efe4cc", pants: "#2c2a38", boots: INK, hat: "hair", hairline: 0.3, hair: "#6b452c", sash: "#b8323a", skin: "#ffe2c2" },
  waiter: { jacket: "#2f6d6a", pants: "#2c2a38", boots: INK, hat: "hair", hairline: 0.3, hair: "#241a20", skin: "#c99067", buttons: GOLD },
  guard: { jacket: "#8f9a5c", pants: "#6f7848", boots: INK, hat: "peaked", cap: "#a8323a", belt: "#6b452c", moustache: "#2a201a", skin: "#e8b88c", rifle: true, build: "stout" },
  spy: { jacket: "#c9a873", pants: "#4a4636", boots: INK, hat: "peaked", cap: "#8c8250", moustache: "#5a3b22", skin: "#f7d2ae", belt: null, buttons: "#6b4a2a" },
  gunner: { jacket: "#8f9a5c", pants: "#6f7848", boots: INK, hat: "helmet", cap: "#5f7a5c", moustache: "#2a201a", skin: "#e8b88c", buttons: GOLD },
  night: { jacket: "#f1ece0", pants: "#f1ece0", boots: "#c98f6a", hat: "nightcap", cap: "#c8483f", dress: "#f1ece0", skin: "#e8b88c" },
  nightB: { jacket: "#bcd3ea", pants: "#f1ece0", boots: "#c98f6a", hat: "nightcap", cap: "#4a6fb0", dress: "#bcd3ea", skin: "#c99067", moustache: "#2a201a" },
  consul: { jacket: "#7d5a44", pants: "#3b3f52", boots: INK, hat: "hair", hairline: 0.3, hair: "#b98a4a", skin: "#ffe2c2", buttons: "#4a2f22" },
  admiral: { jacket: "#2f3f73", pants: "#2d3452", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: GOLD, moustache: "#f4f1ea", skin: "#ffd2b4", build: "stout" },
  sailor: { jacket: "#d8bd8c", pants: "#2d3452", boots: INK, hat: "peaked", cap: "#f7f3ea", buttons: "#6b4a2a", skin: "#ffe2c2", moustache: "#a8623a" },
} satisfies Record<string, Outfit>;
type Who = keyof typeof O;

// ---------------- things in hands ----------------
const HELD: Record<string, (p: Pen, l: P2, r: P2, u: number, k: number) => void> = {
  glass: (p, _l, [x, y], u) => { p.stroke([[x, y - 4 * u], [x, y - 16 * u]], 2.4 * u); p.poly([[x - 9 * u, y - 34 * u], [x + 9 * u, y - 34 * u], [x + 6.5 * u, y - 18 * u], [x - 6.5 * u, y - 18 * u]], "#dfe9f2", 2.2 * u); p.poly([[x - 8 * u, y - 28 * u], [x + 8 * u, y - 28 * u], [x + 6 * u, y - 19 * u], [x - 6 * u, y - 19 * u]], "#a8243a", 0); p.dot(x, y, 5.5 * u); },
  bottle: (p, _l, [x, y], u, pour) => { const c = (dx: number, dy: number): P2 => [x + (dx * 0.34 + dy * 0.94) * -u, y + (dx * 0.94 - dy * 0.34) * u]; p.poly([c(-7, -14), c(7, -14), c(7, 16), c(3, 24), c(3, 36), c(-3, 36), c(-3, 24), c(-7, 16)], "#2f6d4a", 2.4 * u); p.poly([c(-7, -6), c(7, -6), c(7, 8), c(-7, 8)], "#f2e4c8", 1.4 * u); const m = c(0, 36); if (!pour) { p.dot(x, y, 5.5 * u); return; } const gx = m[0] - 7 * u, gy = m[1] + 62 * u; p.stroke(curve(m, [m[0] - 6 * u, m[1] + 8 * u], [gx, gy]), 3.4 * u, "#a8243a"); p.stroke([[gx, gy + 6 * u], [gx, gy + 24 * u]], 3 * u); p.ell(gx, gy + 25 * u, 11 * u, 3 * u, "#dfe9f2", 2 * u); p.poly([[gx - 13 * u, gy - 18 * u], [gx + 13 * u, gy - 18 * u], [gx + 9 * u, gy + 7 * u], [gx - 9 * u, gy + 7 * u]], "#dfe9f2", 2.4 * u); p.poly([[gx - 11.5 * u, gy - 10 * u], [gx + 11.5 * u, gy - 10 * u], [gx + 8 * u, gy + 5 * u], [gx - 8 * u, gy + 5 * u]], "#a8243a", 0); p.dot(x, y, 5.5 * u); },
  tommy: (p, l, r, u) => { const a: P2 = [r[0] + 14 * u, r[1] + 5 * u], b: P2 = [l[0] - 26 * u, l[1] - 9 * u]; p.band([a, [r[0] - 4 * u, r[1]]], "#8a5a34", 8 * u, 1.8 * u, "round"); p.band([r, l], "#4a4f5c", 7 * u, 1.8 * u, "round"); p.band([l, b], "#7d848c", 3.4 * u, 1.6 * u, "round"); const m: P2 = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 9 * u]; p.ell(m[0], m[1], 10 * u, 10 * u, "#5b6170", 2.4 * u); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  revolver: (p, [x, y], _r, u) => { p.band([[x, y + 9 * u], [x + 1 * u, y - 3 * u]], "#8a5a34", 7 * u, 1.8 * u, "round"); p.band([[x + 2 * u, y - 7 * u], [x - 30 * u, y - 9 * u]], "#6d7480", 6 * u, 1.8 * u); p.ell(x - 5 * u, y - 6 * u, 7 * u, 6 * u, "#8d949c", 2 * u); p.dot(x, y + 1 * u, 5.5 * u); },
  binocs: (p, l, r, u) => { for (const s of [-1, 1]) { const cx = (l[0] + r[0]) / 2 + s * 13 * u, cy = (l[1] + r[1]) / 2 - 3 * u; p.ell(cx, cy, 13 * u, 13 * u, "#2b2c3f", 2.4 * u); p.ell(cx, cy, 8 * u, 8 * u, "#8fc4ea", 1.8 * u); p.ell(cx - 3 * u, cy - 3 * u, 2.6 * u, 2.6 * u, "#ffffff", 0); } p.dot(l[0], l[1] + 5 * u, 5.5 * u); p.dot(r[0], r[1] + 5 * u, 5.5 * u); },
  lantern: (p, _l, [x, y], u) => { p.arc(x, y + 7 * u, 7 * u, 8 * u, 180, 360, 2 * u); p.ell(x, y + 20 * u, 26 * u, 26 * u, "rgba(255,205,110,.28)", 0); p.poly([[x - 8 * u, y + 9 * u], [x + 8 * u, y + 9 * u], [x + 10 * u, y + 30 * u], [x - 10 * u, y + 30 * u]], "#ffd873", 2.4 * u); p.poly([[x - 11 * u, y + 30 * u], [x + 11 * u, y + 30 * u], [x + 11 * u, y + 34 * u], [x - 11 * u, y + 34 * u]], "#4a4f5c", 2 * u); p.poly([[x - 9 * u, y + 5 * u], [x + 9 * u, y + 5 * u], [x + 9 * u, y + 9 * u], [x - 9 * u, y + 9 * u]], "#4a4f5c", 2 * u); p.dot(x, y, 5.5 * u); },
  mug: (p, _l, [x, y], u) => { p.arc(x + 11 * u, y - 8 * u, 6 * u, 7 * u, -90, 90, 3 * u); p.poly([[x - 9 * u, y - 18 * u], [x + 10 * u, y - 18 * u], [x + 9 * u, y + 3 * u], [x - 8 * u, y + 3 * u]], "#f2ecdf", 2.4 * u); p.stroke([[x - 8 * u, y - 13 * u], [x + 9 * u, y - 13 * u]], 2 * u, "#3a5f8a"); p.dot(x - 2 * u, y, 5.5 * u); },
  paddle: (p, l, r, u) => { const dx = r[0] - l[0], dy = r[1] - l[1], a: P2 = [l[0] - dx * 0.75, l[1] - dy * 0.75], b: P2 = [r[0] + dx * 0.75, r[1] + dy * 0.75]; p.band([a, b], "#c98f4a", 3.6 * u, 1.6 * u, "round"); for (const [q, s] of [[a, -1], [b, 1]] as const) { const n = Math.hypot(dx, dy) || 1, ex = (dx / n) * s, ey = (dy / n) * s; p.ell(q[0] + ex * 12 * u, q[1] + ey * 12 * u, 15 * u, 7.5 * u, "#e0a860", 2.2 * u, 0, 360, (Math.atan2(ey, ex) * 180) / Math.PI); } p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  plunger: (p, l, r, u, k) => { const x = (l[0] + r[0]) / 2, y = (l[1] + r[1]) / 2, y0 = y + (52 - 30 * k) * u; p.stroke([[x, y], [x, y0]], 4.4 * u); p.band([[l[0] - 4 * u, y], [r[0] + 4 * u, y]], "#8a5a34", 6 * u, 1.8 * u, "round"); p.poly([[x - 24 * u, y0], [x + 24 * u, y0], [x + 26 * u, y0 + 38 * u], [x - 26 * u, y0 + 38 * u]], "#c8483f", 3 * u); p.poly([[x - 16 * u, y0 + 9 * u], [x + 16 * u, y0 + 9 * u], [x + 16 * u, y0 + 27 * u], [x - 16 * u, y0 + 27 * u]], "#f2c23f", 2 * u); p.poly([[x + 3 * u, y0 + 11 * u], [x - 6 * u, y0 + 20 * u], [x - 0.5 * u, y0 + 20 * u], [x - 3 * u, y0 + 26 * u], [x + 7 * u, y0 + 17 * u], [x + 1 * u, y0 + 17 * u]], INK, 0); p.dot(l[0], l[1], 5.5 * u); p.dot(r[0], r[1], 5.5 * u); },
  papers: (p, l, _r, u) => { p.poly([[l[0] - 12 * u, l[1] - 26 * u], [l[0] + 14 * u, l[1] - 23 * u], [l[0] + 11 * u, l[1] + 6 * u], [l[0] - 14 * u, l[1] + 3 * u]], "#f7f3ea", 2.2 * u); for (let i = 0; i < 4; i++) p.stroke([[l[0] - 8 * u, l[1] - (19 - i * 5.5) * u], [l[0] + 8 * u, l[1] - (17 - i * 5.5) * u]], 1.4 * u, "#8a8fa0"); p.dot(l[0], l[1], 5.5 * u); },
};

// ---------------- requests ----------------
export type Card = { key: string; cw: number; ch: number; k: number; draw: (p: Pen) => void; at: V3; w: number; h: number; pivot: number; roll?: number; tint?: string; ship?: string; mirror?: boolean; soft?: boolean; flat?: boolean; add?: boolean; order?: number };
const SU = 0.00216;
const q = (v: number, n: number) => Math.round(v * n) / n;
/** blinks: 4 frames, every 1 to 2.5 s, seeded per character */
const lid = (f: number, seed: number) => { let t = 14 + 40 * rnd(seed, 40), i = 0; while (t < f - 4) t += 32 + 44 * rnd(seed + i++, 41); const n = f - Math.floor(t); return n >= 0 && n < 4 ? (n === 0 || n === 3 ? 0.5 : 1) : 0; };
type Extra = { held?: keyof typeof HELD | string; heldK?: number; scale?: number; tint?: string; ship?: string; roll?: number; mirror?: boolean; res?: number; blink?: boolean; back?: boolean };
let F = 0;
const front = (who: Who, seed: number, at: V3, o: FrontOpts, x: Extra = {}): Card => {
  const fo: FrontOpts = { mode: "stand", seed, blink: x.blink === false ? 0 : lid(F, seed), ...o };
  if (fo.hands) fo.hands = fo.hands.map(([a, b]) => [q(a, 2), q(b, 50)]) as [P2, P2];
  if (fo.phase !== undefined) fo.phase = q(fo.phase, 60);
  if (fo.tilt !== undefined) fo.tilt = q(fo.tilt, 2);
  if (fo.headTilt !== undefined) fo.headTilt = q(fo.headTilt, 2);
  const hk = q(x.heldK ?? 0, 20), sc = x.scale ?? 1, h = x.held;
  return { key: `f|${who}|${JSON.stringify(fo)}|${h}|${hk}`, cw: 800, ch: 1100, k: x.res ?? 1, at, w: 800 * SU * sc, h: 1100 * SU * sc, pivot: 25 / 1100, roll: x.roll, tint: x.tint, ship: x.ship, mirror: x.mirror,
    draw: (p) => { p.g.translate(100, 100); bodyFront(p, O[who], { ...fo, held: h ? (pp, l, r, u) => HELD[h](pp, l, r, u, hk) : undefined }); } };
};
const side = (who: Who, seed: number, at: V3, o: SideOpts, x: Extra = {}): Card => {
  const so: SideOpts = { seed, blink: lid(F, seed), ...o, phase: q(o.phase ?? 0, 60) }, sc = x.scale ?? 1;
  return { key: `s|${who}|${JSON.stringify(so)}`, cw: 800, ch: 1100, k: x.res ?? 1, at, w: 800 * SU * sc, h: 1100 * SU * sc, pivot: 25 / 1100, tint: x.tint, ship: x.ship, mirror: x.mirror, roll: x.roll, draw: (p) => { p.g.translate(100, 100); bodySide(p, O[who], so); } };
};
const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, o: Partial<Card> = {}): Card => ({ key, cw, ch, k: 1, draw, at, w, h: (w * ch) / cw, pivot: 0.5, tint: "#ffffff", ...o });

// ---------------- drawn effects ----------------
/** comic blast: a jagged star in three colours that opens fast, then breaks up */
const blast = (p: Pen, t: number) => {
  const e = 1 - (1 - t) ** 3, star = (R: number, k: number, s: number): P2[] => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283 + s, r = R * (i % 2 ? k : 0.86 + 0.28 * rnd(i, 17)); return [250 + r * Math.cos(a), 250 + r * Math.sin(a)]; });
  const R = 70 + 165 * e; p.poly(star(R, 0.66, 0), "#ff6a2a", 9 * (1 - t) + 2); p.poly(star(R * 0.74, 0.68, 0.15), "#ffc23a", 0); if (t < 0.7) p.poly(star(R * 0.46, 0.7, 0.3), "#fff8d8", 0);
};
/** water thrown up by the charge: a lumpy column that climbs, hangs and drops */
const geyser = (p: Pen, t: number) => {
  const H = 640 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.8, w = 120 + 90 * t;
  for (const pass of [0, 1, 2]) { const g = pass ? 0 : 10, col = pass === 0 ? INK : pass === 1 ? "#8fd0f4" : "#e4f6ff", k = pass === 2 ? 0.62 : 1;
    p.poly([[400 - w * k - g, 760], [400 - w * 0.55 * k - g, 760 - H * 0.96], [400 + w * 0.55 * k + g, 760 - H * 0.96], [400 + w * k + g, 760]], col, 0);
    for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5, y = 760 - H * (0.98 - 0.9 * u * u + 0.1 * rnd(i, 5)), r = (46 + 26 * rnd(i, 6)) * k; p.ell(400 + u * 2 * w * 1.1 * k, y + (pass === 2 ? 12 : 0), r + g, r + g, col, 0); }
    for (let i = 0; i < 7; i++) p.ell(400 + (i - 3) * w * 0.42, 765 - 14 * rnd(i, 7), 42 * k + g, 34 * k + g, col, 0); }
  for (let i = 0; i < 12; i++) { const a = rad(200 + 140 * rnd(i, 11)), v = 520 + 260 * rnd(i, 12), y = 500 + Math.sin(a) * v * t + 620 * t * t; if (y < 770 && Math.abs(Math.cos(a)) * v * t * 0.8 > w * 1.3) p.ell(400 + Math.cos(a) * v * t * 0.8, y, 15, 20, "#c4e8fb", 7); }
};
const smoke = (p: Pen, t: number, cols: [string, string]) => { for (const pass of [0, 1]) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + 0.4, d = (40 + 105 * t) * (0.6 + 0.4 * rnd(i, 3)), r = (52 + 38 * rnd(i, 4)) * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75)); if (!i) { const c = 88 + 40 * t; if (t < 0.8) p.ell(250, 250, c + (pass ? 0 : 9), c + (pass ? 0 : 9), pass ? cols[0] : INK, 0); } if (r > 3) p.ell(250 + d * Math.cos(a), 250 + d * Math.sin(a) * 0.85, r + (pass ? 0 : 9), r + (pass ? 0 : 9), pass ? (i % 2 ? cols[0] : cols[1]) : INK, 0); } };
const gull = (p: Pen, flap: number, shock: boolean) => {
  for (const s of [-1, 1]) { const y = 190 - 95 * flap; p.poly([[250 + s * 30, 205], ...curve([250 + s * 40, 185], [250 + s * 130, y - 40], [250 + s * 225, y + 40], 8), ...curve([250 + s * 225, y + 40], [250 + s * 130, y + 34], [250 + s * 35, 245], 8)], "#f4f3ee", 8); p.poly([[250 + s * 180, y + 4], [250 + s * 225, y + 40], [250 + s * 168, y + 42]], "#4a4f5e", 5); }
  p.ell(250, 240, 48, 62, "#ffffff", 9); p.ell(250, 165, 42, 40, "#ffffff", 9);
  for (const s of [-1, 1]) if (shock) { p.ell(250 + s * 17, 156, 14, 15, "#ffffff", 5); p.dot(250 + s * 17, 158, 4.5); } else p.ell(250 + s * 15, 158, 5, 8, INK, 0);
  p.poly([[232, 178], [268, 178], [250, shock ? 212 : 200]], "#f2a93a", 6); for (const s of [-1, 1]) p.stroke([[250 + s * 14, 300], [250 + s * 18, 330]], 7, "#f2a93a");
};
const fish = (p: Pen, wag: number, c: string, shock: boolean) => { p.poly([[90, 150], [30, 95 + wag * 22], [48, 150], [30, 205 + wag * 22]], mix(c, INK, 0.15), 9); p.poly([[170, 82], [215, 40], [262, 78]], mix(c, INK, 0.15), 9); p.ell(200, 150, 125, 76, c, 10); p.arc(228, 150, 36, 58, 110, 250, 6); p.ell(272, 132, 22, 24, "#ffffff", 6); p.dot(278, 134, 8); shock ? p.ell(312, 178, 9, 12, "#5a1e28", 5) : p.arc(300, 172, 16, 12, 20, 150, 7); };
const bubble = (p: Pen) => { p.ell(50, 50, 36, 36, "rgba(210,250,255,.35)", 6); p.ell(38, 38, 8, 8, "#ffffff", 0); };
const tracer = (p: Pen) => { p.g.fillStyle = "#ffb03a"; p.g.beginPath(); p.g.ellipse(20, 100, 13, 95, 0, 0, 7); p.g.fill(); p.g.fillStyle = "#fff6cf"; p.g.beginPath(); p.g.ellipse(20, 90, 6, 76, 0, 0, 7); p.g.fill(); };
const lines = (p: Pen) => { for (let i = 0; i < 5; i++) { const a = rad(-60 + i * 30); p.stroke([[150 + 60 * Math.cos(a - 1.57), 170 + 60 * Math.sin(a - 1.57)], [150 + 125 * Math.cos(a - 1.57), 170 + 125 * Math.sin(a - 1.57)]], 13, "#fff3b0"); } };
const shadow = (at: V3, w = 0.95, ship?: string): Card => fx("blob", 128, 64, (p) => { const g = p.g.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, "rgba(14,10,34,.62)"); g.addColorStop(0.55, "rgba(14,10,34,.4)"); g.addColorStop(1, "rgba(14,10,34,0)"); p.g.save(); p.g.scale(1, 0.5); p.g.fillStyle = g; p.g.fillRect(0, 0, 128, 128); p.g.restore(); }, [at[0], at[1] + 0.02, at[2]], w, { flat: true, soft: true, ship });
const ringFx = (t: number, at: V3, w: number): Card => fx(`ring${q(t, 24)}`, 600, 600, (p) => fxRing(p, q(t, 24)), [at[0], 0.06, at[2]], w, { flat: true });

// ---------------- scenes ----------------
const WARM = "#fff0da", NIGHT = "#c6d0f8", NIGHTW = "#e9dcec", DAY = "#fffaf2";
const wob = (f: number, sp: number, p = 0) => Math.sin((f / FPS) * sp + p);
const DECK = 4.4;

/** the row of officers with their backs to the window */
const diners = (f: number, mood: "merry" | "listen" | "alarm" | "oblivious"): Card[] => {
  const seat: Who[] = ["itaC", "itaA", "gerCap", "itaB", "itaA", "gerMate", "itaC", "itaB", "itaA"];
  return seat.map((who, i) => {
    const x = -3.9 + i * 0.975, sip = (f + i * 37) % 110, up = who === "gerCap" || i % 3 !== 1, e = up ? ramp(sip, 10, 12) * (1 - ramp(sip, 52, 12)) : 0;
    const expr: Expr = mood === "alarm" ? (["shock", "nervous", "shock", "nervous"] as Expr[])[i % 4] : mood === "listen" ? (["smile", "smile_closed", "neutral", "grin"] as Expr[])[i % 4] : (["laugh", "grin", "laugh", "smile_closed", "grin"] as Expr[])[i % 5];
    const bob = mood === "merry" || mood === "oblivious" ? 0.022 * Math.abs(wob(f, 9, i * 1.4)) : 0;
    return front(who, 20 + i * 3, [x, FL + 0.27 + bob, -4.35 - (i % 2) * 0.05], { expr, look: mood === "alarm" ? (i % 2 ? 1 : -1) : mood === "listen" ? 0 : i % 2 ? 1 : -1, facing: (i % 2 ? 1 : -1), tilt: mood === "alarm" ? 0 : 3 * wob(f, 2.1, i), headTilt: mood === "alarm" ? 0 : 4 * wob(f, 2.6, i * 2),
      hands: [[-34, 0.86], [L(38, 30, e), L(0.72, -0.02, e)]] }, { held: up ? "glass" : undefined, tint: WARM, res: 1 });
  });
};
const cheerer = (who: Who, seed: number, at: V3, f: number, x: Extra & { expr?: Expr; phase?: number } = {}): Card => { const a = wob(f, 8.5, x.phase ?? seed); return front(who, seed, [at[0], at[1] + 0.07 * Math.max(0, a), at[2]], { expr: x.expr ?? "grin", hands: [[-70 - 5 * a, -0.55 - 0.18 * a], [70 - 5 * a, -0.55 + 0.18 * a]], tilt: 3 * a }, x); };

export const stage = (s: Shot, f: number): Card[] => {
  F = f; const n = f - s.a, t = f / FPS, out: Card[] = [], P = (...c: Card[]) => out.push(...c);
  switch (s.id) {
    case "tow": {
      const o = { ship: "vulcan", tint: NIGHTW };
      P(front("leader", 1, [5.2, 1.9, 0.5], { expr: "smile", look: 1, facing: 1, hands: [[-30, 0.9], [66, -0.35 + 0.05 * wob(f, 6)]], tilt: 2 * wob(f, 2) }, { ...o, res: 1.3 }),
        front("comA", 2, [3.3, 1.55, 1.5], { expr: "grin", facing: 1, hands: [[-12, 0.62], [22, 0.75]] }, { ...o, held: "tommy" }), front("comB", 3, [-3.7, 1.5, 1.3], { expr: "nervous", look: -1, facing: -1, hands: [[-12, 0.62], [22, 0.75]] }, { ...o, held: "tommy" }),
        front("comC", 4, [-6.2, 1.5, 0.9], { expr: "grin", facing: -1, hands: [[-40, 0.4 + 0.12 * wob(f, 7)], [-22, 0.6 + 0.12 * wob(f, 7)]], tilt: -5 }, o));
      for (const [x, i] of [[18.5, 5], [21, 6]] as const) P(front(i % 2 ? "comA" : "comC", i, [x, 5.7, 1.4], { expr: "grin", hands: [[-30, 0.9], [68, -0.5 + 0.2 * wob(f, 9, i)]] }, { ship: "liner", tint: NIGHT }));
      break;
    }
    case "hookDinner": P(...diners(f, "merry")); for (const [x, i] of [[12, 5], [14.2, 6], [-13, 7]] as const) P(front(i % 2 ? "comA" : "comC", i, [x, 5.3, -3.4], { expr: "smile", hands: [[-14, 0.62], [20, 0.75]], tilt: 5 }, { held: "tommy", ship: "liner", tint: NIGHT, scale: 1.25 })); break;
    case "island": break;
    case "guard": {
      const reach = ramp(f, T.britain - 4, 12) * (1 - ramp(f, T.or - 6, 7)), glare = f > T.britain + 24 && f < T.or + 30, cool = f > T.or - 4;
      P(shadow([-13.5, QY, -3]), shadow([-15.05, QY, -3.1]), front("guard", 11, [-13.5, QY, -3], { expr: glare ? "stern" : "neutral", look: glare ? 1 : 0, facing: glare ? 1 : 0, headTilt: glare ? 5 : 0 }, { tint: DAY, res: 1.4, scale: 1.08 }),
        front("spy", 1, [-15.05, QY, -3.1], { expr: cool ? "whistle" : reach > 0.3 ? "lick" : "smile", look: cool ? 1 : -1, facing: cool ? 1 : -1, tilt: -7 * reach, hands: cool ? [[-16, 0.95], [16, 0.95]] : [[-30, 0.95], [L(34, 74, reach), L(0.9, 0.06, reach)]] }, { tint: DAY, res: 1.4 }));
      if (cool) for (let i = 0; i < 2; i++) { const a = ((f - T.or + i * 15) % 30) / 30; if (a > 0) P(fx("note", 200, 240, (p) => { p.stroke([[106, 190], [106, 50]], 22); p.stroke([[106, 190], [106, 50]], 9, "#ffd34a"); p.poly([[106, 50], [162, 78], [162, 116], [106, 90]], "#ffd34a", 8); p.ell(70, 200, 40, 30, "#ffd34a", 8, 0, 360, -20); }, [-14.75 - 0.25 * a, QY + 1.8 + 0.8 * a, -3.2], 0.34 * Math.min(1, a * 6), { roll: 0.3 * Math.sin(a * 6) })); }
      break;
    }
    case "agent": P(...diners(f, "listen"), front("agent", 9, [0.75, FL, -8.1], { expr: "smile_closed", facing: 1, look: -1, tilt: 4 * wob(f, 2.4), hands: [[L(-34, -62, pop(f, s.a + 8)), L(0.9, 0.22, pop(f, s.a + 8))], [L(34, 60, pop(f, s.a + 8)), L(0.9, 0.12, pop(f, s.a + 8)) + 0.05 * wob(f, 5)]] }, { tint: WARM, res: 1.3 }), shadow([0.75, FL, -8.1])); break;
    case "wine": P(...diners(f, "merry"), front("waiter", 14, [-1.12, FL, -6.75], { expr: "smile_closed", facing: -1, tilt: -6, hands: [[-72, 0.72], [-30, 0.1 + 0.02 * wob(f, 8)]] }, { held: "bottle", heldK: 1, tint: WARM, res: 1.5 })); break;
    case "backs": P(...diners(f, "merry")); P(front("leader", 1, [4.6, 1.95, -0.6], { expr: "smile", hands: [[-14, 0.62], [20, 0.75]] }, { ship: "vulcan", tint: NIGHT }), front("comA", 2, [-3.8, 1.5, -1.2], { expr: "nervous", hands: [[-14, 0.62], [20, 0.75]] }, { held: "tommy", ship: "vulcan", tint: NIGHT })); break;
    case "sneak": {
      const o = (sh: string, x: number, z: number, i: number, who: Who, held?: string): Card => front(who, i, [x, 1.95 + 0.02 * wob(f, 3, i), z], { expr: i % 2 ? "stern" : "nervous", look: Math.round(wob(f, 1.6, i)), hands: held === "binocs" ? [[-16, -0.42], [16, -0.42]] : [[-14, 0.62], [20, 0.75]] }, { held, ship: sh, tint: NIGHT, res: 1.1 });
      P(o("vulcan", 6.1, 0, 1, "leader", "binocs"), o("vulcan", 4.4, 1.35, 2, "comA", "tommy"), o("vulcan", 4.2, -1.4, 3, "comB", "tommy"), o("nuneaton", 4.6, 0.2, 4, "comC", "tommy"), o("nuneaton", 3.2, -1.2, 6, "comA", "tommy")); break;
    }
    case "kayak": for (const [k, w1, w2, i] of [["kayakA", "comA", "comB", 2], ["kayakB", "comC", "comA", 4]] as const) for (const [x, w, j] of [[0.75, w1, 0], [-0.75, w2, 1]] as const) { const a = wob(f, 5.2, i), b = 0.32 * a; P(front(w, i + j, [x, -0.45, 0], { expr: j ? "stern" : "nervous", facing: 1, look: 1, tilt: 5 + 3 * a, hands: [[-32, 0.3 + b], [32, 0.3 - b]] }, { held: "paddle", ship: k, tint: NIGHTW, res: 1.4, scale: 0.92 })); }
      for (const [x, z] of [[-4, 25], [-8.2, 22.4]]) for (let i = 0; i < 2; i++) { const u = ((t * 0.9 + i * 0.5) % 1); P(ringFx(u, [x + n * 0.075 - 1.2 - i, 0, z + 0.7], 1.4)); } break;
    case "watch": {
      const j = f - T.jump, up = f >= T.look, D = 1.55;
      for (const [who, x, i, dir] of [["watchA", 16.4, 31, -1], ["watchB", 18.9, 32, 1]] as const) {
        const u = clamp01(j / 16), air = j > 0; if (u >= 1) continue;
        const X = x + dir * 0.3 * u, Y = D + (air ? 2.6 * u - 5.4 * u * u : up ? 0.12 * Math.max(0, Math.sin((f - T.look) * 0.5)) * (f - T.look < 7 ? 1 : 0) : 0), Z = 17.1 + 4.4 * u;
        P(front(who, i, [X, Y, Z], air ? { mode: "fall", expr: "shock" } : { expr: up ? "shock" : "neutral", look: up ? 0 : i % 2 ? 1 : -1, headTilt: up ? 0 : 4 * wob(f, 2, i), hands: up ? [[-70, -0.4], [68, -0.3]] : [[-28, 0.92], [34, 0.55]] }, { held: up ? undefined : "lantern", tint: "#f3e2dc", res: 1.5, roll: air ? dir * -1.1 * u : 0, blink: !up }));
      }
      if (up && j < 0) P(fx("alert", 300, 300, lines, [17.6, 4.0, 17.3], 1.1 * pop(f, T.look, 5)));
      for (const x of [16.15, 19.15]) { const u = (j - 14) / 26; if (u >= 0 && u < 1) { P(fx(`gey${q(u, 34)}`, 800, 800, (p) => geyser(p, q(u, 34)), [x, 1.42, 21.6], 3.5, { tint: "#e6ecff" })); } if (u >= 0) P(ringFx(clamp01(u * 0.7), [x, 0, 21.6], 4)); }
      break;
    }
    case "climb": {
      for (const [i, who, x, y0] of [[0, "comA", -0.7, 2.3], [1, "leader", 0.75, 1.0], [2, "comB", 2.3, -0.2]] as const) { const c = n * 0.028 + i * 0.4, st = Math.floor(c) + ease((c % 1) * 1.6), a = Math.sin(c * Math.PI); P(front(who, i + 1, [x, y0 + st * 0.62 - 0.2, 5.55], { expr: i === 1 ? "smile" : i ? "nervous" : "grin", look: 1, facing: 1, tilt: 4 * a, hands: [[-62, -0.6 + 0.3 * a], [62, -0.6 - 0.3 * a]] }, { ship: "liner", tint: NIGHTW, res: 1.3 })); }
      break;
    }
    case "crew": {
      const h = pop(f, s.a + 3, 7);
      (["crew", "crewB", "crew"] as Who[]).forEach((w, i) => P(front(w, 41 + i, [10.4 + (i - 1) * 0.85, DECK + 0.95 + (f - s.a < 9 ? 0.1 * Math.sin(n * 0.4) : 0), (i - 1) * -0.75], { expr: (["shock", "nervous", "shock"] as Expr[])[i], look: i - 1 ? -(i - 1) : 0, hands: [[-L(42, 68, h), L(0.8, -0.7, h) + 0.04 * wob(f, 14, i)], [L(42, 68, h), L(0.8, -0.7, h) - 0.04 * wob(f, 14, i)]] }, { ship: "liner", tint: "#f3e6e2", res: 1.4, blink: i === 1 })));
      P(front("comA", 2, [12.9, DECK + 0.35, 1.75], { expr: "stern", facing: 1, look: 1, hands: [[-14, 0.6], [20, 0.75]], tilt: -3 }, { held: "tommy", ship: "liner", tint: NIGHT, res: 1.6 }), front("comC", 4, [12.4, DECK + 0.35, -1.95], { expr: "grin", facing: -1, look: -1, hands: [[-14, 0.6], [20, 0.75]], tilt: 3 }, { held: "tommy", ship: "liner", tint: NIGHT, res: 1.5 })); break;
    }
    case "bow": P(front("leader", 1, [20.4, 5.75, 2.6], { expr: "nervous", look: 1, hands: [[-30, 0.95], [20, 0.02]], headTilt: 7 }, { ship: "liner", tint: NIGHT, res: 1.1 }), front("comB", 3, [18.8, 5.6, 3.1], { expr: "neutral", look: 1, hands: [[-60, 0.1], [58, 0.1]] }, { ship: "liner", tint: NIGHT })); break;
    case "deep": {
      const X = DEEP_X, A = (x: number, y: number, z: number, i: number, c: string, dir: number, sc: number, sh = false) => P(fx(`fish${c}${q(wob(f, 10, i), 6)}${sh}`, 350, 300, (p) => fish(p, q(wob(f, 10, i), 6), c, sh), [X + x, y + 0.12 * wob(f, 2, i), z], sc, { mirror: dir < 0, tint: "#e3fbff" }));
      A(-1.75 + n * 0.012, 1.9, 2.2, 1, "#f2893a", 1, 1.35, true); A(3.2 - n * 0.035, 4.4, -1.5, 2, "#f2c84a", -1, 0.8); A(2.4 - n * 0.035, 3.9, -2, 3, "#f2c84a", -1, 0.7); A(-7 + n * 0.05, 8.4, -2, 4, "#7ac0e8", 1, 0.9); A(-8 + n * 0.05, 7.8, -2.6, 5, "#7ac0e8", 1, 0.8);
      for (let i = 0; i < 12; i++) { const u = (t * 0.35 + rnd(i, 1)) % 1; P(fx("bub", 100, 100, bubble, [X - 3 + 7 * rnd(i, 2) + 0.15 * wob(f, 4, i), 0.5 + 11 * u, 1 - 4 * rnd(i, 3)], 0.12 + 0.16 * rnd(i, 4), { soft: true })); } break;
    }
    case "plunger": {
      const push = ramp(f, T.boom - 12, 6), duck = ramp(f, W(7, "chains") - 6, 10), y = 5.55;
      P(front("comC", 4, [19.1, y, 0.75], { expr: push > 0.5 ? "pained" : "grin", facing: 1, tilt: 6 * push, hands: [[-13, L(0.42, 0.72, push)], [15, L(0.42, 0.72, push)]] }, { held: "plunger", heldK: push, ship: "liner", tint: NIGHTW, res: 1.6 }),
        front("leader", 1, [18.3, y, -0.62], { expr: duck > 0.5 ? "pained" : "smile", facing: -1, tilt: -3 * duck, hands: duck > 0.2 ? [[L(-34, -51, duck), L(0.8, -0.45, duck)], [L(34, 51, duck), L(0.8, -0.45, duck)]] : [[-34, 0.8], [34, 0.8]] }, { ship: "liner", tint: NIGHTW, res: 1.5 })); break;
    }
    case "boom": {
      const m = f - T.boom;
      if (m >= 0) for (const [x, z, sc, d] of [[23.6, 32.6, 1, 0], [23.4, 21.8, 0.8, 2]] as const) {
        const u = clamp01((m - d) / 34); if (m < d) continue;
        if (u < 1) P(fx(`gey${q(u, 34)}`, 800, 800, (p) => geyser(p, q(u, 34)), [x, 7.0 * sc, z + 0.2], 17 * sc, { tint: "#e6ecff" }));
        const s1 = clamp01((m - d) / 30); if (s1 < 1) P(fx(`smk${q(s1, 30)}${m < 9}`, 500, 500, (p) => smoke(p, q(s1, 30), m < 9 ? ["#ffd25a", "#ff8a3a"] : ["#8b86a4", "#a59fbc"]), [x, 4.5 + 5.5 * s1, z + 0.4], (10 + 8 * s1) * sc, { tint: m < 9 ? "#ffffff" : "#c9cdf0" }));
        if (m - d < 12) P(fx(`blast${m - d}`, 500, 500, (p) => blast(p, clamp01((m - d) / 12)), [x, 5.2, z + 0.6], 17 * sc));
        for (let i = 0; i < 7; i++) { const T0 = (m - d) / FPS, a = rad(35 + 110 * rnd(i, 8)), v = 13 + 9 * rnd(i, 9), y = 3 + Math.sin(a) * v * T0 - 9 * T0 * T0; if (y > 0 && m < 40) P(fx("link", 120, 160, (p) => { p.ell(60, 80, 34, 54, null, 30); p.ell(60, 80, 34, 54, null, 16); p.g.strokeStyle = "#8a8790"; p.g.lineWidth = 15; p.g.stroke(); }, [x + Math.cos(a) * v * T0, y, z + 0.8], 0.9, { roll: T0 * (6 + 5 * rnd(i, 7)) })); }
      }
      break;
    }
    case "town": {
      const spots: [Who, number, number, number][] = [["night", -15.2, -0.9, 51], ["nightB", -16.7, -1.9, 52], ["night", -13.9, -2.4, 53], ["nightB", -18.0, -1.0, 54]];
      spots.forEach(([w, x, z, i], j) => { const k = pop(f, s.a + 3 + j * 4, 8), run = wob(f, 11, i); P(shadow([x, QY, z]), front(w, i, [x + 0.25 * wob(f, 2.3, i), QY + 0.08 * Math.abs(run) - 0.0 * k, z], { expr: j % 2 ? "nervous" : "shock", look: j % 2 ? 1 : -1, tilt: 5 * run, hands: [[-68, -0.5 + 0.15 * run], [68, -0.5 - 0.15 * run]] }, { tint: "#d6d6f4", res: 1.2, blink: j % 2 === 1 })); }); break;
    }
    case "flak": case "bird": {
      const fire = f >= T.guns - 2, g = (f - T.guns + 600) % 6;
      if (s.id === "flak") P(front("gunner", 61, [GUN[0] - 1.25, GUN[1] + 0.05, GUN[2] + 0.5], { expr: fire ? "shock" : "stern", facing: 1, look: 1, tilt: fire && g < 2 ? -5 : 0, hands: [[20, 0.35], [44, 0.2]] }, { tint: NIGHTW, res: 1.3, blink: !fire }), front("gunner", 62, [GUN[0] + 1.45, GUN[1] + 0.05, GUN[2] + 0.7], { expr: "stern", facing: -1, look: -1, hands: [[-66, -0.95 + 0.04 * wob(f, 12)], [30, 0.95]], tilt: 3 }, { tint: NIGHTW, res: 1.3 }));
      const el = -0.42, muz = (r: number): V3 => [GUN[0] - Math.sin(el) * r, GUN[1] + 1.5 + Math.cos(el) * r, GUN[2]];
      if (fire && s.id === "flak" && g < 3) P(fx(`mz${g}`, 500, 500, (p) => blast(p, 0.2 + g * 0.25), muz(3.7), 2.6 - g * 0.5));
      if (fire) for (let i = 0; i < 8; i++) { const age = f - T.guns - i * 6; if (age < 0) continue; const r = 3.6 + (age % 48) * 1.15; if (age % 48 < 44) { const p0 = muz(r); P(fx("trc", 40, 200, tracer, [p0[0] + (i % 2 ? 0.24 : -0.24), p0[1], p0[2] - r * (s.id === "bird" ? 0.35 : 0)], 0.42, { roll: el, add: true })); } }
      if (fire) for (let i = 0; i < 7; i++) { const u = ((f - T.guns + i * 9) % 40) / 40, X = GUN[0] - 16 + 32 * rnd(i, 21), Y = 26 + 22 * rnd(i, 22); if (f - T.guns + i * 9 < 14) continue; if (Math.abs(X - GUN[0]) < 7 && s.id === "bird") continue; P(fx(`flk${q(u, 16)}${u < 0.2}`, 500, 500, (p) => smoke(p, q(u, 16), u < 0.2 ? ["#ffe08a", "#ff9d45"] : ["#7f86ae", "#969cc4"]), [X, Y, GUN[2] - 34], 5.5, { tint: u < 0.2 ? "#ffffff" : "#c4ccf2" })); }
      if (s.id === "bird") P(fx(`gull${q(wob(f, 13), 5)}`, 500, 380, (p) => gull(p, q(wob(f, 13), 5), f > T.empty + 4), [GUN[0] + 0.7 * wob(f, 2.2), GUN[1] + 21.5 + 0.5 * wob(f, 3), GUN[2] - 12], 6.2, { tint: "#fffbe6", order: 8, soft: true }));
      break;
    }
    case "slide": {
      P(...diners(f, f < T.right - 20 ? "alarm" : "oblivious"));
      for (const [x, i, w] of [[14.6, 1, "leader"], [12.4, 5, "comA"], [-14, 6, "comC"], [-16.5, 7, "comB"], [8.6, 8, "comC"]] as const) P(front(w, i, [x, i === 8 ? 5.1 : 5.3, -3.5], { expr: "grin", hands: [[-30, 0.9], [68 + 9 * wob(f, 9, i), -0.6]], tilt: 4 * wob(f, 4.5, i) }, { ship: "liner", tint: NIGHT, scale: 1.3, res: 1.2 })); break;
    }
    case "leave": { for (let i = 0; i < 9; i++) { const u = ((f + i * 13) % 44) / 44; P(fx(`flk${q(u, 16)}${u < 0.2}`, 500, 500, (p) => smoke(p, q(u, 16), u < 0.2 ? ["#ffe08a", "#ff9d45"] : ["#6f7aa8", "#868fbc"]), [-55 + 90 * rnd(i, 31), 34 + 26 * rnd(i, 32), -20], 8)); }
      for (const [sh, x, y, z, i] of [["vulcan", 5, 1.8, 0.6, 1], ["vulcan", 3.4, 1.5, 1.4, 2], ["nuneaton", 4, 1.7, 0.5, 4], ["likomba", 4.4, 1.7, 0.4, 5], ["liner", 18.6, 5.7, 1.5, 6], ["liner", 20.6, 5.8, 1.2, 3]] as const) P(cheerer(i === 1 ? "leader" : (["comA", "comB", "comC"] as Who[])[i % 3], i, [x, y, z], f, { ship: sh, tint: NIGHT })); break; }
    case "cheer": { const o = { ship: "vulcan", tint: NIGHTW, res: 1.5 }, up = 0.12 * Math.abs(wob(f, 7));
      P(front("leader", 1, [5.5, 1.95, 0.5], { expr: "relief", facing: 1, tilt: 3 * wob(f, 3.5), hands: [[-34, 0.8], [66, -0.35 - up]] }, { ...o, held: "mug" }), cheerer("comA", 2, [4.0, 1.7, 1.3], f, { ...o, expr: "laugh" }), cheerer("comB", 3, [3.4, 1.62, -0.9], f, { ...o, expr: "grin", phase: 1 }), cheerer("comC", 4, [2.6, 1.55, 1.75], f, { ...o, expr: "relief_open", phase: 2 })); break; }
    case "storm": {
      const inn = ramp(f, T.storm + 2, 34), burst = f >= T.storm, x = L(-1.8, -0.85, inn), z = L(-5.6, -1.1, inn), sway = f > T.drunk - 10 ? wob(f, 4.2) : 0, d = f >= T.demand - 2, sh = d ? wob(f, 21) : 0;
      P(front("consul", 71, [1.7, 0, -3.1], { expr: burst ? (d ? "neutral" : "shock") : "neutral", look: burst ? -1 : 0, facing: burst ? -1 : 0, hands: [[-22, 0.78], [24, 0.8]] }, { held: "papers", tint: "#fff3e2", res: 1.3 }));
      if (f >= T.storm - 1) P(shadow([x, 0, z]), front("gerCap", 26, [x + 0.1 * sway, 0, z], { mode: d ? "stand" : inn < 0.98 ? "stroll" : "stand", phase: (f - T.storm) / 16, expr: d ? (Math.floor(f / 5) % 2 ? "pained" : "stern") : f > T.drunk - 6 ? "dazed" : "stern", tilt: 8 * sway + 2 * sh, look: 1, facing: 1, blink: 0, hands: d ? [[-68, -0.35 + 0.16 * sh], [72, -0.3 - 0.16 * sh]] : f > T.drunk - 6 ? [[-40, 0.75], [42, 0.3 + 0.05 * sway]] : undefined }, { held: !d && f > T.drunk - 6 ? "bottle" : undefined, tint: "#fff3e2", res: 1.5 }));
      if (f >= T.storm && f < T.storm + 10) P(fx(`bst${f - T.storm}`, 500, 500, (p) => blast(p, 0.1 + (f - T.storm) / 11), [-1.8, 1.5, -5.75], 4.2)); break;
    }
    case "revolver": { const u = pop(f, W(11, "sees") - 2, 8); P(front("consul", 71, [0.95, 0.05, -3.05], { expr: "smile_closed", look: -1, facing: -1, tilt: -2, hands: [[L(-22, -50, u), L(0.8, 0.12, u)], [30, 0.85]] }, { held: u > 0.3 ? "revolver" : undefined, tint: "#fff3e2", res: 1.9 })); break; }
    case "heap": {
      const m = f - T.fall, u = clamp01(m / 9), down = m >= 9;
      if (!down) P(front("gerCap", 26, [L(-0.75, 0.55, u), 0, -1.1], { expr: m < 0 ? "shock" : "dazed", look: 1, tilt: m < 0 ? 2 * wob(f, 26) : 0, hands: [[-68, L(-0.5, 0.2, u)], [68, L(-0.5, 0.2, u)]], blink: 0 }, { tint: "#fff3e2", res: 1.6, roll: 1.42 * u * u }));
      else P(shadow([-0.35, 0, -1.05], 2.4), front("gerCap", 26, [0.55, 0.42 + 0.1 * Math.max(0, Math.sin((m - 9) * 0.7)) * Math.exp(-(m - 9) / 4), -1.1], { expr: "dazed", hands: [[-44, 0.1], [40, 0.55]], blink: 0 }, { tint: "#fff3e2", res: 1.6, roll: 1.5 }));
      if (down) { P(fx(`str${q((t * 0.8) % 1, 20)}`, 420, 210, (p) => fxStars(p, q((t * 0.8) % 1, 20)), [-1.05, 1.2, -0.85], 1.15)); if (m < 21) P(fx(`dst${m}`, 500, 500, (p) => smoke(p, (m - 9) / 12, ["#e9d9c0", "#d9c6aa"]), [-0.4, 0.78, -0.9], 2.0)); }
      break;
    }
    case "london": {
      const no = f >= T.no - 3 && f < T.near - 4, sr = ramp(f, T.near - 6, 9);
      P(front("admiral", 81, [0, 0.5, -1.75], { expr: no ? "stern" : sr > 0.5 ? "smile_closed" : "neutral", look: no ? 0 : sr > 0.5 ? 1 : 0, facing: 0, headTilt: no ? 7 * wob(f, 13) : 5 * sr, hands: [[L(-32, -64, sr), L(0.82, 0.22, sr)], [L(32, 64, sr), L(0.82, 0.22, sr)]] }, { tint: "#fff9f2", res: 1.7, scale: 1.12 }));
      break;
    }
    case "navy": P(front("sailor", 91, [2.9, 7.0, 0.8], { expr: "stern", facing: 1, look: 1, hands: [[-16, -0.42], [16, -0.42]] }, { held: "binocs", ship: "violet", tint: DAY }), front("comA", 5, [11.8, 4.5, 0.9], { expr: "neutral", facing: 1 }, { ship: "violet", tint: DAY })); break;
    case "lookout": { const dn = ramp(f, W(13, "what") - 2, 8), sweep = 5 * wob(f, 2.2); P(front("sailor", 91, [4.0, 7.05, 0.75], { expr: dn > 0.5 ? "grin" : "neutral", facing: 1, look: 1, tilt: (1 - dn) * sweep, hands: [[-16, L(-0.42, 0.5, dn)], [16, L(-0.42, 0.5, dn)]], blink: 0 }, { held: "binocs", ship: "violet", tint: DAY, res: 1.9 })); break; }
    case "found": {
      const wave = (w: Who, i: number, sh: string, at: V3, e: Expr, sc = 1): Card => front(w, i, at, { expr: e, tilt: 4 * wob(f, 4.5, i), hands: [[-32, 0.88], [68 + 9 * wob(f, 9.5, i), -0.6]] }, { ship: sh, tint: DAY, res: 1.4, scale: sc });
      P(wave("leader", 1, "vulcan", [5.0, 2.0, -1.0], "smile_closed"), wave("comA", 2, "vulcan", [3.5, 1.75, -1.6], "grin"), wave("comC", 4, "nuneaton", [4.0, 1.75, 0.9], "grin"), wave("comB", 3, "nuneaton", [2.7, 1.65, 1.4], "smile_closed"), wave("comA", 6, "barge", [3.4, 1.05, 1.4], "relief_open"), wave("comC", 7, "barge", [5, 1.1, 0.7], "grin"), wave("comB", 8, "liner", [12.4, 5.2, 3.2], "grin", 1.2), wave("comA", 9, "liner", [15.4, 5.3, 2.9], "relief_open", 1.2), wave("comC", 10, "liner", [-13, 4.9, 3.6], "grin", 1.2)); break;
    }
  }
  // rooms are modelled at their own x offset
  if (s.place === "consulate" || s.place === "london") for (const c of out) c.at = [c.at[0] + (s.place === "london" ? LON_X : CON_X), c.at[1], c.at[2]];
  return out;
};
