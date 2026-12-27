// Timeline of the Postmaster short. Everything is timed to the narration: W(line, "word") is the frame a word starts on.
// Shots are hard cuts; cameras are pure functions of the frame; fleetAt() places every vessel for a shot and frame.
import words from "./voice/words.json";
import type { Mood } from "./mats";
import type { V3 } from "./kit";
import { CON_X, DEEP_X, FL, GUN, LON_X, QY } from "./sets";

export const FPS = 30, TOTAL = 1800;
type Word = { w: string; s: number; e: number; line: number };
export const W = (line: number, w: string, n = 0) => { const h = (words as Word[]).filter((x) => x.line === line && x.w.toLowerCase() === w.toLowerCase())[n]; if (!h) throw new Error(`no word ${w} in line ${line}`); return Math.round(h.s * FPS); };
const E1 = (line: number) => Math.round(Math.max(...(words as Word[]).filter((x) => x.line === line).map((x) => x.e)) * FPS);

export const T = {
  spain: W(2, "Spain"), britain: W(2, "Britain"), or: W(2, "Or"), wine: W(3, "wine"), every: W(3, "every"), window: W(3, "window"),
  look: W(5, "one"), jump: W(5, "jump"), hands: W(6, "round"), boom: E1(7) + 5, guns: W(8, "guns"), empty: W(8, "empty"),
  right: W(9, "right"), not: W(10, "Not"), storm: W(11, "storms"), drunk: W(11, "drunk"), demand: W(11, "demanding"), sees: W(11, "Then"), gun: W(11, "revolver"),
  fall: W(11, "collapses"), heap: W(11, "heap"), no: W(12, "no"), near: W(12, "anywhere"), sends: W(12, "But"), take: W(12, "take"), they: W(13, "They"),
};
export type Place = "harbour" | "dining" | "consulate" | "london" | "deep" | "sea";
export type Shot = { id: string; a: number; b: number; mood: Mood; place: Place };
const S = (id: string, a: number, mood: Mood, place: Place) => ({ id, a, b: 0, mood, place });
export const SHOTS: Shot[] = [
  S("tow", 0, "night", "harbour"), S("hookDinner", W(1, "while") - 3, "night", "dining"),
  S("island", W(2, "The") - 3, "day", "harbour"), S("guard", T.spain - 3, "day", "harbour"),
  S("agent", W(3, "So") - 3, "night", "dining"), S("wine", T.wine - 4, "night", "dining"), S("backs", T.every - 3, "night", "dining"),
  S("sneak", W(4, "Which") - 3, "night", "harbour"), S("kayak", W(5, "Commandos") - 3, "night", "harbour"), S("watch", W(5, "watchmen") - 4, "night", "harbour"),
  S("climb", W(6, "More") - 3, "night", "harbour"), S("crew", W(6, "and") - 2, "night", "harbour"),
  S("bow", W(7, "Just") - 3, "night", "harbour"), S("deep", W(7, "ships") - 2, "deep", "deep"), S("plunger", W(7, "So") - 3, "night", "harbour"), S("boom", T.boom - 2, "night", "harbour"),
  S("town", W(8, "The") - 3, "night", "harbour"), S("flak", T.guns - 6, "night", "harbour"), S("bird", T.empty - 4, "night", "harbour"),
  S("slide", W(9, "Meanwhile") - 3, "night", "dining"), S("leave", W(10, "Thirty") - 3, "night", "harbour"), S("cheer", T.not - 3, "night", "harbour"),
  S("storm", W(11, "The") - 3, "office", "consulate"), S("revolver", T.sees - 2, "office", "consulate"), S("heap", T.fall - 9, "office", "consulate"),
  S("london", W(12, "And") - 3, "press", "london"), S("navy", T.sends - 3, "day", "sea"), S("lookout", T.take - 4, "day", "sea"), S("found", T.they - 4, "day", "sea"),
].map((s, i, a) => ({ ...s, b: a[i + 1]?.a ?? TOTAL }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const shot = (id: string) => SHOTS.find((s) => s.id === id)!;

// ---------------- maths ----------------
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const L = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (f: number, a: number, n: number) => ease((f - a) / n);
/** quick overshoot for pops */
export const pop = (f: number, a: number, n = 8) => { const u = clamp01((f - a) / n); return u <= 0 ? 0 : 1 + 1.6 * (u - 1) ** 3 + 0.6 * (u - 1) ** 2; };

// ---------------- fleet ----------------
export type Pose = { x: number; z: number; yaw?: number; y?: number };
export type Fleet = Partial<Record<"liner" | "likomba" | "barge" | "vulcan" | "nuneaton" | "violet" | "kayakA" | "kayakB", Pose>> & { tow?: [string, string][] };
const ANCHORED = { liner: { x: -8, z: 27 }, likomba: { x: 17, z: 15 }, barge: { x: 33, z: 18 } };
export const fleetAt = (id: string, f: number): Fleet => {
  const s = shot(id), n = f - s.a, v = n * 0.055;
  switch (id) {
    case "tow": return { vulcan: { x: 6 + n * 0.075, z: 27 }, liner: { x: -31 + n * 0.075, z: 27.5 }, tow: [["vulcan", "liner"]] };
    case "hookDinner": return { liner: { x: -4 + n * 0.11, z: 15 } };
    case "island": case "guard": return id === "island" ? ANCHORED : { liner: { x: -24, z: 30 }, likomba: { x: -11.5, z: 15 }, barge: { x: 33, z: 18 } };
    case "agent": case "wine": return { liner: { x: -2, z: 31 } };
    case "backs": return { liner: { x: -10, z: 34 }, vulcan: { x: -7 + n * 0.09, z: 17 } };
    case "sneak": return { vulcan: { x: -1.9, z: 52 - n * 0.07, yaw: Math.PI / 2 + 0.2 }, nuneaton: { x: 5.6, z: 62 - n * 0.085, yaw: Math.PI / 2 + 0.05 } };
    case "kayak": return { ...ANCHORED, liner: { x: -16, z: 10 }, kayakA: { x: -4 + n * 0.075, z: 25 }, kayakB: { x: -8.2 + n * 0.075, z: 22.4 } };
    case "watch": return { ...ANCHORED, kayakA: { x: 11.6 + v * 0.3, z: 19.6 } };
    case "climb": case "crew": case "plunger": return { liner: { x: 0, z: 27 }, vulcan: { x: -32, z: 34 } };
    case "bow": case "boom": return { liner: { x: 0, z: 27 } };
    case "slide": return { liner: { x: -21 + n * 0.17, z: 15.5 } };
    case "leave": return { vulcan: { x: 10 + v / 2, z: 82 + v, yaw: -1.1 }, liner: { x: -8 + v / 2, z: 46.5 + v, yaw: -1.1 }, nuneaton: { x: 20 + v / 2, z: 62 + v, yaw: -1.1 }, likomba: { x: 11 + v / 2, z: 44 + v, yaw: -1.1 }, barge: { x: 2 + v / 2, z: 26 + v, yaw: -1.1 }, tow: [["vulcan", "liner"], ["nuneaton", "likomba"], ["likomba", "barge"]] };
    case "cheer": return { vulcan: { x: 0 + v, z: 60 }, liner: { x: -39 + v, z: 61 }, tow: [["vulcan", "liner"]] };
    case "navy": return { violet: { x: -6 + n * 0.16, z: 0, yaw: -0.25 } };
    case "lookout": return { violet: { x: 0, z: 0 } };
    case "found": return { liner: { x: -3, z: -17, yaw: -0.12 }, vulcan: { x: 8.4, z: -3.5, yaw: Math.PI - 0.25 }, nuneaton: { x: -7.8, z: 0.5, yaw: -0.2 }, likomba: { x: 13, z: -24, yaw: 0.3 }, barge: { x: -9.5, z: -6.5, yaw: 0.15 } };
    default: return {};
  }
};
/** swell: height, roll, pitch */
export const swell = (key: string, f: number) => { const p = key.length * 1.7 + key.charCodeAt(0), big = key === "liner" || key === "violet" ? 0.4 : key.startsWith("kayak") ? 0.5 : 1, t = f / FPS; return { y: 0.12 * big * Math.sin(t * 1.5 + p), roll: 0.03 * big * Math.sin(t * 1.15 + p * 2), pitch: 0.016 * big * Math.sin(t * 1.35 + p * 3) }; };

// ---------------- cameras ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number; blur: number; focus?: V3 };
const at = (a: Omit<Cam, "roll" | "blur"> & Partial<Cam>, b: Partial<Cam>, e: number): Cam => {
  const m = (p: V3, q: V3 | undefined): V3 => (q ? [L(p[0], q[0], e), L(p[1], q[1], e), L(p[2], q[2], e)] : p);
  return { pos: m(a.pos, b.pos), look: m(a.look, b.look), fov: L(a.fov, b.fov ?? a.fov, e), roll: L(a.roll ?? 0, b.roll ?? a.roll ?? 0, e), blur: L(a.blur ?? 0, b.blur ?? a.blur ?? 0, e), focus: a.focus ? m(a.focus, b.focus) : undefined };
};
const add = (p: V3, x: number, y: number, z: number): V3 => [p[0] + x, p[1] + y, p[2] + z];
const CON: V3 = [CON_X, 0, 0], LON: V3 = [LON_X, 0, 0], DP: V3 = [DEEP_X, 0, 0];
const D = 4.4; // liner deck
const cams: Record<string, (f: number, n: number, u: number) => Cam> = {
  tow: (_f, n, u) => { const x = 6 + n * 0.075, c = at({ pos: [x + 20, 2.6, 34.5], look: [x - 1.5, 4.6, 27.6], fov: 46, roll: -3 }, { pos: [x + 15, 3.3, 33.8], look: [x + 1.6, 4.0, 27.2], roll: 1.5 }, ease(n / 74)); return at(c, { fov: c.fov * 0.94 }, u); },
  hookDinner: (_f, _n, u) => at({ pos: [0.5, FL + 2.5, -13], look: [0.1, FL + 2.15, -4], fov: 44, blur: 3, focus: [0, FL + 1.7, -4.4] }, { pos: [0.1, FL + 2.2, -11.2] }, u),
  island: (_f, n, u) => at({ pos: [62, 44, 128], look: [2, 22, -40], fov: 44 }, { pos: [22, 13, 66], look: [2, 10, -10] }, 0.25 * u + 0.75 * ease(n / 84)),
  guard: (f, _n, u) => { const c = at({ pos: [-14.3, QY + 2.0, -10.4], look: [-14.4, QY + 1.75, 0], fov: 42, blur: 5, focus: [-14.4, QY + 1.2, -3] }, { pos: [-14.3, QY + 1.75, -8.9], look: [-14.4, QY + 1.45, 0], roll: 2 }, ramp(f, T.britain - 8, 26)); return at(c, { fov: c.fov * 0.95 }, u); },
  agent: (_f, _n, u) => at({ pos: [0.9, FL + 2.0, -13], look: [0.2, FL + 1.75, -6], fov: 46, blur: 4, focus: [0.6, FL + 1.3, -8] }, { pos: [0.5, FL + 1.95, -12.2], look: [0.2, FL + 1.65, -6] }, ease(u * 0.9 + 0.05)),
  wine: (_f, _n, u) => at({ pos: [-0.6, FL + 1.85, -10.6], look: [-0.55, FL + 1.55, -4.4], fov: 38, blur: 11, roll: -3, focus: [-0.8, FL + 1.5, -5] }, { pos: [-0.6, FL + 1.75, -9.8], roll: 1 }, ease(u)),
  backs: (f, _n, u) => { const c = at({ pos: [-1.6, FL + 2.0, -9.6], look: [-0.9, FL + 1.75, -4], fov: 42, blur: 8, focus: [-0.8, FL + 1.6, -4.4] }, { pos: [0.4, FL + 2.75, -10.4], look: [0, FL + 2.45, 0], focus: [0, FL + 1.6, -4.4] }, ramp(f, T.every + 6, 34)); return at(c, { pos: [0, FL + 2.9, -8.2], look: [0, FL + 2.7, 0], focus: [0, 3, 17] }, ramp(f, T.window - 14, 26) * 0.9 + 0.1 * u); },
  sneak: (_f, n, u) => at({ pos: [1.6, 1.0, 29], look: [0.7, 5.6, 48], fov: 46, roll: 2 }, { pos: [0.6, 2.2, 30 - n * 0.01], look: [0.2, 4.6, 48], roll: -1.5 }, ease(u * 0.9 + 0.05)),
  kayak: (_f, n, u) => { const x = -4 + n * 0.075; return at({ pos: [x + 3.6, 1.5, 32.8], look: [x + 0.1, 2.0, 24], fov: 38, blur: 6, focus: [x, 1, 25] }, { pos: [x + 1.0, 1.15, 31.2], look: [x + 0.2, 1.65, 24], roll: -2 }, ease(u)); },
  watch: (f, _n, u) => { const c = at({ pos: [18.8, 2.6, 30], look: [17.6, 3.3, 15], fov: 36, blur: 5, focus: [17.6, 3, 17] }, { pos: [18.2, 2.6, 27.8], look: [17.6, 3.0, 15], roll: 3 }, ramp(f, T.look - 6, 12)); return at(c, { pos: [17.6, 2.7, 33], look: [17.6, 2.5, 15], roll: 0, fov: 40 }, ramp(f, T.jump - 6, 16) + 0.0 * u); },
  climb: (_f, _n, u) => at({ pos: [-5.5, 1.7, 41], look: [0.6, 3.4, 31], fov: 40, roll: -4 }, { pos: [-2.4, 4.0, 39.4], look: [0.6, 5.0, 31], roll: 2 }, ease(u)),
  crew: (_f, _n, u) => at({ pos: [16.8, D + 3.0, 34], look: [10.35, D + 2.2, 27], fov: 38, blur: 4, focus: [10.4, D + 2, 27] }, { pos: [16.0, D + 2.8, 33.2], fov: 35 }, ease(u)),
  bow: (_f, _n, u) => at({ pos: [35, 5.2, 37], look: [21.5, 5.4, 28], fov: 46 }, { pos: [33.5, 1.0, 37.5], look: [23, 0.9, 30], roll: 2 }, ease(u * 1.05)),
  deep: (_f, _n, u) => at({ pos: add(DP, -1.8, 9.4, 11.5), look: add(DP, -4.6, 9.8, 0), fov: 46, roll: 5 }, { pos: add(DP, 0.7, 2.7, 9.2), look: add(DP, -0.2, 2.5, 0), roll: 0 }, ease(u * 1.12)),
  plunger: (_f, _n, u) => at({ pos: [26.2, D + 5.0, 31.6], look: [18.9, D + 3.4, 27], fov: 32, blur: 6, focus: [19, D + 3, 27] }, { pos: [24.8, D + 4.6, 30.6], look: [18.9, D + 3.35, 27], roll: -3 }, ease(u)),
  boom: (_f, n, u) => at({ pos: [49, 5.5, 51], look: [18, 7.5, 28], fov: 44, roll: 3 }, { pos: [52 + 0 * n, 6.4, 54], look: [17, 8.6, 28], roll: -1 }, 1 - (1 - u) ** 2.5),
  town: (_f, _n, u) => at({ pos: [-8, 5.4, 17], look: [-23, 12.5, -20], fov: 48 }, { pos: [-15.4, 4.2, 6.6], look: [-18.6, 7.9, -20], roll: 1.5 }, ease(u * 0.92 + 0.04)),
  flak: (_f, _n, u) => at({ pos: add(GUN, -1.4, 2.4, 10), look: add(GUN, 0.3, 2.3, 0), fov: 46, roll: -4 }, { pos: add(GUN, -0.9, 2.2, 9), look: add(GUN, 0.4, 3.0, 0), roll: 3 }, ease(u)),
  bird: (_f, _n, u) => at({ pos: add(GUN, 0, 1.4, 16), look: add(GUN, 0, 24, -30), fov: 50 }, { pos: add(GUN, 0, 1.6, 15), look: add(GUN, 0, 30, -26), fov: 40 }, ease(u * 1.1)),
  slide: (f, _n, u) => { const c = at({ pos: [0.3, FL + 2.55, -12.6], look: [0, FL + 2.35, 0], fov: 44, blur: 4, focus: [0, FL + 1.7, -4.4] }, { pos: [0.1, FL + 2.75, -11.6] }, u); return at(c, { pos: [0, FL + 2.65, -9.3], look: [0, FL + 2.6, 0], focus: [0, 4, 9] }, ramp(f, T.right - 8, 30)); },
  leave: (_f, _n, u) => at({ pos: [14, 13, 116], look: [6.2, 9, 50], fov: 48 }, { pos: [14.5, 10, 111], look: [6, 9, 50], roll: -1.5 }, ease(u * 0.9 + 0.05)),
  cheer: (_f, n, u) => { const x = n * 0.055; return at({ pos: [x + 13, 3.6, 70], look: [x + 2.5, 3.9, 60], fov: 38, blur: 5, focus: [x + 3, 3, 60] }, { pos: [x + 11, 3.3, 68.4], look: [x + 3, 3.7, 60], roll: 2 }, ease(u)); },
  storm: (f, _n, u) => { const c = at({ pos: add(CON, 0.4, 2.0, 5.6), look: add(CON, -0.75, 1.95, -3), fov: 42, blur: 3, focus: add(CON, -1.2, 1.4, -2.6) }, { pos: add(CON, -0.1, 1.75, 3.4), look: add(CON, -0.85, 1.6, -3), roll: -2.5 }, ramp(f, T.storm + 4, 30)); return at(c, { pos: add(CON, -0.3, 1.7, 2.6), look: add(CON, -0.75, 1.5, -3), roll: 3 }, ramp(f, T.demand - 12, 24) * 0.85 + 0.15 * u); },
  revolver: (_f, _n, u) => at({ pos: add(CON, 0.6, 1.75, 1.9), look: add(CON, 0.85, 1.72, -3), fov: 34, blur: 9, focus: add(CON, 0.9, 1.6, -2.9) }, { pos: add(CON, 0.7, 1.72, 1.1), look: add(CON, 0.85, 1.7, -3), roll: -2 }, ease(u)),
  heap: (f, _n, u) => { const c = at({ pos: add(CON, -0.5, 1.7, 2.5), look: add(CON, -0.75, 1.5, -2), fov: 38, blur: 5, focus: add(CON, -0.75, 1.3, -1) }, { pos: add(CON, -0.2, 2.2, 4.0), look: add(CON, -0.45, 1.0, -1.4), fov: 43 }, ramp(f, T.fall, 14)); return at(c, { fov: c.fov * 0.94 }, u); },
  london: (f, _n, u) => { const c = at({ pos: add(LON, -1.1, 2.0, 6.2), look: add(LON, 0.25, 2.35, -2), fov: 42, blur: 5, focus: add(LON, 0, 1.9, -1.7) }, { pos: add(LON, 0.1, 1.85, 4.0), look: add(LON, 0.12, 1.95, -2), roll: 1 }, ramp(f, T.no - 10, 30)); return at(c, { fov: c.fov * 0.92 }, u); },
  navy: (_f, n, u) => at({ pos: [24, 1.9, 17], look: [3 + n * 0.1, 4.4, 0], fov: 46, roll: -3 }, { pos: [21, 2.6, 13], look: [7.6 + n * 0.1, 5.0, 0], roll: 1 }, ease(u)),
  lookout: (_f, _n, u) => at({ pos: [10.6, 9.0, 4.4], look: [4, 8.75, 0.4], fov: 36, blur: 6, focus: [4, 8.6, 0.6] }, { pos: [9.3, 8.8, 3.6], look: [4, 8.7, 0.4], roll: 2 }, ease(u)),
  found: (_f, n, u) => { const c = at({ pos: [5, 3.6, 17], look: [3, 4.2, -6], fov: 44 }, { pos: [1.5, 6.6, 29], look: [0.5, 6.6, -10], roll: 1.2 }, ease(n / 40)); return at(c, { pos: [0.4, 4.2, 20], look: [0.1, 4.4, -8], roll: 0 }, ease((n - 38) / 40)); },
};
/** impact shakes: [frame, strength]; the offset flips every frame and is gone after 9 */
export const KICKS: [number, number][] = [[T.boom, 3.4], [T.jump + 15, 0.8], [T.storm, 1.6], [T.fall + 9, 1.3], [T.demand, 0.6], ...[0, 6, 12, 18, 24, 30, 36].map((k) => [T.guns + k, 0.7] as [number, number])];
export const kickAt = (f: number) => KICKS.reduce((s, [a, g]) => { const n = f - a; return n >= 0 && n < 9 ? s + g * (n % 2 ? -1 : 1) * (1 - n / 9) ** 1.5 : s; }, 0);
export const camAt = (s: Shot, f: number): Cam => { const u = (f - s.a) / (s.b - s.a), c = cams[s.id](f, f - s.a, u), k = kickAt(f); return { ...c, look: [c.look[0], c.look[1] + k * 0.05, c.look[2]], roll: c.roll + k * 0.35 }; };
/** white flash over the picture */
export const flashAt = (f: number) => { const n = f - T.boom, h = f - shot("island").a; return n >= 0 && n < 7 ? [1, 0.9, 0.55, 0.35, 0.2, 0.1, 0.05][n] : h >= 0 && h < 4 ? [0.85, 0.5, 0.25, 0.1][h] : 0; };
