// Who is in the Napoleon short: the emperor, the British, the rabbits, and small drawn effects. Every helper returns Cards.
import { Pen, type FrontOpts, INK, type Outfit, type P2, bodyFront, curve } from "../../../templates/bridge/toon";
import { type Card, fx } from "../crijnssen/cast";
import type { V3 } from "../postmaster/kit";

const GOLD = "#e8c45a";
const NAP: Outfit = { jacket: "#2f5a9c", pants: "#ece6d6", boots: INK, hat: "bicorne", buttons: GOLD, vest: "#f7f3ea", epaulettes: GOLD, skin: "#ffdcbc", build: "stout" };
export const O = {
  nap: NAP, napCap: { ...NAP, cap: "#f7f3ea" }, napCool: { ...NAP, cap: "#f7f3ea", shades: true },
  guard: { jacket: "#c8383a", pants: "#8a8f9c", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true, skin: "#ffe2c2", moustache: "#a8643a" },
  admiral: { jacket: "#2a3a6e", pants: "#ece6d6", boots: INK, hat: "bicorne", buttons: GOLD, vest: "#f7f3ea", epaulettes: GOLD, skin: "#ffd2b4", moustache: "#f4f1ea", build: "stout" },
  admiralBald: { jacket: "#2a3a6e", pants: "#ece6d6", boots: INK, buttons: GOLD, vest: "#f7f3ea", epaulettes: GOLD, skin: "#ffd2b4", moustache: "#f4f1ea", build: "stout" },
  tar: { jacket: "#f3efe2", pants: "#2d3a66", boots: INK, hat: "beanie", cap: "#c8483f", skin: "#ffe2c2" },
  tarBald: { jacket: "#f3efe2", pants: "#2d3a66", boots: INK, hat: "hair", hairline: 0.25, hair: "#c98f3f", skin: "#ffe2c2" },
  berthier: { jacket: "#7a3f5a", pants: "#ece6d6", boots: INK, hat: "tophat", buttons: GOLD, skin: "#f5c9a0", moustache: "#5a3b22" },
} satisfies Record<string, Outfit>;
export type Who = keyof typeof O;

const q = (v: number, n: number) => Math.round(v * n) / n;
type Hold = (p: Pen, l: P2, r: P2, u: number) => void;
const grip = (p: Pen, h: P2, u: number) => p.dot(h[0], h[1], 5.5 * u);
export const HOLD = {
  sword: (p, _l, r, u) => { const e: P2 = [r[0] + 22 * u, r[1] - 82 * u]; p.band([r, e], "#e6edf2", 5 * u, 1.8 * u, "round"); p.band([[r[0] - 9 * u, r[1] - 5 * u], [r[0] + 11 * u, r[1] - 1 * u]], GOLD, 4 * u, 1.6 * u, "round"); grip(p, r, u); },
  cap: (p, l, r, u) => { const x = (l[0] + r[0]) / 2, y = (l[1] + r[1]) / 2; p.poly([...curve([x - 34 * u, y - 8 * u], [x - 50 * u, y - 24 * u], [x, y - 40 * u], 8), ...curve([x, y - 40 * u], [x + 50 * u, y - 24 * u], [x + 34 * u, y - 8 * u], 8)], "#f7f3ea", 3.4 * u); p.band([[x - 35 * u, y - 3 * u], [x + 35 * u, y - 3 * u]], "#1d2030", 11 * u, 2 * u); p.ell(x, y - 5 * u, 7 * u, 7 * u, GOLD, 2 * u); p.ell(x, y + 4 * u, 28 * u, 9 * u, "#16171b", 2 * u, 0, 180); grip(p, l, u); grip(p, r, u); },
  drink: (p, _l, [x, y], u) => { p.stroke([[x, y], [x, y - 16 * u]], 4 * u); p.poly([[x - 21 * u, y - 42 * u], [x + 21 * u, y - 42 * u], [x, y - 13 * u]], "#ff8f5a", 2.6 * u); p.poly([[x - 21 * u, y - 42 * u], [x + 21 * u, y - 42 * u], [x + 15 * u, y - 34 * u], [x - 15 * u, y - 34 * u]], "#ffe08a", 1.4 * u); p.stroke([[x + 6 * u, y - 36 * u], [x + 16 * u, y - 66 * u]], 2 * u); p.poly([[x - 6 * u, y - 60 * u], ...curve([x - 6 * u, y - 60 * u], [x + 18 * u, y - 82 * u], [x + 38 * u, y - 58 * u], 8)], "#e8486a", 2.2 * u); p.ell(x - 17 * u, y - 44 * u, 7 * u, 7 * u, "#d8343c", 2 * u); grip(p, [x, y], u); },
  leg: (p, l, r, u) => { for (const [h, s] of [[l, -1], [r, 1]] as const) { p.band([h, [h[0] + s * 7 * u, h[1] - 20 * u]], "#fff6e2", 5 * u, 1.8 * u, "round"); p.ell(h[0] + s * 13 * u, h[1] - 36 * u, 14 * u, 19 * u, "#c8743f", 2.6 * u, 0, 360, s * 20); p.ell(h[0] + s * 9 * u, h[1] - 42 * u, 4 * u, 7 * u, "#e39a5e", 0, 0, 360, s * 20); grip(p, h, u); } },
  scope: (p, _l, [x, y], u) => { p.band([[x + 6 * u, y], [x - 22 * u, y - 1 * u]], "#6b4a30", 13 * u, 2 * u); p.band([[x + 34 * u, y], [x + 6 * u, y]], GOLD, 17 * u, 2 * u); grip(p, [x, y + 8 * u], u); },
  gun: (p, l, r, u) => { p.band([[l[0] - 26 * u, l[1] + 16 * u], [r[0] + 40 * u, r[1] - 34 * u]], "#7a4b2a", 7 * u, 1.8 * u, "round"); p.band([[r[0] - 10 * u, r[1] - 5 * u], [r[0] + 40 * u, r[1] - 34 * u]], "#8d949c", 3.6 * u, 1.4 * u, "round"); grip(p, l, u); grip(p, r, u); },
} satisfies Record<string, Hold>;

const SU = 0.0032;
export type Extra = { held?: keyof typeof HOLD; s?: number; res?: number; roll?: number; mirror?: boolean; tint?: string; order?: number };
let F = 0; export const tick = (T: number) => { F = Math.round(T * 30); };
const lid = (seed: number) => { const n = (F + seed * 37) % 83; return n < 4 ? (n === 0 || n === 3 ? 0.5 : 1) : 0; };
export const man = (who: Who, seed: number, at: V3, o: FrontOpts = {}, x: Extra = {}): Card => {
  const fo: FrontOpts = { mode: "stand", seed, blink: lid(seed), ...o }, s = (x.s ?? 1) * (who.startsWith("nap") ? 0.86 : 1);
  if (x.held && !fo.hands) fo.hands = [[-34, 0.86], [34, 0.86]];
  if (fo.hands) fo.hands = fo.hands.map(([a, b]) => [q(a, 1), q(b, 40)]) as [P2, P2];
  if (fo.phase !== undefined) fo.phase = q(fo.phase, 48); if (fo.tilt !== undefined) fo.tilt = q(fo.tilt, 2); if (fo.headTilt !== undefined) fo.headTilt = q(fo.headTilt, 2);
  return { key: `n|${who}|${JSON.stringify(fo)}|${x.held}`, cw: 900, ch: 1250, k: x.res ?? 0.9, at, w: 900 * SU * s, h: 1250 * SU * s, pivot: 25 / 1250, roll: x.roll, mirror: x.mirror, tint: x.tint, order: x.order, draw: (p) => { p.g.translate(150, 250); bodyFront(p, O[who], { ...fo, held: x.held ? HOLD[x.held] : undefined }); } };
};

export type Bun = { mood?: "calm" | "glare"; cap?: boolean; cool?: boolean; col?: number; blink?: boolean; ear?: number; tint?: string };
const FUR = [["#f4efe6", "#f2b8c0"], ["#c9a27a", "#e8b0a8"], ["#8f8078", "#d9a8a8"], ["#e6d3b4", "#efb8b0"]];
/** a rabbit sitting up and looking straight at you; w is its width */
export const rabbit = (at: V3, w: number, o: Bun = {}): Card => {
  const ear = q(o.ear ?? 0, 4), shut = !!o.blink, [B, L] = FUR[o.col ?? 0];
  return fx(`bun${o.mood}${!!o.cap}${!!o.cool}${o.col}${ear}${shut}`, 520, 820, (p) => {
    const c = 260, both = [-1, 1] as const;
    for (const s of both) { const tip: P2 = [c + s * (92 + 26 * ear), 70 + 20 * Math.abs(ear)], b: P2 = [c + s * 52, 330]; p.g.lineCap = "round"; const m: P2 = [c + s * 74 + 10 * ear, 190]; p.stroke(curve(b, m, tip), 88); p.stroke(curve(b, m, tip), 68, B); p.stroke(curve([b[0], b[1] - 50], m, [tip[0] - s * 3, tip[1] + 14]), 28, L); }
    p.ell(c, 640, 150, 150, B, 11); p.ell(c, 668, 88, 104, "#fffaf0", 0); for (const s of both) p.ell(c + s * 92, 775, 78, 32, B, 10);
    for (const s of both) p.ell(c + s * 48, 610, 28, 46, B, 9);
    p.ell(c, 410, 158, 138, B, 11); for (const s of both) p.ell(c + s * 36, 462, 46, 36, "#fffaf0", 0);
    if (o.cool) { p.stroke([[c - 140, 378], [c + 140, 378]], 12); for (const s of both) { const x = c + s * 62; p.poly([[x - 54, 362], [x + 54, 362], [x + 42, 430], [x - 36, 434]], "#1b1a26", 9); p.stroke([[x - 22, 412], [x + 4, 382]], 10, "#9fd4ff"); } }
    else for (const s of both) { if (shut) p.stroke([[c + s * 72 - 22, 398], [c + s * 72 + 22, 398]], 10); else { p.ell(c + s * 72, 398, 21, 27, INK, 0); p.dot(c + s * 72 + 7, 388, 7, o.mood === "glare" ? "#ff5a4a" : "#ffffff"); } if (o.mood === "glare") p.stroke([[c + s * 34, 366], [c + s * 112, 330]], 17); }
    p.poly([[c - 17, 434], [c + 17, 434], [c, 455]], "#e8788a", 6); p.stroke([[c, 455], [c, 474]], 7);
    if (o.mood === "glare") p.arc(c, 496, 32, 18, 200, 340, 8); else for (const s of both) p.arc(c + s * 17, 470, 17, 13, 10, 170, 7);
    p.poly([[c - 13, 484], [c + 13, 484], [c + 11, 506], [c - 11, 506]], "#ffffff", 5);
    for (const s of both) for (const d of [-9, 9]) p.stroke([[c + s * 70, 462 + d * 0.4], [c + s * 172, 456 + d * 2]], 3.5);
    if (o.cap) { p.poly([...curve([c - 112, 296], [c - 168, 236], [c, 176], 10), ...curve([c, 176], [c + 168, 236], [c + 112, 296], 10)], "#f7f3ea", 11); p.band([[c - 114, 304], [c, 312], [c + 114, 304]], "#1d2030", 32, 7); p.ell(c, 304, 21, 21, GOLD, 7); p.ell(c, 324, 92, 26, "#16171b", 7, 0, 180); }
  }, at, w, { pivot: 0.02, tint: o.tint, order: 2 });
};
/** the captain's cap on its own, tumbling or sparkling */
export const capCard = (at: V3, w: number, roll = 0): Card => fx("capx", 400, 300, (p) => HOLD.cap(p, [120, 190], [280, 190], 3.2), at, w, { roll, order: 7, tint: "#fffaf2" });
export const hatCard = (kind: "bicorne" | "beanie", at: V3, w: number, roll = 0): Card => fx("hat" + kind, 400, 300, (p) => { if (kind === "beanie") { p.poly([...curve([90, 210], [120, 60], [200, 60], 8), ...curve([200, 60], [280, 60], [310, 210], 8)], "#c8483f", 11); p.band([[88, 214], [312, 214]], "#e0685c", 34, 8, "round"); } else { p.poly([...curve([20, 220], [200, 196], [380, 220], 12), ...curve([380, 220], [310, 120], [200, 60], 10), ...curve([200, 60], [90, 120], [20, 220], 10)], "#2b2a36", 11); p.ell(250, 150, 22, 22, "#e8c45a", 6); } }, at, w, { roll, order: 7 });
/** four-point twinkle */
export const twinkle = (at: V3, w: number, t: number): Card[] => { const k = Math.sin(Math.PI * Math.max(0, Math.min(1, t))); return k > 0.02 ? [fx("twk", 200, 200, (p) => p.poly(Array.from({ length: 8 }, (_, i): P2 => { const a = (i * Math.PI) / 4, r = i % 2 ? 17 : 96; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; }), "#ffffff", 0), at, w * k, { order: 8, roll: 0.3 * t })] : []; };
/** horn blast: arcs that grow away from the horn, opening to the left */
export const blare = (at: V3, w: number, t: number): Card[] => Array.from({ length: 4 }, (_, i) => { const u = (t * 2.6 + i / 4) % 1, k = q(u, 20); return fx(`blr${k}`, 600, 600, (p) => { p.g.globalAlpha = 1 - k; const r = 60 + 420 * k; for (const [lw, c] of [[34, INK], [18, "#fff3b0"]] as const) p.arc(560, 300, r, r * 0.62, 128, 232, lw, c); p.g.globalAlpha = 1; }, at, w, { soft: true, order: 7 }); });
/** the imperial fist, coming down from above onto something at the card's lower edge */
export const fist = (at: V3, w: number): Card => fx("fist", 300, 900, (p) => { p.line([[150, 20], [150, 700]], "#2f5a9c", 92); p.band([[88, 690], [212, 690]], "#c8383a", 60, 10); p.band([[92, 732], [208, 732]], GOLD, 14, 6); p.ell(150, 810, 74, 70, "#ffdcbc", 11); for (const x of [-34, 0, 34]) p.stroke([[150 + x, 830], [150 + x, 868]], 8); }, at, w, { pivot: 0.03, order: 7, tint: "#fffaf2" });
/** French flag on a pole, planted in whatever stands at `at` */
export const tricolore = (at: V3, w: number, t: number): Card => { const k = q(Math.sin(t * 6), 5); return fx(`tri${k}`, 500, 600, (p) => { p.band([[60, 590], [60, 30]], "#c98f4a", 14, 6, "round"); ["#2f57b0", "#f7f3ea", "#d8343c"].forEach((c, i) => p.poly([[66 + i * 130, 50 + 12 * k * i], [196 + i * 130, 50 + 12 * k * (i + 1)], [196 + i * 130, 300 + 12 * k * (i + 1)], [66 + i * 130, 300 + 12 * k * i]], c, 0)); p.poly([[66, 50], [456, 50 + 36 * k], [456, 300 + 36 * k], [66, 300]], null, 11); }, at, w, { pivot: 0.02, order: 3, tint: "#fffaf2" }); };
/** water running off somebody */
export const drips = (at: V3, w: number, t: number): Card[] => { const k = q((t * 1.4) % 1, 12); return [fx(`drp${k}`, 500, 700, (p) => { for (let i = 0; i < 9; i++) { const u = (k + i * 0.37) % 1, x = 60 + ((i * 163) % 380); p.g.globalAlpha = 1 - u * 0.6; p.ell(x, 60 + u * 560, 11, 20, "#8fd4ff", 6); } p.g.globalAlpha = 1; }, at, w, { soft: true, pivot: 1, order: 7 })]; };
/** wooden notice board */
export const board = (lines: string[], at: V3, w: number): Card => fx("brd" + lines.join(), 700, 760, (p) => { for (const x of [180, 520]) p.band([[x, 750], [x, 300]], "#7a5236", 34, 8); p.poly([[30, 60], [670, 40], [680, 400], [24, 410]], "#d9b27a", 12); const g = p.g; g.fillStyle = "#3a2418"; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((s, i) => { let z = 150; g.font = `${z}px Anton`; while (g.measureText(s).width > 570) g.font = `${(z -= 4)}px Anton`; g.fillText(s, 352, 60 + (340 / (lines.length + 1)) * (i + 1) + 6); }); }, at, w, { pivot: 0.02, order: 2, tint: undefined });
