// The man in the yellow raincoat, drawn with the shared toon Pen (toon.ts): bean head in a hood, a bell-shaped coat,
// stick legs and red rubber boots. 600 x 1000 design canvas, soles at y = 975.
import { Pen, P2, INK, Expr, blobPts, headBlob, thickAngle, mix, mul, rad, curve, ik, faceFront, faceSide, ellPts, SH_SKIN, Blob, rnd } from "../../../templates/bridge/toon";
import { STRIDE } from "./story";

const COAT = "#ffd01c", COAT_SH = "#dd8f22", COAT_HI = "#fff0a0", SEAM = "#b8701c", HOOD_IN = "#a8641f";
const BOOT = "#e0432f", BOOT_SH = "#a52a34", PANTS = "#39405c", SKIN = "#ffdcb8", TASH = "#4a2c1e";
const LIGHT = rad(-125), TH = thickAngle(LIGHT);
const H0 = headBlob(4, 118, 1);
const W = 2 * H0.a, HH = 2 * H0.b, u = W / 100, SOLE = 975, OW = 5 * u;
const LEGS = 1.4 * HH, TORSO = 1.12 * HH;

export type Pose = { phase: number; expr: Expr; blink: number; look?: number; f: number };

/** rounded closed shape through a few points (Chaikin); a point listed twice stays a crisp corner */
const soft = (pts: P2[], n = 3): P2[] => {
  let q = pts;
  for (let k = 0; k < n; k++) {
    const o: P2[] = [];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); });
    q = o;
  }
  return q.filter((a, i) => { const b = q[(i + 1) % q.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.2; });
};

const sleeve = (p: Pen, pts: P2[], far = false) => {
  const h = pts[pts.length - 1];
  p.dot(h[0], h[1], 6.4 * u, INK);
  const body = pts.slice(0, -1);
  p.stroke(body, 17 * u, INK);
  p.stroke(body, 11.5 * u, far ? COAT_SH : COAT);
  if (!far) p.stroke(body.slice(1, -2).map(([x, y]) => [x - 2.6 * u, y] as P2), 1.8 * u, COAT_HI);
};

/** little drops that jump off the hood and shoulders */
const patter = (p: Pen, f: number, cx: number, cy: number, r: number) => {
  for (let i = 0; i < 6; i++) {
    const k = Math.floor((f + i * 2) / 5), age = ((f + i * 2) % 5) / 5, a = rad(-165 + 150 * rnd(k * 7 + i, 3));
    const d = r + (6 + 20 * age) * u * 0.8, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d + 10 * age * age * u;
    p.stroke([[x, y], [x + Math.cos(a) * 3.5 * u * (1 - age), y + Math.sin(a) * 3.5 * u * (1 - age)]], 2.4 * u * (1 - 0.6 * age), "#cfe4ff");
  }
};

const bootSide = (p: Pen, ank: P2, pitch: number, near: boolean) => {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  const T = (x: number, y: number): P2 => [ank[0] + x * u * c - y * u * s, ank[1] + x * u * s + y * u * c];
  const top = 5; // sole below the ankle point
  const pts = soft([T(-8, -27), T(-8, -27), T(6, -27), T(6, -27), T(7, -9), T(19, -7), T(21, top), T(21, top), T(-9, top), T(-9, top)], 2);
  p.poly(pts, near ? BOOT : BOOT_SH, 4.2 * u);
  p.stroke([T(-7, -21), T(5.5, -21)], 2.4 * u, near ? "#ff8a6a" : BOOT);
  if (near) p.stroke([T(9, -4), T(15, -3)], 2.2 * u, "#ffb39a");
};

export const manSide = (p: Pen, o: Pose) => {
  const two = Math.PI * 2, ankY = SOLE - 7 * u, legLen = LEGS + 0.12 * HH - 7 * u;
  const st = (ph: number) => {
    const c = (((o.phase + ph) % 1) + 1) % 1;
    if (c < 0.5) { const s = c / 0.5; return { x: STRIDE / 2 - STRIDE * s, h: 0, stance: true, s }; }
    const s = (c - 0.5) / 0.5;
    return { x: -STRIDE / 2 + STRIDE * s - (STRIDE / Math.PI) * Math.sin(two * s), h: 62 * Math.sin(Math.PI * s), stance: false, s };
  };
  const N = st(0), F = st(0.5), S = N.stance ? N : F;
  const leff = legLen * (1 - 0.035 * Math.sin(Math.PI * S.s));
  const hipY = ankY - Math.sqrt(leff * leff - S.x * S.x);
  const lean = 5 + 2.5 * Math.cos(2 * two * o.phase), fwd = N.x / (STRIDE / 2);
  const bot = hipY + 0.12 * HH, chin = bot - TORSO, hc = chin - H0.b, cx = 302;
  // legs and boots
  p.rot = null;
  for (const [l, near] of [[F, false], [N, true]] as const) {
    const a: P2 = [300 + l.x, ankY - l.h], k = ik([300, hipY], a, legLen / 2, legLen / 2);
    p.stroke([[300, hipY], k, a], 7 * u, mix(PANTS, INK, near ? 0.35 : 0.65));
    bootSide(p, a, l.stance ? 0 : rad(38 * Math.sin(Math.PI * l.s) * (1 - 1.6 * l.s)), near);
  }
  p.rot = [rad(lean), 300, hipY];
  const S0: P2 = [cx, chin + 0.2 * HH], len = 0.92 * HH;
  const arm = (ang: number): P2[] => {
    const e: P2 = [S0[0] + Math.sin(ang) * len * 0.5, S0[1] + Math.cos(ang) * len * 0.5], a2 = ang + rad(ang > 0 ? 26 : 8);
    return curve(S0, e, [e[0] + Math.sin(a2) * len * 0.5, e[1] + Math.cos(a2) * len * 0.5]);
  };
  sleeve(p, arm(rad(34) * fwd + 0.08), true);
  // coat: the hem opens with the stride and trails a little behind it
  const open = Math.abs(fwd), lag = Math.sin(two * 2 * o.phase - 0.9), hem = bot + 0.27 * HH;
  const fx = cx + (35 + 9 * open) * u, bx = cx - (39 + 10 * open + 3 * lag) * u;
  const coat = soft([[cx - 15 * u, chin - 0.12 * HH], [cx + 14 * u, chin - 0.12 * HH], [cx + 25 * u, chin + 0.22 * HH], [cx + 30 * u, chin + 0.7 * HH], [fx - 0.5 * u, hem - 9 * u], [fx - 2 * u, hem - 1 * u],
    [cx, hem + 5 * u], [bx + 2.5 * u, hem - 3.5 * u - 3 * lag * u], [bx + 0.5 * u, hem - 12 * u - 3 * lag * u], [cx - 31 * u, chin + 0.7 * HH], [cx - 25 * u, chin + 0.22 * HH]]);
  p.gradFill(coat, COAT, COAT_SH, LIGHT, 0.4);
  p.clip(coat, () => {
    p.stroke([[bx, hem - 13 * u], [cx, hem - 4 * u], [fx, hem - 10 * u]], 1.6 * u, SEAM);
    p.stroke(curve([cx + 17 * u, chin], [cx + 23 * u, chin + 0.6 * HH], [fx - 9 * u, hem]), 1.8 * u, SEAM);
    p.stroke(curve([cx - 19 * u, chin + 0.3 * HH], [cx - 24 * u, chin + 0.7 * HH], [cx - 29 * u, chin + 1.05 * HH]), 3.2 * u, COAT_HI);
    for (let i = 0; i < 3; i++) { const y = chin + (0.24 + 0.32 * i) * HH, x = cx + (23.5 + 3 * i) * u; p.dot(x, y, 3.4 * u); p.dot(x, y, 2 * u, "#f6f0dc"); }
  });
  p.inkRing(coat, OW, TH);
  p.stroke([[cx - 4 * u, chin + 0.86 * HH], [cx + 13 * u, chin + 0.84 * HH]], 3 * u, SEAM);
  sleeve(p, arm(rad(-34) * fwd + 0.08));
  // hood, then the head showing through its opening
  const hx = 304, hood = blobPts(hx - 7 * u, hc - 1 * u, { ...H0, a: H0.a * 1.13, b: H0.b * 1.17, asym: 0, egg: 0.03, nTop: 1.8, rot: rad(-6), seed: 9 });
  p.shadedFill(hood, COAT, COAT_SH, LIGHT, H0.a * 1.13); p.inkRing(hood, OW, TH);
  const edge = curve([hx + 27 * u, hc - 60 * u], [hx - 15 * u, hc - 2 * u], [hx + 22 * u, hc + 57 * u], 16);
  const open2: P2[] = [...edge, [hx + 90 * u, hc + 70 * u], [hx + 90 * u, hc - 70 * u]];
  const head: Blob = { ...H0, asym: 0.12, rot: rad(3) }, hp = blobPts(hx, hc, head);
  p.clip(open2, () => { p.poly(hp.map(([x, y]) => [x + 1.5 * u, y] as P2), HOOD_IN, 0); p.shadedFill(hp, SKIN, mul(SKIN, SH_SKIN), LIGHT, H0.a); p.inkRing(hp, OW, TH); });
  p.clip(hp, () => p.stroke(edge.map(([x, y]) => [x + 3 * u, y] as P2), 6 * u, HOOD_IN));
  p.clip(hood, () => { p.stroke(edge, 9 * u, INK); p.stroke(edge.map(([x, y]) => [x - 0.6 * u, y] as P2), 4.6 * u, COAT_HI); });
  // the hood's little peak
  p.poly(soft([[hx + 6 * u, hc - 55 * u], [hx + 40 * u, hc - 43 * u], [hx + 56 * u, hc - 27 * u], [hx + 53 * u, hc - 24 * u], [hx + 32 * u, hc - 32 * u], [hx + 8 * u, hc - 44 * u]], 2), COAT, 3.6 * u);
  p.stroke(curve([hx - 44 * u, hc - 18 * u], [hx - 36 * u, hc - 36 * u], [hx - 20 * u, hc - 46 * u]), 3.4 * u, COAT_HI);
  faceSide(p, hx, hc + 3 * u, W, o.expr, o.blink, true, SKIN, TASH, true);
  patter(p, o.f, hx - 5 * u, hc, H0.a * 1.13);
  p.rot = null;
};

export const manFront = (p: Pen, o: Pose) => {
  const two = Math.PI * 2, bob = 0.022 * 777 * Math.cos(2 * two * o.phase);
  const bot = SOLE - LEGS + bob + 0.04 * HH, chin = bot - TORSO, hc = chin - H0.b, hipY = bot - 0.12 * HH, cx = 300, sway = 6 * Math.sin(two * o.phase);
  p.rot = null;
  // feet: the planted boot slides back (up the screen), the swinging one comes forward with a lift
  const foot = (ph: number) => {
    const c = (((o.phase + ph) % 1) + 1) % 1;
    if (c < 0.5) return { z: 1 - 4 * c, h: 0 };
    const s = (c - 0.5) / 0.5; return { z: -1 + 2 * s, h: 50 * Math.sin(Math.PI * s) };
  };
  const legs = [{ side: -1, ...foot(0) }, { side: 1, ...foot(0.5) }].sort((a, b) => a.z - b.z);
  legs.forEach((l, i) => {
    const near = i === 1, x = cx + l.side * 17 * u, y = SOLE - 6 * u + 15 * l.z - 8 - l.h, k = 1 + 0.07 * l.z;
    p.stroke(curve([cx + l.side * 13 * u, hipY], [x + l.side * (2 + l.h * 0.05) * u, (hipY + y) / 2], [x, y - 14 * u]), 7 * u, mix(PANTS, INK, near ? 0.35 : 0.6));
    const w = 9.5 * u * k, sq = l.h > 0 ? 1 - 0.0025 * l.h : 1;
    p.poly(soft([[x - w * 0.8, y - 27 * u * k * sq], [x - w * 0.8, y - 27 * u * k * sq], [x + w * 0.8, y - 27 * u * k * sq], [x + w * 0.8, y - 27 * u * k * sq], [x + w * 0.85, y - 9 * u], [x + w * 1.25 + l.side * 2 * u, y + 3 * u], [x + w * 0.8, y + 6 * u], [x - w * 0.8, y + 6 * u], [x - w * 1.25 + l.side * 2 * u, y + 3 * u], [x - w * 0.85, y - 9 * u]], 2),
      near ? BOOT : BOOT_SH, 4.2 * u);
    p.stroke([[x - w * 0.7, y - 21 * u * k * sq], [x + w * 0.7, y - 21 * u * k * sq]], 2.4 * u, near ? "#ff8a6a" : BOOT);
    p.arc(x + l.side * 2 * u, y - 1 * u, 6 * u, 5 * u, 200, 300, 2 * u, near ? "#ffb39a" : BOOT);
  });
  p.rot = [rad(1.8 * Math.sin(two * o.phase)), cx, bot];
  // sleeves swing towards and away from us: mostly a change of length
  const arms = [-1, 1].map((s) => {
    const a = Math.cos(two * o.phase) * -s, len = (0.86 + 0.07 * a) * HH, x0 = cx + s * 24 * u, y0 = chin + 0.24 * HH;
    return { s, a, pts: curve([x0, y0], [x0 + s * (15 + 2 * a) * u, y0 + len * 0.5], [x0 + s * (17 - 7 * a) * u, y0 + len]) };
  });
  for (const m of arms) if (m.a < 0) sleeve(p, m.pts);
  const hem = bot + 0.27 * HH, wob = 3 * Math.sin(two * 2 * o.phase - 0.8) * u;
  const coat = soft([[cx - 17 * u, chin - 0.12 * HH], [cx + 17 * u, chin - 0.12 * HH], [cx + 31 * u, chin + 0.22 * HH], [cx + 36 * u, chin + 0.7 * HH], [cx + 46 * u + wob + sway, hem - 11 * u], [cx + 45 * u + wob + sway, hem - 2.5 * u],
    [cx, hem + 7 * u], [cx - 45 * u - wob + sway, hem - 2.5 * u], [cx - 46 * u - wob + sway, hem - 11 * u], [cx - 36 * u, chin + 0.7 * HH], [cx - 31 * u, chin + 0.22 * HH]]);
  p.gradFill(coat, COAT, COAT_SH, LIGHT, 0.4);
  p.clip(coat, () => {
    p.stroke([[cx - 52 * u + sway, hem - 12 * u], [cx + sway * 0.5, hem - 2.5 * u], [cx + 52 * u + sway, hem - 12 * u]], 1.6 * u, SEAM);
    p.stroke(curve([cx + 7 * u, chin - 0.1 * HH], [cx + 7 * u, chin + 0.6 * HH], [cx + 8 * u + sway, hem + 8 * u]), 1.9 * u, SEAM);
    p.stroke(curve([cx - 24 * u, chin + 0.32 * HH], [cx - 29 * u, chin + 0.7 * HH], [cx - 35 * u + sway * 0.6, chin + 1.08 * HH]), 3.4 * u, COAT_HI);
    for (const s of [-1, 1]) p.poly(soft([[cx + s * 14 * u, chin + 0.82 * HH], [cx + s * 31 * u, chin + 0.84 * HH], [cx + s * 31 * u, chin + 0.94 * HH], [cx + s * 14 * u, chin + 0.92 * HH]], 1), mix(COAT, COAT_SH, 0.45), 2.2 * u);
    for (let i = 0; i < 3; i++) { const y = chin + (0.26 + 0.26 * i) * HH, x = cx + 1 * u; p.dot(x, y, 3.8 * u); p.dot(x, y, 2.3 * u, "#f6f0dc"); }
  });
  p.inkRing(coat, OW, TH);
  for (const m of arms) if (m.a >= 0) sleeve(p, m.pts);
  // hood with an oval opening
  const hood = blobPts(cx, hc - 3 * u, { ...H0, a: H0.a * 1.17, b: H0.b * 1.21, asym: 0, egg: 0.04, nTop: 1.7, rot: 0, seed: 9 });
  p.shadedFill(hood, COAT, COAT_SH, LIGHT, H0.a * 1.17); p.inkRing(hood, OW, TH);
  const hole = ellPts(cx + 1.5 * u, hc + 4 * u, 46 * u, 45 * u, 0, 360, 0, 60).slice(0, -1);
  p.poly(hole, HOOD_IN, 0);
  p.clip(hole, () => { const hp = ellPts(cx + 2 * u, hc + 10 * u, 45 * u, 46 * u); p.shadedFill(hp, SKIN, mul(SKIN, SH_SKIN), LIGHT, H0.a); });
  p.inkRing(hole, 4 * u, TH);
  p.arc(cx + 1.5 * u, hc + 4 * u, 50.5 * u, 50 * u, 195, 300, 2.6 * u, COAT_HI);
  p.stroke([[cx - 8 * u, hc + 53 * u], [cx - 12 * u, hc + 72 * u]], 2.2 * u, SEAM); // draw-strings
  p.stroke([[cx + 10 * u, hc + 53 * u], [cx + 14 * u, hc + 70 * u]], 2.2 * u, SEAM);
  faceFront(p, cx, hc + 6 * u, W * 0.94, o.expr, 0, o.look ?? 0, o.blink, true, SKIN, TASH, true);
  patter(p, o.f + 3, cx, hc - 3 * u, H0.a * 1.19);
  p.rot = null;
};

/** water thrown up by the boot, on an 800 x 800 card (water line at y = 690); t in 0..1 */
export const bootSplash = (p: Pen, t: number) => {
  const y0 = 690, rise = Math.max(0, Math.sin(Math.PI * Math.min(1, t * 1.75) ** 0.6)), light = "#d8ecff", blue = "#8fbcf4";
  if (rise > 0.04) for (const s of [-1, 1]) { // fanned tongues of water that share one outline, open in the middle for the boot
    const tongues = [[158, 80, 92], [124, 165, 74], [92, 105, 30]].map(([d, h0, out]) => {
      const x = 400 + s * (d + 60 * t), h = h0 * rise * (s > 0 ? 1.15 : 0.95), X = (k: number, o: number) => x + k + s * out * o * (0.6 + t), Y = (k: number) => y0 - h * k;
      return { x, h, X, Y, pts: soft([[X(-34, 0), y0 + 10], [X(-24, 0.15), Y(0.45)], [X(-12, 0.75), Y(0.92)], [X(4, 1.05), Y(1.04)], [X(14, 0.95), Y(0.86)], [X(20, 0.3), Y(0.42)], [X(34, 0), y0 + 10]], 3) };
    });
    for (const q of tongues) p.poly(q.pts, INK, 17);
    for (const q of tongues) p.poly(q.pts, blue, 0);
    for (const q of tongues) p.stroke(curve([q.X(-6, 0), q.Y(0.12)], [q.X(-4, 0.2), q.Y(0.5)], [q.X(-2, 0.7), q.Y(0.8)]), 8 * rise, light);
  }
  for (let i = 0; i < 13; i++) { // drops on ballistic arcs
    const a = rad(-158 + i * 11.4 + 5 * rnd(i, 1)), v = 330 + 520 * rnd(i, 2), T = t * 1.15;
    const x = 400 + Math.cos(a) * v * T * 0.85, y = y0 - 30 + Math.sin(a) * v * T + 720 * T * T, r = (7 + 13 * rnd(i, 3) ** 2) * (1 - 0.35 * t);
    if (t > 0.03 && y < y0 + 8) { p.ell(x, y, r, r * 1.3, i % 3 ? blue : light, 8); p.dot(x - r * 0.25, y - r * 0.4, r * 0.28, "#ffffff"); }
  }
};
