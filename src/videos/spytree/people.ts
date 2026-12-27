// The cast, drawn with the shared toon Pen (templates/bridge/toon.ts): bean heads, plum ink, stick-ish limbs.
// Design canvas 800 x 1000 with the figure centred on x = 400 and the soles at y = 975; 1000 units = 2.16 m.
import { Pen, P2, INK, Expr, blobPts, headBlob, thickAngle, mix, mul, rad, curve, faceFront, faceSide, ellPts, SH_SKIN, Blob, SKINS } from "../../../templates/bridge/toon";

export type Kind = "brit" | "german" | "artist" | "worker";
const WEAR: Record<Kind, { coat: string; pants: string; boots: string }> = {
  brit: { coat: "#a08a4c", pants: "#8b7743", boots: "#4a3022" },
  german: { coat: "#7f9a97", pants: "#6c8380", boots: "#2c2a33" },
  artist: { coat: "#e9dcb8", pants: "#7b6a45", boots: "#5a3a26" },
  worker: { coat: "#5f8fb5", pants: "#6b5a4c", boots: "#3a2a26" },
};
const CLOTH: [number, number, number] = [0.66, 0.66, 0.74];
const LIGHT = rad(-125), TH = thickAngle(LIGHT);
const A = 118, u = (2 * A) / 100, HH = 222, SOLE = 975, CX = 400;
const BOT0 = SOLE - 1.4 * HH, OW = 5 * u;
/** handy anchors for hand targets (standing figure, no tilt) */
export const AT = { chin: BOT0 - 1.1 * HH, sh: BOT0 - 0.98 * HH, bot: BOT0, head: BOT0 - 1.6 * HH, crown: BOT0 - 2.1 * HH, u, HH, cx: CX };

export type Pose = {
  kind: Kind; view?: "front" | "side" | "back"; expr?: Expr; look?: number; blink?: number; seed?: number;
  legs?: "stand" | "sit" | "kneel" | "none"; tilt?: number; headTilt?: number; bob?: number;
  /** hand targets on the canvas (left / right on screen); undefined = hanging */
  l?: P2; r?: P2; hat?: boolean; tash?: string; behind?: (p: Pen) => void; front?: (p: Pen) => void; sweat?: boolean;
};

const limb = (p: Pen, pts: P2[], w: number, col: string) => { p.stroke(pts, w + 4.4 * u, INK); p.stroke(pts, w, col); };
const boot = (p: Pen, x: number, y: number, dir: number, col: string) => { p.stroke([[x, y - 5 * u], [x, y - 2 * u], [x + dir * 11 * u, y - 1 * u]], 13 * u, INK); p.stroke([[x, y - 5 * u], [x, y - 2 * u], [x + dir * 11 * u, y - 1 * u]], 8.6 * u, col); };

const helmet = (p: Pen, kind: Kind, cx: number, hc: number, view: string) => {
  const y = hc - (kind === "german" ? 0.25 : 0.2) * HH, s = view === "side" ? 1 : 0;
  if (kind === "brit") {
    const dome = [...ellPts(cx, y, 47 * u, 34 * u, 180, 360)], c = "#7f8a4a";
    p.shadedFill(dome, c, mul(c, CLOTH), LIGHT, 48 * u, 0.4); p.inkRing(dome, OW, TH, 0.3);
    const brim = ellPts(cx, y + 1 * u, 67 * u, 10.5 * u); p.shadedFill(brim, mix(c, "#ffffff", 0.08), mul(c, CLOTH), LIGHT, 68 * u, 0.4); p.inkRing(brim, OW, TH, 0.3);
    p.arc(cx, y, 34 * u, 23 * u, 205, 262, 3 * u, mix(c, "#ffffff", 0.4));
  } else if (kind === "german") {
    const c = "#8d9a86", dome = [...ellPts(cx, y + 3 * u, 50 * u, 45 * u, 180, 360)];
    p.poly([[cx - 6 * u, y - 39 * u], [cx + 6 * u, y - 39 * u], [cx + 1.5 * u, y - 66 * u], [cx - 1.5 * u, y - 66 * u]], c, 4 * u);
    p.ell(cx, y - 40 * u, 11 * u, 5 * u, c, 4 * u);
    p.shadedFill(dome, c, mul(c, CLOTH), LIGHT, 50 * u, 0.4); p.inkRing(dome, OW, TH, 0.3);
    p.arc(cx, y + 2 * u, 36 * u, 33 * u, 205, 260, 3 * u, mix(c, "#ffffff", 0.4));
    if (view === "back") p.ell(cx, y + 3 * u, 51 * u, 13 * u, mul(c, [0.8, 0.8, 0.85]), 4 * u, 0, 180);
    else p.ell(cx + s * 30 * u, y + 2 * u, (s ? 40 : 45) * u, 11 * u, "#23232c", 3 * u, 0, 180);
  } else if (kind === "artist") {
    const c = "#a08a4c"; // officer's cap
    p.poly([[cx - 45 * u, y + 2 * u], [cx - 62 * u, y - 24 * u], [cx - 40 * u, y - 38 * u], [cx + 40 * u, y - 38 * u], [cx + 62 * u, y - 24 * u], [cx + 45 * u, y + 2 * u]], c, OW);
    p.band([[cx - 45 * u, y - 3 * u], [cx + 45 * u, y - 3 * u]], mul(c, CLOTH), 9 * u, 1.2 * u);
    p.dot(cx + s * 34 * u, y - 14 * u, 6 * u); p.dot(cx + s * 34 * u, y - 14 * u, 4 * u, "#ffd35a");
    p.ell(cx + s * 34 * u, y + 1 * u, (s ? 28 : 38) * u, 11 * u, "#5a3a26", 3 * u, 0, 180);
  } else {
    const c = "#8a5a3c"; // flat cap
    const cap = ellPts(cx - s * 2 * u, y - 5 * u, 53 * u, 24 * u, 170, 370); p.shadedFill(cap, c, mul(c, CLOTH), LIGHT, 52 * u, 0.4); p.inkRing(cap, OW, TH, 0.3);
    p.ell(cx + s * 32 * u, y - 1 * u, (s ? 32 : 42) * u, 9 * u, mul(c, [0.8, 0.8, 0.8]), 3 * u, 0, 180);
  }
};

export const person = (p: Pen, o: Pose) => {
  const { kind, view = "front", expr = "neutral", look = 0, blink = 0, seed = 1, legs = "stand", tilt = 0, headTilt = 0, bob = 0 } = o;
  const W = WEAR[kind], side = view === "side", skin = SKINS[seed % 3], near = mix(W.coat, INK, 0.12), pants = W.pants;
  const drop = legs === "kneel" ? 0.62 * HH : 0, bot = BOT0 + drop + bob, chin = bot - 1.1 * HH, hc = chin - 0.5 * HH, hip = bot - 0.12 * HH;
  p.rot = null;
  if (legs === "stand") {
    if (side) for (const [dx, c] of [[-13, mix(pants, INK, 0.3)], [11, pants]] as [number, string][]) { limb(p, [[CX, hip], [CX + dx * u, SOLE - 7 * u]], 10 * u, c); boot(p, CX + dx * u, SOLE, 1, W.boots); }
    else for (const s of [-1, 1]) { limb(p, [[CX + s * 14 * u, hip], [CX + s * 17 * u, SOLE - 8 * u]], 11 * u, pants); boot(p, CX + s * 17 * u, SOLE, s, W.boots); }
  } else if (legs === "sit") {
    for (const s of [-1, 1]) { const x = CX + s * 24 * u; limb(p, curve([CX + s * 13 * u, hip], [x + s * 6 * u, bot + 0.12 * HH], [x, bot + 0.72 * HH]), 11 * u, pants); boot(p, x, bot + 0.86 * HH, s, W.boots); }
  } else if (legs === "kneel") {
    limb(p, [[CX, hip], [CX - 6 * u, SOLE - 7 * u], [CX - 46 * u, SOLE - 7 * u]], 10 * u, mix(pants, INK, 0.3));
    limb(p, [[CX, hip], [CX + 34 * u, SOLE - 42 * u], [CX + 32 * u, SOLE - 8 * u]], 11 * u, pants); boot(p, CX + 32 * u, SOLE, 1, W.boots);
  }
  p.rot = tilt ? [rad(tilt), CX, hip] : null;
  o.behind?.(p);
  const T: Blob = { a: (side ? 34 : 41) * u, b: 0.5 * (bot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.8, egg: 0.13, asym: 0, rot: 0, noise: 0.006, seed: seed + 7 };
  const tp = blobPts(CX, bot - T.b, T), sy = chin + 0.16 * HH;
  const arm = (s: number, hand?: P2, col = near) => {
    const S: P2 = [CX + s * (side ? 4 : 34) * u, sy], H: P2 = hand ?? [CX + s * (side ? 9 : 48) * u, chin + 1.02 * HH];
    const mx = (S[0] + H[0]) / 2, my = (S[1] + H[1]) / 2, d = Math.hypot(H[0] - S[0], H[1] - S[1]), bend = Math.max(0, 0.95 * HH - d) * 0.55 + 3 * u;
    const K: P2 = side ? [mx - bend * 0.25, my + bend] : [mx + s * bend, my + bend * 0.45];
    const c = curve(S, K, H, 14); limb(p, c, 9.5 * u, col); p.dot(H[0], H[1], 8 * u); p.dot(H[0], H[1], 5.6 * u, skin);
  };
  if (side) arm(-1, o.l, mix(W.coat, INK, 0.35));
  p.gradFill(tp, W.coat, mul(W.coat, CLOTH), LIGHT);
  p.clip(tp, () => {
    const dk = mul(W.coat, [0.72, 0.72, 0.76]);
    if (view === "back") { p.band([[CX - 60 * u, bot - 0.34 * HH], [CX + 60 * u, bot - 0.34 * HH]], "#6b4a2c", 8 * u, 1.6 * u); p.stroke([[CX, chin], [CX, bot]], 2.2 * u, dk); return; }
    if (kind === "worker") { p.poly([[CX - 24 * u, chin + 0.25 * HH], [CX + 24 * u, chin + 0.25 * HH], [CX + 38 * u, bot + 40], [CX - 38 * u, bot + 40]], "#b8763f", 3.4 * u); p.stroke([[CX - 24 * u, chin + 0.25 * HH], [CX - 17 * u, chin - 20]], 4 * u, "#8a5530"); p.stroke([[CX + 24 * u, chin + 0.25 * HH], [CX + 17 * u, chin - 20]], 4 * u, "#8a5530"); return; }
    if (kind === "artist") { p.poly([[CX - 17 * u, chin - 10], [CX + 17 * u, chin - 10], [CX + 7 * u, chin + 0.26 * HH], [CX - 5 * u, chin + 0.3 * HH]], "#d8503c", 3 * u); for (const [x, y, c] of [[-22, 0.55, "#4f8fd0"], [14, 0.72, "#6a9a4a"], [-6, 0.84, "#d8a03c"], [25, 0.42, "#d8503c"]] as [number, number, string][]) p.ell(CX + x * u, chin + y * HH, 5.5 * u, 4 * u, c, 0); return; }
    if (kind === "brit") for (const s of side ? [1] : [-1, 1]) p.band([[CX + s * 21 * u, chin - 20], [CX + s * 17 * u, bot]], "#c9b27c", 5 * u, 1.5 * u);
    p.band([[CX - 60 * u, bot - 0.3 * HH], [CX + 60 * u, bot - 0.3 * HH]], kind === "brit" ? "#c9b27c" : "#4a3528", 8 * u, 1.6 * u);
    for (let i = 0; i < 4; i++) p.dot(CX + (side ? 22 : 0) * u, chin + (0.16 + i * 0.18) * HH, 2.8 * u, kind === "brit" ? "#e8c86a" : "#d9dde0");
  });
  p.inkRing(tp, OW, TH);
  // raised hands go behind the head for the back view, in front of the body otherwise
  if (!side) { arm(-1, o.l); arm(1, o.r); } else arm(1, o.r);
  const cr = Math.cos(rad(tilt)), sr = Math.sin(rad(tilt)), dy = chin - hip;
  p.rot = tilt || headTilt ? [rad(tilt + headTilt), CX, chin, -dy * sr, dy * cr - dy] : null;
  const H = { ...headBlob(seed, A, side ? 1 : 0), ...(side ? { asym: 0.12 } : {}) }, hp = blobPts(CX + (side ? 4 * u : 0), hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), LIGHT, H.a);
  if (view === "back") p.clip(hp, () => p.ell(CX, hc - 6 * u, 60 * u, 40 * u, "#6b4630", 0));
  p.inkRing(hp, OW, TH);
  if (view === "front") faceFront(p, CX, hc + 5 * u, 2 * A, expr, 0, look, blink, true, skin, o.tash);
  if (side) faceSide(p, CX + 4 * u, hc + 5 * u, 2 * A, expr, blink, true, skin, o.tash);
  if (o.hat === false) { const hy = hc - 20 * u; p.clip(hp, () => { p.ell(CX - 4 * u, hy - 24 * u, 62 * u, 26 * u, "#6b4630", 4 * u); }); p.inkRing(hp, OW, TH); }
  if (o.hat !== false) helmet(p, kind, CX + (side ? 3 * u : 0), hc, view);
  if (o.sweat) { p.ell(CX + 42 * u, hc + 2 * u, 3.4 * u, 5.6 * u, "#a8dcff", 2 * u); p.ell(CX - 45 * u, hc + 14 * u, 2.8 * u, 4.6 * u, "#a8dcff", 2 * u); }
  p.rot = tilt ? [rad(tilt), CX, hip] : null;
  o.front?.(p);
  p.rot = null;
};

/** the slit in the bark, 600 x 240: open 0..1 (0 = a thin dark crack), eyes looking along x */
export const slit = (p: Pen, open: number, eyes: number, look: number, blink: number) => {
  const h = 16 + 72 * open, pts = ellPts(300, 120, 250, h, 0, 360, -2);
  p.poly(pts, "#120c14", 15);
  if (eyes > 0.02) p.clip(pts, () => {
    for (const s of [-1, 1]) {
      const x = 300 + s * 92;
      p.ell(x, 122, 66, 66 * eyes, "#ffffff", 9);
      p.clip(ellPts(x, 122, 62, 62 * eyes), () => { p.dot(x + look * 28, 124, 27); p.dot(x + look * 28 - 9, 115, 8, "#ffffff"); });
      if (blink > 0) p.ell(x, 122 - 70 * (1 - blink) * 0.9, 72, 70, "#d9a884", 9);
    }
  });
  p.poly(pts, null, 13);
};

/** the artist's sketch, 900 x 1200: the willow appears line by line (t 0..1), then a pencil in a hand follows the last line */
export const sketch = (p: Pen, t: number) => {
  p.poly([[20, 20], [880, 26], [872, 1180], [28, 1174]], "#fff3d6", 14);
  for (let i = 0; i < 9; i++) p.ell(110 + i * 85, 60, 13, 13, "#8a7a68", 6);
  const G = "#4a4048", lines: P2[][] = [
    [[90, 985], [300, 965], [560, 978], [820, 960]],
    curve([330, 975], [385, 760], [350, 500], 14), curve([575, 975], [520, 760], [560, 500], 14),
    curve([350, 500], [450, 400], [560, 500], 14),
    ...[[-150, 250], [-95, 170], [-40, 140], [25, 130], [80, 165], [140, 235]].map(([x, y], i) => curve([400 + i * 22, 455], [420 + x * 0.55 + i * 6, 330], [455 + x, y + 20], 10)),
    curve([415, 900], [440, 750], [410, 560], 8), curve([490, 930], [470, 760], [500, 580], 8), curve([450, 700], [470, 640], [455, 560], 6),
  ];
  const n = lines.length, q = Math.min(n - 0.001, t * n); let tip: P2 = lines[0][0];
  lines.forEach((l, i) => { const k = Math.max(0, Math.min(1, q - i)); if (k <= 0) return; const m = Math.max(2, Math.ceil(k * l.length)); p.stroke(l.slice(0, m), i < 4 ? 13 : 9, G); tip = l[Math.min(m, l.length) - 1]; });
  const d: P2 = [tip[0] + 150, tip[1] + 170];
  p.stroke([[d[0] + 40, d[1] + 40], [d[0] + 620, d[1] + 690]], 150, INK); p.stroke([[d[0] + 40, d[1] + 40], [d[0] + 620, d[1] + 690]], 122, "#e9dcb8");
  p.stroke([tip, [d[0] + 60, d[1] - 60]], 34, INK); p.stroke([[tip[0] + 26, tip[1] + 14], [d[0] + 60, d[1] - 60]], 20, "#ffb52e");
  p.dot(d[0], d[1], 74); p.dot(d[0], d[1], 61, SKINS[0]); p.dot(d[0] - 52, d[1] - 42, 30); p.dot(d[0] - 52, d[1] - 42, 20, SKINS[0]);
};

/** muzzle flash, 800 x 800, pointing up from (400, 760) */
export const muzzle = (p: Pen, t: number) => {
  const k = Math.min(1, t * 3 + 0.7), a = 1 - Math.max(0, t - 0.35) / 0.65, pts = (s: number): P2[] => { const o: P2[] = []; for (let i = 0; i < 22; i++) { const an = (i / 22) * Math.PI * 2, r = (i % 2 ? 0.55 : 1) * s * k; o.push([400 + Math.cos(an) * r * 0.62, 420 + Math.sin(an) * r]); } return o; };
  if (a <= 0) return;
  p.g.globalAlpha = Math.min(1, a * 1.6);
  p.poly(pts(340), "#ff8a1e", 14); p.poly(pts(235), "#ffd23c", 0); p.poly(pts(130), "#fffbe0", 0);
  p.g.globalAlpha = 1;
};
/** cartoon puff cloud, 400 x 400 */
export const puff = (p: Pen, seed: number, col: string) => {
  const c: [number, number, number][] = [[200, 210, 105], [115, 235, 72], [285, 235, 76], [160, 140, 74], [245, 145, 70]];
  c.forEach(([x, y, r], i) => p.ell(x + 8 * Math.sin(seed * 3 + i), y, r, r, null, 18)); c.forEach(([x, y, r], i) => p.ell(x + 8 * Math.sin(seed * 3 + i), y, r, r, col, 0));
};
/** impact star, 400 x 400 */
export const star = (p: Pen, t: number) => {
  const o: P2[] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, r = (i % 2 ? 70 : 170) * (0.6 + 0.5 * t); o.push([200 + Math.cos(a) * r, 200 + Math.sin(a) * r]); }
  p.poly(o, "#ffe25a", 14);
};
/** crow on a branch, 400 x 400, feet at y = 370 */
export const crow = (p: Pen, turn: number, caw: number) => {
  const s = turn;
  p.stroke([[185, 330], [180, 372]], 9); p.stroke([[215, 330], [218, 372]], 9);
  p.poly([[200 - s * 40, 210], [200 - s * 165, 300], [200 - s * 140, 325], [200 - s * 30, 320]], "#3a3350", 10);
  p.ell(200, 255, 78, 82, "#3a3350", 11); p.ell(200 + s * 28, 150, 56, 54, "#3a3350", 11);
  p.poly([[200 + s * 74, 132 - caw * 14], [200 + s * 142, 150 - caw * 20], [200 + s * 76, 156]], "#ffb52e", 8); p.poly([[200 + s * 76, 156], [200 + s * 128, 160 + caw * 18], [200 + s * 72, 172 + caw * 6]], "#e8962a", 8);
  p.dot(200 + s * 44, 140, 15, "#ffffff"); p.dot(200 + s * 48, 141, 8);
};
