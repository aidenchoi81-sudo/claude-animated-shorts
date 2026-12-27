// Moods and extra materials for the island ship. The toon shader, sea and sky come from the Postmaster short;
// here every light set can be blended into the next one (day into night), and the ship has blotchy camouflage paint.
import * as THREE from "three";
import { U, lit } from "../postmaster/mats";

type C3 = [number, number, number];
export type Look = { key: C3; dir: C3; sky: C3; gnd: C3; fog: string; fogR: [number, number]; top: string; mid: string; hor: string; stars: number; card: string; water: [string, string, string]; mirror: number; cloud: string; cloudA: number };
export const LOOKS = {
  day: { key: [1.5, 1.4, 1.16], dir: [0.45, 0.8, 0.5], sky: [0.44, 0.5, 0.58], gnd: [0.27, 0.29, 0.28], fog: "#b4dcef", fogR: [70, 560], top: "#1f74d2", mid: "#58a8ec", hor: "#c4e8f4", stars: 0, card: "#fffaf2", water: ["#10b3b4", "#1779b8", "#e2fbff"], mirror: 0.3, cloud: "#ffffff", cloudA: 0.95 },
  dawn: { key: [1.45, 0.95, 0.66], dir: [0.75, 0.36, 0.5], sky: [0.5, 0.44, 0.62], gnd: [0.27, 0.22, 0.32], fog: "#f2b99c", fogR: [60, 480], top: "#4a63b8", mid: "#d98fa6", hor: "#ffd59a", stars: 0, card: "#ffeadb", water: ["#2c7f9a", "#7a7fb4", "#ffe6c4"], mirror: 0.5, cloud: "#ffc9ae", cloudA: 0.9 },
  dusk: { key: [1.3, 0.62, 0.42], dir: [-0.75, 0.3, 0.45], sky: [0.42, 0.34, 0.62], gnd: [0.22, 0.16, 0.32], fog: "#b8668c", fogR: [55, 430], top: "#2a2f7c", mid: "#9a4f94", hor: "#ff9d5c", stars: 0.2, card: "#ffd9c8", water: ["#23557f", "#7d4d8c", "#ffcf9e"], mirror: 0.55, cloud: "#e0708c", cloudA: 0.85 },
  night: { key: [0.62, 0.86, 1.5], dir: [-0.45, 0.62, 0.55], sky: [0.27, 0.37, 0.82], gnd: [0.12, 0.16, 0.4], fog: "#33509e", fogR: [45, 330], top: "#0d1a52", mid: "#24418f", hor: "#5a7cc4", stars: 1, card: "#c3cdf6", water: ["#0f3a70", "#234f96", "#9cc4f4"], mirror: 0.55, cloud: "#3d5aa6", cloudA: 0.55 },
  storm: { key: [0.95, 0.9, 0.88], dir: [-0.5, 0.75, 0.4], sky: [0.42, 0.45, 0.56], gnd: [0.24, 0.24, 0.32], fog: "#8f9db4", fogR: [45, 330], top: "#4f6186", mid: "#7f8fac", hor: "#d3c3b4", stars: 0, card: "#f4efec", water: ["#2b6a84", "#46688f", "#dcebf2"], mirror: 0.35, cloud: "#8b97b0", cloudA: 0.95 },
  map: { key: [0.95, 0.9, 0.8], dir: [-0.4, 0.8, 0.35], sky: [0.52, 0.52, 0.56], gnd: [0.32, 0.32, 0.36], fog: "#2f7fb0", fogR: [400, 900], top: "#2f7fb0", mid: "#2f7fb0", hor: "#2f7fb0", stars: 0, card: "#fffaf2", water: ["#2fa3c0", "#2f86b8", "#d8f4ff"], mirror: 0, cloud: "#ffffff", cloudA: 0 },
  room: { key: [0.62, 0.52, 0.4], dir: [0.5, 0.7, 0.6], sky: [0.5, 0.45, 0.42], gnd: [0.32, 0.26, 0.28], fog: "#40306a", fogR: [90, 400], top: "#58a8ec", mid: "#8fcaf0", hor: "#c4e8f4", stars: 0, card: "#fff3e2", water: ["#10b3b4", "#1779b8", "#e2fbff"], mirror: 0, cloud: "#ffffff", cloudA: 0 },
  engine: { key: [0.18, 0.12, 0.1], dir: [0.2, 1, 0.5], sky: [0.42, 0.29, 0.27], gnd: [0.34, 0.17, 0.14], fog: "#2a1626", fogR: [30, 200], top: "#1b1024", mid: "#1b1024", hor: "#1b1024", stars: 0, card: "#ffdcc0", water: ["#0f3a70", "#234f96", "#9cc4f4"], mirror: 0, cloud: "#ffffff", cloudA: 0 },
} satisfies Record<string, Look>;
export type Mood = keyof typeof LOOKS;

const A = new THREE.Color(), B = new THREE.Color();
export const mixHex = (a: string, b: string, t: number) => "#" + A.set(a).lerp(B.set(b), t).getHexString();
export const blend = (a: Mood, b: Mood, t: number): Look => {
  const p: Look = LOOKS[a], q: Look = LOOKS[b]; if (t <= 0) return p; if (t >= 1) return q;
  const n = (x: number, y: number) => x + (y - x) * t, v = (x: C3, y: C3): C3 => [n(x[0], y[0]), n(x[1], y[1]), n(x[2], y[2])], h = (x: string, y: string) => mixHex(x, y, t);
  return { key: v(p.key, q.key), dir: v(p.dir, q.dir), sky: v(p.sky, q.sky), gnd: v(p.gnd, q.gnd), fog: h(p.fog, q.fog), fogR: [n(p.fogR[0], q.fogR[0]), n(p.fogR[1], q.fogR[1])], top: h(p.top, q.top), mid: h(p.mid, q.mid), hor: h(p.hor, q.hor),
    stars: n(p.stars, q.stars), card: h(p.card, q.card), water: [h(p.water[0], q.water[0]), h(p.water[1], q.water[1]), h(p.water[2], q.water[2])], mirror: n(p.mirror, q.mirror), cloud: h(p.cloud, q.cloud), cloudA: n(p.cloudA, q.cloudA) };
};
export const applyLook = (L: Look) => {
  U.uKey.value.set(...L.key); U.uKeyDir.value.set(...L.dir).normalize(); U.uSky.value.set(...L.sky); U.uGnd.value.set(...L.gnd); U.uFog.value.set(L.fog); U.uFogR.value.set(...L.fogR);
  U.uTop.value.set(L.top); U.uMid.value.set(L.mid); U.uHor.value.set(L.hor); U.uStars.value = L.stars; U.uW0.value.set(L.water[0]); U.uW1.value.set(L.water[1]); U.uW2.value.set(L.water[2]); U.uMirror.value = L.mirror;
};

/** ship paint: grey plating that turns into green, brown and tan blotches behind x = uPaint (bow to stern) */
export const paintMat = () => {
  const m = lit({ colors: true }); m.uniforms.uPaint = { value: 99 };
  m.fragmentShader = m.fragmentShader.replace("uniform float uE;", "uniform float uE; uniform float uPaint;").replace("// brushed variation", /* glsl */ `{
    float n = vn(vL.xy * vec2(0.42, 0.7) + vL.z * 0.35 + 3.0) * 0.65 + vn(vL.xy * vec2(0.9, 1.3) + vL.z * 0.6 + 40.0) * 0.35, edge = uPaint + 0.5 * vn(vL.yz * 2.0);
    vec3 cam = n < 0.42 ? vec3(0.10, 0.22, 0.09) : n < 0.58 ? vec3(0.30, 0.34, 0.13) : vec3(0.33, 0.20, 0.09);
    float dark = step(0.02, dot(vC, vec3(0.333))); // the ink-dark parts keep their colour
    a = mix(a, cam * uTint, dark * step(edge, vL.x)); }
  // brushed variation`);
  return m;
};
/** foliage: small drawn leaves, lighter on the lit side */
export const leafMat = () => {
  const m = lit({ colors: true });
  m.fragmentShader = m.fragmentShader.replace("// brushed variation", /* glsl */ `{
    vec2 p = vec2(vP.x + vP.z * 0.8, vP.y + vP.z * 0.25) * (vD > 60.0 ? 0.9 : 2.1) - (vP - vL).xy * 0.0; float dk = 0.0, lt = 0.0;
    for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 1.0 : 1.45) + float(k) * 7.3, i = floor(q), f = fract(q) - 0.5; float r = h1(i + 5.0), an = r * 6.283, c = cos(an), s = sin(an); f -= (vec2(h1(i + 1.7), h1(i + 9.1)) - 0.5) * 0.3; vec2 g = vec2(c * f.x + s * f.y, -s * f.x + c * f.y);
      float e = abs(g.y) - 0.15 * (1.0 - 9.0 * g.x * g.x), aa = max(fwidth(g.y) * 1.2, 0.012), in1 = (1.0 - smoothstep(-aa, aa, e)) * step(abs(g.x), 0.33); if (r > 0.35) { if (k == 0) lt = max(lt, in1); else dk = max(dk, in1); } }
    float near = 1.0 - smoothstep(70.0, 170.0, vD); a *= mix(1.0, 1.32, lt * near); a *= mix(1.0, 0.66, dk * (1.0 - lt) * near); }
  // brushed variation`);
  return m;
};
/** flat cards and soft sprites */
export const soft = (map: THREE.Texture | null, o: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, ...o });
