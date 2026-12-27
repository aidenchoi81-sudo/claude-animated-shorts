// Stage pictures shared by the Short and the long-form: where things stand, who is on deck, how the camera glides.
import type { V3 } from "../postmaster/kit";
import type { C } from "./film";
import type { BoatName, World } from "./world";
import { type Who, type Extra, type Expr, blob, front, monkey, plume, splash, wob } from "./cast";
import { mixHex } from "./mats";
import { type Chart, swDeck } from "./models";

export const L = (a: number, b: number, t: number) => a + (b - a) * t;
export type View = [pos: V3, look: V3, fov?: number];
/** steady camera move from one view to another over the shot, with a soft start and stop */
export const glide = (c: C, a: View, b: View, o: { blur?: number; focus?: V3; roll?: number; k?: number } = {}) => { const u = o.k ?? Math.min(1.15, c.t / c.d), v = u < 0 ? 0 : u, m = (p: V3, q: V3): V3 => [L(p[0], q[0], v), L(p[1], q[1], v), L(p[2], q[2], v)]; c.w.cam(m(a[0], b[0]), m(a[1], b[1]), L(a[2] ?? 36, b[2] ?? a[2] ?? 36, v), o); };

/** bright strait full of small islands */
export const archipelago = (w: World, far = true) => { w.sea(); w.put("isletA", [-34, 0, -16], 0.4); w.put("isletB", [33, 0, -34], 1.2); w.put("isletC", [47, 0, 4], 0); w.put("isletD", [-74, 0, -58], 2); w.put("isletE", [4, 0, -66], 0.8); if (far) { w.put("coast", [0, 0, -170]); w.put("volcano", [60, -2, -330]); } };
/** at anchor close to a jungle shore: beach at z = 0, ship at z = 13 */
export const bay = (w: World, b: "coast" | "coastB" = "coast") => { w.sea(); w.put(b, [0, 0, 0]); w.put("volcano", [-90, -2, -260]); };
export const openSea = (w: World) => w.sea();

type P = [who: Who, seed: number, x: number, z: number, o?: Parameters<typeof front>[3], e?: Extra];
/** people on the minesweeper's deck, ship coordinates (z > 0 is the side facing the camera) */
export const deckCrew = (w: World, boat: BoatName, list: P[]) => { for (const [who, seed, x, z, o, e] of list) { const y = swDeck(x); w.card(front(who, seed, w.at(boat, x, y, z), o, e), blob(w.at(boat, x, y, z), 1)); } };
export const onBridge = (w: World, boat: BoatName, who: Who, seed: number, o: Parameters<typeof front>[3], e: Extra = {}, x = 3.7, z = 1.7) => w.card(front(who, seed, w.at(boat, x, 6.66, z), o, e));
/** people on flat ground at height y */
export const crowd = (w: World, y: number, list: P[]) => { for (const [who, seed, x, z, o, e] of list) w.card(front(who, seed, [x, y, z], o, e), blob([x, y, z], 1)); };
export const talk = (t: number, seed = 0): Parameters<typeof front>[3] => ({ hands: [[-46 - 8 * wob(t, 3.1, seed), 0.45 - 0.16 * wob(t, 2.3, seed)], [48 + 8 * wob(t, 2.7, seed + 1), 0.38 - 0.18 * wob(t, 3.3, seed + 2)]], tilt: 1.6 * wob(t, 2.1, seed), headTilt: 2 * wob(t, 1.7, seed) });
export const point = (dir: 1 | -1, up = -0.1): Parameters<typeof front>[3] => ({ hands: dir > 0 ? [[-30, 0.9], [84, up]] : [[-84, up], [30, 0.9]], facing: dir, look: dir });
export const binos: Parameters<typeof front>[3] = { hands: [[-14, -0.52], [14, -0.52]] };
export const stiff: Parameters<typeof front>[3] = { hands: [[-26, 0.95], [26, 0.95]] };
export const smokeStack = (w: World, boat: BoatName, k = 1, tint?: string) => { const p = w.at(boat, -3.4, 8.4, 0); w.card(plume(p, w.t, 1.6 * k, 6 * k, ["#6f6a7a", "#8a8594"], tint)); };
/** the four minesweepers along the quay */
export const FOUR: [BoatName, number][] = [["pb", -54], ["cr", -18], ["ja", 18], ["ed", 54]];
/** Surabaya: quay edge at z = 0, its top at y = 2 */
export const dock = (w: World) => { w.sea(); w.put("dockyard"); w.put("volcano", [70, -2, -280]); };
/** shells falling: [x, z, seconds into the shot] */
export const salvo = (c: C, list: [number, number, number][], w = 9) => c.w.card(list.flatMap(([x, z, t]) => splash([x, 0, z], (c.t - t) / 1.5, w)));

// ---------------- the map ----------------
type Tone = string | [from: string, to: string, t: number];
/** colours of the land; everything not named is quiet green, Australia sand */
export const tones = (m: Chart, o: Record<string, Tone>) => { for (const [n, mat] of Object.entries(m.land)) { const v = o[n] ?? (n === "australia" ? "#e0ac68" : "#9cbf74"), c = mat.uniforms.uTint.value as { set: (x: string) => void }; c.set(typeof v === "string" ? v : mixHex(v[0], v[1], v[2])); } };
export const chartView = (c: C, red: string[], k: number) => { const m = c.w.chart(); c.w.mood("map"); c.w.onlySky(); tones(m, { ...(red.includes("java") ? { bali: "#d4553f", madura: "#d4553f" } : { java: "#f2c14a", madura: "#f2c14a" }), ...Object.fromEntries(red.map((n) => [n, ["#9cbf74", "#d4553f", k] as Tone])) }); m.route.geometry.setDrawRange(0, 0); return m; };
/** a ship as a counter on the map */
export const toy = (w: World, n: BoatName, x: number, z: number, yaw: number, s: number, wake = 0, y = 0, roll = 0, cover = 0) => w.boat(n, x, z, yaw, { s, wake, y: 0.12 + y, roll, calm: true, cover });
export { monkey, wob };
export type { Expr };
