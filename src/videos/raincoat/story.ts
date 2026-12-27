// Timing, walk maths and cameras for the raincoat scene. World axes: +x = walking direction, -z = shop side,
// +z = road, y = 0 is the sidewalk. One unit is a metre.
import * as THREE from "three";

export const FPS = 30;
export const TOTAL = 255; // 8.5 s

// ---- walk: the drawn stride and the ground speed come from the same numbers, so the boots never skate ----
export const CARD_H = 2.25; // height in metres of the 1000-unit character canvas
export const CYCLE = 26; // frames per two steps
export const STRIDE = 314; // canvas units covered by one planted foot
const SPEED = (2 * STRIDE * CARD_H) / 1000 / CYCLE; // m per frame
export const SPLASH_AT = 178; // the near boot lands in the puddle on this frame
export const manX = (f: number) => SPEED * f;
export const MAN_Z = -0.4;
export const phaseAt = (f: number) => (f - SPLASH_AT) / CYCLE + 20;
export const PUDDLE_X = manX(SPLASH_AT) + (STRIDE / 2 / 1000) * CARD_H + 0.03;

// ---- shots ----
export type View = "front" | "side";
export const SHOTS: { a: number; b: number; view: View }[] = [
  { a: 0, b: 84, view: "front" }, // the street, he walks towards us
  { a: 84, b: 168, view: "side" }, // tracking alongside the shop windows
  { a: 168, b: 195, view: "side" }, // boots and the puddle
  { a: 195, b: TOTAL, view: "front" }, // he enjoyed that
];
export const shotAt = (f: number) => Math.max(0, SHOTS.findIndex((s) => f >= s.a && f < s.b));

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smoother = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const L = (a: number, b: number, t: number) => a + (b - a) * t;

export type Cam = { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number; blur: number };
export const camAt = (f: number): Cam => {
  const i = shotAt(f), s = SHOTS[i], t = (f - s.a) / (s.b - s.a), x = manX(f);
  if (i === 0) {
    const e = smoother(t * 0.92 + 0.04);
    return { pos: [L(9.4, 8.7, t), L(2.7, 1.25, e), L(1.0, 0.55, e)], look: [L(1.5, x, 0.55), L(1.75, 1.35, e), L(0.35, -0.1, e)], fov: 42, roll: L(-2.5, 0, e), blur: 7 };
  }
  if (i === 1) {
    const e = smoother(t);
    return { pos: [x + L(1.1, 0.35, e), L(0.95, 1.2, e), L(4.5, 3.5, e)], look: [x + L(0.25, 0.12, e), L(1.12, 1.18, e), -0.6], fov: 42, roll: L(1.5, 0, e), blur: 17 };
  }
  if (i === 2) {
    return { pos: [PUDDLE_X + L(0.5, 0.3, t), 0.42, L(2.5, 2.3, t)], look: [PUDDLE_X - 0.04, L(0.33, 0.3, t), MAN_Z], fov: 27, roll: 2, blur: 13 };
  }
  const e = smoother(t * 0.9 + 0.02);
  return { pos: [x + L(2.35, 5.4, e), L(1.5, 1.75, e), L(0.05, 0.75, e)], look: [x, L(1.42, 1.3, e), L(-0.42, -0.2, e)], fov: 40, roll: L(-2, 0, e), blur: L(12, 7, e) };
};

/** impact kick when the boot lands: flips sign every frame, gone in 7 frames */
export const kickAt = (f: number) => {
  const d = f - SPLASH_AT;
  return d >= 0 && d < 7 && shotAt(f) === 2 ? (d % 2 ? -1 : 1) * 0.011 * (1 - d / 7) : 0;
};

// ---- acting ----
const BLINKS = [18, 63, 112, 146, 214, 243];
export const blinkAt = (f: number) => { for (const b of BLINKS) { const d = f - b; if (d >= 0 && d < 4) return d === 0 || d === 3 ? 0.5 : 1; } return 0; };

export const applyCam = (cam: THREE.PerspectiveCamera, f: number) => {
  const c = camAt(f), k = kickAt(f);
  cam.position.set(c.pos[0], c.pos[1] + k, c.pos[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(c.look[0], c.look[1] + k, c.look[2]);
  cam.rotateZ((c.roll * Math.PI) / 180);
  cam.fov = c.fov; cam.near = 0.15; cam.far = 400;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  return c;
};
