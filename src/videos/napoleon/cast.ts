// Who is in the Napoleon short: the emperor, the British, the rabbits, and small drawn effects. Every helper returns Cards.
import { Pen, type FrontOpts, INK, type Outfit, type P2, bodyFront, curve } from "../../../templates/bridge/toon";
import { type Card, fx } from "../crijnssen/cast";
import type { V3 } from "../postmaster/kit";

const GOLD = "#e8c45a";
const NAP: Outfit = { jacket: "#2f5a9c", pants: "#ece6d6", boots: INK, hat: "bicorne", buttons: GOLD, vest: "#f7f3ea", epaulettes: GOLD, skin: "#ffdcbc", build: "stout" };
export const O = {
  nap: NAP, napCool: { ...NAP, shades: true }, napBare: { ...NAP, hat: "hair", hair: "#4a3226", hairline: 0.26 },
  guard: { jacket: "#c8383a", pants: "#8a8f9c", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true, skin: "#ffe2c2", moustache: "#a8643a" },
  berthier: { jacket: "#7a3f5a", pants: "#ece6d6", boots: INK, hat: "tophat", buttons: GOLD, skin: "#f5c9a0", moustache: "#5a3b22" },
} satisfies Record<string, Outfit>;
export type Who = keyof typeof O;

const q = (v: number, n: number) => Math.round(v * n) / n;
/** a weed pen lying along +x, mouthpiece on the left, about 260 units long before scaling */
const penArt = (p: Pen, x: number, y: number, k: number, deg: number) => { const g = p.g; g.save(); g.translate(x, y); g.rotate((deg * Math.PI) / 180); g.scale(k, k); p.poly([[-160, -9], [-92, -15], [-92, 15], [-160, 9]], "#23232f", 9); p.band([[-88, 0], [-44, 0]], "#e9b84a", 38, 9); p.band([[-42, 0], [140, 0]], "#2f8f56", 40, 9); p.stroke([[-30, -12], [128, -12]], 6, "#7fd09a"); p.ell(-10, 2, 9, 9, "#ffffff", 5); p.band([[140, 0], [154, 0]], "#8dff9a", 36, 9, "round");
  for (const [a, l] of [[-90, 21], [-48, 19], [-132, 19], [-8, 14], [-172, 14]]) { const b = (a * Math.PI) / 180, c = Math.cos(b), d = Math.sin(b), h = l * 0.55; p.poly([[62, 8], [62 + c * h - d * 4, 8 + d * h + c * 4], [62 + c * l, 8 + d * l], [62 + c * h + d * 4, 8 + d * h - c * 4]], "#eaffe6", 0); } p.stroke([[62, 8], [62, 15]], 3, "#eaffe6"); g.restore(); };
type Hold = (p: Pen, l: P2, r: P2, u: number) => void;
const grip = (p: Pen, h: P2, u: number) => p.dot(h[0], h[1], 5.5 * u);
export const HOLD = {
  /** the pen, held upright like a tiny sceptre */
  pen: (p, _l, [x, y], u) => { p.g.save(); p.g.translate(x, y - 12 * u); penArt(p, 0, 0, 0.26 * u, -72); p.g.restore(); grip(p, [x, y], u); },
  /** the pen, played like a flute */
  flute: (p, l, r, u) => { p.g.save(); p.g.translate((l[0] + r[0]) / 2, l[1]); penArt(p, 0, 0, 0.27 * u, 0); p.g.restore(); grip(p, [l[0] + 6 * u, l[1] + 7 * u], u); grip(p, [r[0], r[1] + 7 * u], u); },
  stick: (p, _l, r, u) => { p.band([r, [r[0] + 46 * u, r[1] - 34 * u]], "#c98f4a", 4 * u, 1.6 * u, "round"); grip(p, r, u); },
  tea: (p, _l, [x, y], u) => { p.arc(x + 15 * u, y - 9 * u, 6 * u, 6 * u, -100, 100, 3.4 * u); p.poly([[x - 14 * u, y - 18 * u], [x + 14 * u, y - 18 * u], [x + 9 * u, y - 1 * u], [x - 9 * u, y - 1 * u]], "#ffffff", 2.4 * u); p.ell(x, y - 18 * u, 14 * u, 3.6 * u, "#b5763c", 2 * u); p.band([[x - 17 * u, y + 2 * u], [x + 17 * u, y + 2 * u]], "#ffffff", 3 * u, 1.8 * u, "round"); grip(p, [x, y + 6 * u], u); },
  leg: (p, l, r, u) => { for (const [h, s] of [[l, -1], [r, 1]] as const) { p.band([h, [h[0] + s * 7 * u, h[1] - 20 * u]], "#fff6e2", 5 * u, 1.8 * u, "round"); p.ell(h[0] + s * 13 * u, h[1] - 36 * u, 14 * u, 19 * u, "#c8743f", 2.6 * u, 0, 360, s * 20); p.ell(h[0] + s * 9 * u, h[1] - 42 * u, 4 * u, 7 * u, "#e39a5e", 0, 0, 360, s * 20); grip(p, h, u); } },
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

export type Bun = { mood?: "calm" | "glare"; hat?: boolean; pen?: boolean; cool?: boolean; col?: number; blink?: boolean; ear?: number; tint?: string };
const FUR = [["#f4efe6", "#f2b8c0"], ["#c9a27a", "#e8b0a8"], ["#8f8078", "#d9a8a8"], ["#e6d3b4", "#efb8b0"]];
/** a rabbit sitting up and looking straight at you; w is its width */
export const rabbit = (at: V3, w: number, o: Bun = {}): Card => {
  const ear = q(o.ear ?? 0, 4), shut = !!o.blink, [B, L] = FUR[o.col ?? 0];
  return fx(`bun${o.mood}${!!o.hat}${!!o.pen}${!!o.cool}${o.col}${ear}${shut}`, 520, 820, (p) => {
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
    if (o.hat) { p.poly([...curve([c - 208, 306], [c, 282], [c + 208, 306], 14), ...curve([c + 208, 306], [c + 128, 236], [c, 168], 10), ...curve([c, 168], [c - 128, 236], [c - 208, 306], 10)], "#2b2a36", 11); for (const [z, col] of [[25, "#d8343c"], [17, "#f7f3ea"], [9, "#2f57b0"]] as const) p.ell(c + 56, 246, z, z, col, z > 20 ? 6 : 0); }
    if (o.pen) { p.ell(c + 88, 590, 42, 34, B, 9); penArt(p, c + 104, 536, 0.86, 38); }
  }, at, w, { pivot: 0.02, tint: o.tint, order: 2 });
};
/** things left lying about */
export const hatCard = (at: V3, w: number, roll = 0): Card => fx("hatb", 400, 300, (p) => { p.poly([...curve([20, 220], [200, 196], [380, 220], 12), ...curve([380, 220], [310, 120], [200, 60], 10), ...curve([200, 60], [90, 120], [20, 220], 10)], "#2b2a36", 11); for (const [z, col] of [[22, "#d8343c"], [15, "#f7f3ea"], [8, "#2f57b0"]] as const) p.ell(250, 150, z, z, col, z > 20 ? 5 : 0); }, at, w, { roll, order: 3, pivot: 0.25, tint: undefined });
export const penCard = (at: V3, w: number, roll = 0): Card => fx("penc", 680, 200, (p) => penArt(p, 340, 100, 2, 0), at, w, { roll, order: 3, tint: undefined });
/** four-point twinkle */
export const twinkle = (at: V3, w: number, t: number): Card[] => { const k = Math.sin(Math.PI * Math.max(0, Math.min(1, t))); return k > 0.02 ? [fx("twk", 200, 200, (p) => p.poly(Array.from({ length: 8 }, (_, i): P2 => { const a = (i * Math.PI) / 4, r = i % 2 ? 17 : 96; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; }), "#ffffff", 0), at, w * k, { order: 8, roll: 0.3 * t })] : []; };
/** French flag on a pole, planted in whatever stands at `at` */
export const tricolore = (at: V3, w: number, t: number): Card => { const k = q(Math.sin(t * 6), 5); return fx(`tri${k}`, 500, 600, (p) => { p.band([[60, 590], [60, 30]], "#c98f4a", 14, 6, "round"); ["#2f57b0", "#f7f3ea", "#d8343c"].forEach((c, i) => p.poly([[66 + i * 130, 50 + 12 * k * i], [196 + i * 130, 50 + 12 * k * (i + 1)], [196 + i * 130, 300 + 12 * k * (i + 1)], [66 + i * 130, 300 + 12 * k * i]], c, 0)); p.poly([[66, 50], [456, 50 + 36 * k], [456, 300 + 36 * k], [66, 300]], null, 11); }, at, w, { pivot: 0.02, order: 3, tint: "#fffaf2" }); };
/** water running off somebody */
export const drips = (at: V3, w: number, t: number): Card[] => { const k = q((t * 1.4) % 1, 12); return [fx(`drp${k}`, 500, 700, (p) => { for (let i = 0; i < 9; i++) { const u = (k + i * 0.37) % 1, x = 60 + ((i * 163) % 380); p.g.globalAlpha = 1 - u * 0.6; p.ell(x, 60 + u * 560, 11, 20, "#8fd4ff", 6); } p.g.globalAlpha = 1; }, at, w, { soft: true, pivot: 1, order: 7 })]; };
/** wooden notice board */
export const board = (lines: string[], at: V3, w: number): Card => fx("brd" + JSON.stringify(lines), 700, 760, (p) => { for (const x of [180, 520]) p.band([[x, 750], [x, 300]], "#7a5236", 34, 8); p.poly([[30, 60], [670, 40], [680, 400], [24, 410]], "#d9b27a", 12); const g = p.g; g.fillStyle = "#3a2418"; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((s, i) => { let z = 150; g.font = `${z}px Anton`; while (g.measureText(s).width > 570) g.font = `${(z -= 4)}px Anton`; g.fillText(s, 352, 60 + (340 / (lines.length + 1)) * (i + 1) + 6); }); }, at, w, { pivot: 0.02, order: 2, tint: undefined });
/** a ball of vapour; t 0..1 from fresh to nearly gone */
export const vapour = (at: V3, w: number, t: number): Card[] => (t > 0 && t < 1 ? [fx(`vap${q(t, 24)}`, 500, 500, (p) => {
  const g = p.g, k = q(t, 24), B = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + 0.5, r = i ? 98 + 26 * Math.sin(i * 2.1) : 0; return [250 + r * Math.cos(a), 250 + r * 0.82 * Math.sin(a), (i ? 74 : 122) + 14 * Math.sin(i * 3.7)] as const; });
  for (const [x, y, r] of B) p.ell(x, y, r + 5, r + 5, "#9fc3a4", 0); for (const [x, y, r] of B) p.ell(x, y, r, r, "#d6ecd6", 0); for (const [x, y, r] of B) p.ell(x - r * 0.12, y - r * 0.18, r * 0.8, r * 0.78, "#f4fbf2", 0);
  if (k > 0.5) { g.globalCompositeOperation = "destination-out"; g.globalAlpha = Math.min(1, (k - 0.5) / 0.5); g.fillRect(0, 0, 500, 500); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
}, at, w * (0.6 + 0.6 * t), { soft: q(t, 24) > 0.5, order: 5, tint: undefined })] : []);
/** what the sky looks like to him: slow pastel rays */
export const swirl = (at: V3, w: number, t: number, a: number): Card => { const k = q((t * 0.12) % 1, 90), al = q(a, 10); return fx(`swl${k}${al}`, 600, 600, (p) => { const g = p.g, C = ["#ff9ec4", "#ffd27a", "#a8f0b0", "#8fd8ff", "#c9a8ff"]; g.save(); g.beginPath(); g.arc(300, 300, 298, 0, 7); g.clip(); g.globalAlpha = al; for (let i = 0; i < 15; i++) { g.fillStyle = C[i % 5]; g.beginPath(); g.moveTo(300, 300); for (let j = 0; j <= 24; j++) { const r = (j / 24) * 320, b = (i / 15 + k / 3) * 6.2832 + 0.9 * Math.sin((r / 320) * 3); g.lineTo(300 + r * Math.cos(b), 300 + r * Math.sin(b)); } for (let j = 24; j >= 0; j--) { const r = (j / 24) * 320, b = ((i + 1) / 15 + k / 3) * 6.2832 + 0.9 * Math.sin((r / 320) * 3); g.lineTo(300 + r * Math.cos(b), 300 + r * Math.sin(b)); } g.fill(); } g.restore(); }, at, w, { soft: true, order: -0.4, tint: "#ffffff" }); };
/** the battle plan: a week on an easel. `on` circles Tuesday */
export const plan = (at: V3, w: number, on: boolean): Card => fx("plan" + on, 900, 1000, (p) => {
  for (const s of [-1, 1]) p.band([[450 + s * 60, 60], [450 + s * 330, 985]], "#8a5a34", 26, 8); p.poly([[40, 90], [860, 70], [870, 690], [30, 700]], "#f4ead0", 13); const g = p.g; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#2a3a6e"; g.font = "96px Anton"; g.fillText("THE PLAN", 450, 160);
  ["MON", "TUE", "WED"].forEach((d, i) => { const x = 175 + i * 275; p.poly([[x - 115, 260], [x + 115, 255], [x + 118, 480], [x - 118, 484]], "#ffffff", 8); g.fillStyle = INK; g.font = "104px Anton"; g.fillText(d, x, 374); });
  if (on) { p.g.strokeStyle = "#d8343c"; p.ell(450, 370, 158, 142, null, 0); p.arc(450, 370, 160, 142, -80, 292, 17, "#d8343c"); for (const x of [175, 725]) { const s = x < 450 ? 1 : -1; p.stroke([[x, 640], [450 - s * 90, 540]], 17, "#d8343c"); p.stroke([[450 - s * 150, 535], [450 - s * 90, 540], [450 - s * 118, 592]], 17, "#d8343c"); } }
}, at, w, { pivot: 0.02, order: 2, tint: undefined });
/** a snail with somewhere to be */
export const snail = (at: V3, w: number, t: number): Card => { const k = q(Math.sin(t * 7), 3); return fx(`snl${k}`, 500, 340, (p) => { p.poly([[40, 312], ...curve([40, 312], [90, 268], [330, 258], 8), ...curve([330, 258], [372, 160], [410 + 8 * k, 130], 8), ...curve([410 + 8 * k, 130], [474, 150], [462, 220], 8), ...curve([462, 220], [440, 312], [400, 316], 8)], "#e8c08a", 11); for (const d of [0, 40]) { p.stroke([[412 + d * 0.9, 140], [420 + d * 1.2 + 6 * k, 66]], 13); p.ell(420 + d * 1.2 + 6 * k, 60, 15, 17, "#ffffff", 7); p.dot(425 + d * 1.2 + 6 * k, 61, 6); } p.ell(215, 180, 122, 116, "#c8643f", 12); p.ell(220, 188, 78, 74, null, 10); p.ell(226, 196, 36, 34, null, 10); p.arc(438, 196, 22, 14, 20, 150, 7); }, at, w, { pivot: 0.05, order: 2, tint: undefined }); };
