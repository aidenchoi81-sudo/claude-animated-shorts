// "The Tree That Was a Spy": timing, cameras, light changes and on-screen text. 1080x1920, 30 fps, 43.5 s.
//
// FACTS. In 1916 the British army began putting up hollow steel observation trees on the Western Front, an idea taken
// from the French. An artist sketched a real dead tree (at dawn, from No Man's Land), a workshop built a copy, and at
// night, under the noise of artillery, the real tree was cut down and the copy took its place.
//   Imperial War Museums: https://www.iwm.org.uk/history/why-the-british-army-built-fake-trees-during-the-first-world-war
//   Willow, March 1916, Leon Underwood: https://en.wikipedia.org/wiki/Camouflage_tree
// The film joins the museum's general method with the willow story; it is not a record of one documented night.
//
// Everything is timed to voice.json (narration lines in seconds). sound.py repeats the hit frames below.
// World: metres, y up. The tree stands at the origin; British trench at z = +22, German trench at z = -22.
import * as THREE from "three";

export const FPS = 30;
export const TOTAL = 1305;

export type Light = "dusk" | "day" | "dawn" | "night" | "shop" | "sunrise";
export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number; blur?: number; focus?: V3 };

const c01 = (x: number) => Math.max(0, Math.min(1, x));
export const smoother = (x: number) => { const t = c01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ramp = (f: number, a: number, b: number) => c01((f - a) / (b - a));
export const easeOut = (x: number) => 1 - (1 - c01(x)) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const l3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const SX = 200; // the workshop is built this far along x
export const PAD: V3 = [120, 5, 0]; // the sketch pad close-up
export const HX = 1.42; // the two trees of the first shot stand at x = -HX (fake) and +HX (real)

// ---- hits (frames) ----
export const PANEL = 48; // the bark swings off
export const PING = 246; // bullet meets helmet
export const DROPS = [527, 541, 555, 569]; // steel sections land
export const WRAP = [590, 598, 606, 614, 622, 632]; // bark pieces snap on
export const SHOTS_FIRED = [868, 893, 918];
export const CRACK = 976; // the real tree starts to fall
export const THUD = 1034; // the fake lands
export const OPEN = 1138; // eyes open

type Shot = { id: string; a: number; b: number; light: Light; cam: (t: number, f: number) => Cam };
const glide = (A: Cam, B: Cam, e: (t: number) => number = (t) => t) => (t: number): Cam => {
  const k = e(t);
  return { pos: l3(A.pos, B.pos, k), look: l3(A.look, B.look, k), fov: lerp(A.fov, B.fov, k), roll: lerp(A.roll ?? 0, B.roll ?? 0, k), blur: lerp(A.blur ?? 0, B.blur ?? 0, k), focus: A.focus };
};
/** quick start that settles into a slow creep */
const settle = (t: number) => 0.75 * easeOut(t * 2.2) + 0.25 * t;
const PAIR: Cam = { pos: [0, 1.4, 14.2], look: [0, 4.1, 0], fov: 41 };
const ENEMY: Cam = { pos: [0.06, 1.42, -27.4], look: [0, 1.75, 0], fov: 25, blur: 5, focus: [0, 2, 0] };

export const SHOTS: Shot[] = [
  { id: "pair", a: 0, b: 44, light: "dusk", cam: glide(PAIR, { pos: [-0.25, 1.6, 12.2], look: [-0.22, 3.6, 0], fov: 41 }, (t) => 0.55 * t + 0.45 * t * t) },
  { id: "inside", a: 44, b: 107, light: "dusk", cam: glide({ pos: [-HX + 0.7, 2.5, 5.6], look: [-HX, 2.3, 0], fov: 38, roll: -2, blur: 9, focus: [-HX, 2.3, 0] }, { pos: [-HX + 0.25, 2.5, 4.3], look: [-HX, 2.42, 0], fov: 38, blur: 9, focus: [-HX, 2.3, 0] }, settle) },
  { id: "front", a: 107, b: 206, light: "day", cam: glide({ pos: [7, 7.5, 33], look: [0, 0.3, 9], fov: 46, roll: -2 }, { pos: [1.5, 15, 36], look: [0, 0.2, 3.5], fov: 45 }, smoother) },
  { id: "helmet", a: 206, b: 281, light: "day", cam: glide({ pos: [-4.2, -0.75, 22.25], look: [0, -0.12, 21.95], fov: 42, blur: 7, focus: [0, 0, 22] }, { pos: [-3.7, -0.85, 22.2], look: [0, -0.02, 21.95], fov: 42, roll: 1.5, blur: 7, focus: [0, 0, 22] }) },
  { id: "willow", a: 281, b: 379, light: "day", cam: glide({ pos: [-2.6, 0.7, 13], look: [0, 2.6, 0], fov: 42, roll: 2 }, { pos: [-0.7, 0.75, 8.6], look: [0, 3.05, 0], fov: 42 }, settle) },
  { id: "climb", a: 379, b: 411, light: "day", cam: glide({ pos: [1.5, 3.3, -6.8], look: [0, 4.75, 0], fov: 38, blur: 5, focus: [0, 4.6, 0] }, { pos: [1.1, 3.6, -5.6], look: [0, 4.8, 0], fov: 38, blur: 5, focus: [0, 4.6, 0] }) },
  { id: "stare", a: 411, b: 446, light: "day", cam: glide({ pos: [0, 2.1, -11.5], look: [0, 1.0, -21.5], fov: 24, blur: 5, focus: [0, 0.7, -21.6] }, { pos: [0, 1.6, -13.6], look: [0, 1.0, -21.5], fov: 23, blur: 5, focus: [0, 0.7, -21.6] }) },
  { id: "artist", a: 446, b: 490, light: "dawn", cam: glide({ pos: [0.75, 1.0, 11.0], look: [0.3, 1.75, 0], fov: 42, blur: 5, focus: [0.9, 0.7, 6.6] }, { pos: [0.65, 1.0, 10.4], look: [0.3, 1.7, 0], fov: 41, blur: 5, focus: [0.9, 0.7, 6.6] }) },
  { id: "pad", a: 490, b: 519, light: "dawn", cam: glide({ pos: [PAD[0] + 0.1, PAD[1] - 0.1, 3.2], look: PAD, fov: 36, roll: -3 }, { pos: [PAD[0], PAD[1], 2.85], look: PAD, fov: 36 }) },
  { id: "steel", a: 519, b: 585, light: "shop", cam: glide({ pos: [SX, 1.7, 8.6], look: [SX, 2.6, 0], fov: 44 }, { pos: [SX + 0.5, 1.8, 7.7], look: [SX, 2.6, 0], fov: 44 }) },
  { id: "skin", a: 585, b: 650, light: "shop", cam: glide({ pos: [SX - 2.0, 1.3, 7.2], look: [SX, 2.7, 0], fov: 43, roll: 2 }, { pos: [SX - 1.0, 1.6, 7.8], look: [SX, 2.75, 0], fov: 43 }, settle) },
  { id: "problem", a: 650, b: 698, light: "shop", cam: (t, f) => {
    const k = smoother(ramp(f, 675, 690)), u = ramp(f, 688, 698);
    const A: Cam = { pos: [SX, 1.5, 7.7 - 0.3 * t], look: [SX, 1.75, 0], fov: 40 }, B: Cam = { pos: [SX + 1.7, 2.1, 2.7 - 0.5 * u], look: [SX + 2.5, 2.35, -3], fov: 40 };
    return glide(A, B)(k);
  } },
  { id: "real", a: 698, b: 756, light: "day", cam: glide({ pos: [2.3, 0.9, 10.4], look: [0, 2.9, 0], fov: 42, roll: -2 }, { pos: [1.6, 1.0, 8.8], look: [0, 3.05, 0], fov: 42 }) },
  { id: "enemy", a: 756, b: 862, light: "day", cam: glide(ENEMY, { ...ENEMY, pos: [-0.05, 1.42, -26.7], fov: 24.2 }) },
  { id: "guns", a: 862, b: 940, light: "night", cam: glide({ pos: [-5.5, 0.8, 37.2], look: [0.35, 1.95, 43.5], fov: 43, roll: -3 }, { pos: [-5.1, 0.9, 37.7], look: [0.35, 1.9, 43.5], fov: 43, roll: -1 }) },
  { id: "saw", a: 940, b: 1003, light: "night", cam: glide({ pos: [0.3, 1.2, 10.4], look: [0, 2.2, 0], fov: 43 }, { pos: [0, 1.2, 9.3], look: [0, 2.05, 0], fov: 42 }) },
  { id: "raise", a: 1003, b: 1045, light: "night", cam: glide({ pos: [-0.9, 1.0, 11.0], look: [-0.25, 2.7, 0], fov: 42, roll: 2 }, { pos: [-0.5, 1.1, 10.3], look: [-0.2, 2.8, 0], fov: 42 }) },
  { id: "sunrise", a: 1045, b: 1112, light: "sunrise", cam: glide(ENEMY, { ...ENEMY, pos: [-0.02, 1.42, -26.9], fov: 24.4 }) },
  { id: "eyes", a: 1112, b: 1181, light: "sunrise", cam: glide({ pos: [0.75, 2.2, -5.6], look: [0, 2.72, 0], fov: 36, blur: 8, focus: [0, 2.72, -0.5] }, { pos: [0.04, 2.7, -2.75], look: [0, 2.71, 0], fov: 36, blur: 8, focus: [0, 2.72, -0.5] }, (t) => smoother(t * 1.15) * 0.93 + 0.07 * t) },
  { id: "choose", a: 1181, b: TOTAL, light: "dusk", cam: glide({ ...PAIR, pos: [0, 1.5, 13.2] }, PAIR, (t) => 0.4 * t + 0.6 * easeOut(t)) },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

const KICKS: [number, number][] = [[PING, 0.012], ...DROPS.map((d) => [d, 0.018] as [number, number]), ...SHOTS_FIRED.map((d) => [d, 0.045] as [number, number]), [CRACK + 24, 0.03], [THUD, 0.05]];
const kick = (f: number) => { for (const [a, s] of KICKS) { const d = f - a; if (d >= 0 && d < 8) return (d % 2 ? -1 : 1) * s * (1 - d / 8); } return 0; };

export const camAt = (f: number): Cam => { const s = shotAt(f); return s.cam((f - s.a) / (s.b - s.a), f); };
export const applyCam = (cam: THREE.PerspectiveCamera, f: number) => {
  const c = camAt(f), k = kick(f);
  cam.position.set(c.pos[0], c.pos[1] + k, c.pos[2]); cam.up.set(0, 1, 0);
  cam.lookAt(c.look[0], c.look[1] + k * 1.6, c.look[2]); cam.rotateZ(((c.roll ?? 0) * Math.PI) / 180);
  cam.fov = c.fov; cam.near = 0.15; cam.far = 700; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  return c;
};

/** 0 = day, 1 = night: the enemy's view darkens as "they wait for dark" */
export const nightfall = (f: number) => smoother(ramp(f, 818, 852));
/** flash of the guns, 0..1; the near gun on its shots, the far batteries flicker on the horizon while the crew works */
const FAR = [944, 951, 958, 966, 973, 981, 990, 998, 1007, 1016, 1024, 1033];
export const flash = (f: number) => {
  let v = 0;
  for (const a of SHOTS_FIRED) if (f >= a) v = Math.max(v, Math.exp(-(f - a) / 3.2));
  for (const a of FAR) if (f >= a) v = Math.max(v, 0.5 * Math.exp(-(f - a) / 2.6));
  return v;
};

// ---- on-screen text (from the approved script) ----
export type Text = { a: number; b: number; s: string; y?: number; x?: number; size?: number; col?: string };
const Y = "#ffd23c";
export const TEXTS: Text[] = [
  { a: 0, b: 44, s: "THIS TREE\nIS A SPY", col: Y },
  { a: 118, b: 178, s: "1916", size: 230 },
  { a: 330, b: 379, s: "PERFECT\nLOOKOUT?" },
  { a: 556, b: 585, s: "HOLLOW\nSTEEL" },
  { a: 658, b: 698, s: "ONE\nPROBLEM..." },
  { a: 946, b: 1003, s: "THE SWAP", col: Y },
  { a: 1140, b: 1181, s: "IT'S LOOKING\nBACK", size: 150, col: Y },
  { a: 1251, b: TOTAL, s: "LEFT", x: 25, y: 14.5, size: 150 },
  { a: 1258, b: TOTAL, s: "or", x: 46.5, y: 16, size: 84, col: Y },
  { a: 1265, b: TOTAL, s: "RIGHT?", x: 74, y: 14.5, size: 150 },
];
