// Materials for the Postmaster world. One toon shader lights everything: a key light (moon or sun) with a soft step, a
// sky/ground ambient, up to eight warm point lights, a brushed colour wobble, and fog. LOOKS holds one light set per mood.
import * as THREE from "three";

export type Mood = "night" | "day" | "room" | "office" | "press" | "deep";
type C3 = [number, number, number];
type Look = {
  key: C3; keyDir: C3; sky: C3; gnd: C3; fog: string; fogR: [number, number];
  top: string; mid: string; hor: string; stars: number; card: string; // sky stops and the tint of the flat characters
  water: [string, string, string]; mirror: number; // near, far, crest; reflection strength
};
export const LOOKS: Record<Mood, Look> = {
  night: { key: [0.62, 0.86, 1.5], keyDir: [-0.45, 0.62, 0.55], sky: [0.27, 0.37, 0.82], gnd: [0.12, 0.16, 0.4], fog: "#33509e", fogR: [45, 330],
    top: "#0d1a52", mid: "#24418f", hor: "#5a7cc4", stars: 1, card: "#c3cdf6", water: ["#0f3a70", "#234f96", "#9cc4f4"], mirror: 0.55 },
  day: { key: [1.5, 1.4, 1.16], keyDir: [0.5, 0.75, 0.42], sky: [0.42, 0.46, 0.58], gnd: [0.27, 0.27, 0.3], fog: "#b9d5ef", fogR: [60, 520],
    top: "#2f78d0", mid: "#62a5e6", hor: "#c4def2", stars: 0, card: "#fffaf2", water: ["#12a5b0", "#1a6fb0", "#e2fbff"], mirror: 0.3 },
  room: { key: [0, 0, 0], keyDir: [0, 1, 0], sky: [0.5, 0.36, 0.27], gnd: [0.32, 0.2, 0.19], fog: "#33509e", fogR: [45, 330],
    top: "#0d1a52", mid: "#24418f", hor: "#5a7cc4", stars: 1, card: "#fff0dc", water: ["#0f3a70", "#234f96", "#9cc4f4"], mirror: 0.55 },
  office: { key: [0.75, 0.62, 0.44], keyDir: [0.5, 0.7, -0.6], sky: [0.48, 0.42, 0.4], gnd: [0.3, 0.24, 0.27], fog: "#40306a", fogR: [90, 400],
    top: "#0d1a52", mid: "#24418f", hor: "#5a7cc4", stars: 0, card: "#fff3e2", water: ["#0f3a70", "#234f96", "#9cc4f4"], mirror: 0 },
  press: { key: [1.0, 0.98, 0.95], keyDir: [-0.55, 0.7, -0.6], sky: [0.5, 0.5, 0.56], gnd: [0.3, 0.28, 0.32], fog: "#c8d0da", fogR: [90, 400],
    top: "#8fa3b8", mid: "#b2c0cd", hor: "#d6dde2", stars: 0, card: "#fff9f2", water: ["#12a5b0", "#1a6fb0", "#e2fbff"], mirror: 0 },
  deep: { key: [0.5, 1.1, 1.15], keyDir: [0.1, 1, -0.35], sky: [0.15, 0.5, 0.62], gnd: [0.05, 0.22, 0.36], fog: "#1c86a8", fogR: [5, 42],
    top: "#5cd0dc", mid: "#1f8fb0", hor: "#1c86a8", stars: 0, card: "#cdf3f6", water: ["#0f3a70", "#234f96", "#9cc4f4"], mirror: 0 },
};

export const NPL = 8;
const v3 = () => new THREE.Vector3();
export const U = {
  uKey: { value: v3() }, uKeyDir: { value: v3() }, uSky: { value: v3() }, uGnd: { value: v3() },
  uFog: { value: new THREE.Color() }, uFogR: { value: new THREE.Vector2(40, 300) }, uTime: { value: 0 }, uFlash: { value: v3() },
  uPL: { value: Array.from({ length: NPL }, () => new THREE.Vector4(0, -999, 0, 1)) }, // xyz + reach in metres
  uPC: { value: Array.from({ length: NPL }, v3) },
  uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uStars: { value: 0 },
  uW0: { value: new THREE.Color() }, uW1: { value: new THREE.Color() }, uW2: { value: new THREE.Color() }, uMirror: { value: 0.5 },
  uRefl: { value: null as THREE.Texture | null }, uReflM: { value: new THREE.Matrix4() },
};
export const setLook = (m: Mood) => {
  const L = LOOKS[m];
  U.uKey.value.set(...L.key); U.uKeyDir.value.set(...L.keyDir).normalize(); U.uSky.value.set(...L.sky); U.uGnd.value.set(...L.gnd);
  U.uFog.value.set(L.fog); U.uFogR.value.set(...L.fogR); U.uTop.value.set(L.top); U.uMid.value.set(L.mid); U.uHor.value.set(L.hor); U.uStars.value = L.stars;
  U.uW0.value.set(L.water[0]); U.uW1.value.set(L.water[1]); U.uW2.value.set(L.water[2]); U.uMirror.value = L.mirror;
};
export const setLights = (l: { at: C3; col: string; reach: number; k?: number }[]) => {
  for (let i = 0; i < NPL; i++) {
    const p = l[i];
    if (p) { const c = new THREE.Color(p.col), k = p.k ?? 1; U.uPL.value[i].set(...p.at, p.reach); U.uPC.value[i].set(c.r * k, c.g * k, c.b * k); }
    else { U.uPL.value[i].set(0, -999, 0, 1); U.uPC.value[i].set(0, 0, 0); }
  }
};

const NOISE = /* glsl */ `
float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`;
const COMMON = /* glsl */ `
uniform vec3 uKey; uniform vec3 uKeyDir; uniform vec3 uSky; uniform vec3 uGnd; uniform vec3 uFog; uniform vec2 uFogR; uniform float uTime; uniform vec3 uFlash;
uniform vec4 uPL[${NPL}]; uniform vec3 uPC[${NPL}];
${NOISE}
vec3 points(vec3 P, vec3 N) {
  vec3 s = vec3(0.0);
  for (int i = 0; i < ${NPL}; i++) { vec3 d = uPL[i].xyz - P; float r = length(d) / uPL[i].w; if (r < 1.0) { float a = 1.0 - r * r; s += uPC[i] * a * a * (0.3 + 0.7 * smoothstep(-0.1, 0.45, dot(N, d) / (r * uPL[i].w))); } }
  return s;
}
vec3 fogged(vec3 c, float d) { return mix(c, uFog, 0.92 * smoothstep(uFogR.x, uFogR.y, d)); }`;
const VERT = /* glsl */ `
varying vec3 vP; varying vec3 vL; varying vec3 vN; varying vec2 vT; varying vec3 vC; varying float vD;
void main() {
  vT = uv; vL = position;
  #ifdef USE_COLOR
  vC = color;
  #else
  vC = vec3(1.0);
  #endif
  vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv;
}`;

/** painted, lit surface. inside = a room: no key light, its own warm ambient whatever the mood outside is */
export const lit = (o: { map?: THREE.Texture; emap?: THREE.Texture; inside?: boolean; colors?: boolean; color?: string } = {}) => new THREE.ShaderMaterial({
  vertexColors: o.colors ?? !o.map, side: THREE.DoubleSide,
  uniforms: { ...U, map: { value: o.map ?? null }, emap: { value: o.emap ?? null }, uE: { value: 1 }, uTint: { value: new THREE.Color(o.color ?? "#ffffff") } },
  defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.emap ? { EMAP: 1 } : {}), ...(o.inside ? { INSIDE: 1 } : {}) },
  vertexShader: VERT,
  fragmentShader: COMMON + /* glsl */ `
uniform sampler2D map; uniform sampler2D emap; uniform float uE; uniform vec3 uTint;
varying vec3 vP; varying vec3 vL; varying vec3 vN; varying vec2 vT; varying vec3 vC; varying float vD;
void main() {
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), a = vC * uTint;
  #ifdef MAP
  a *= texture2D(map, vT).rgb;
  #endif
  // brushed variation, fixed to the object
  a *= 0.9 + 0.2 * vn(vec2(vL.x + vL.z * 0.7, vL.y * 1.7 + vL.z * 0.4) * vec2(1.1, 0.8)) * (0.7 + 0.6 * vn(vL.xy * 5.0 + vL.z));
  #ifdef INSIDE
  vec3 l = mix(vec3(0.2, 0.13, 0.17), vec3(0.34, 0.24, 0.22), 0.5 + 0.5 * N.y);
  #else
  vec3 l = mix(uGnd, uSky, 0.5 + 0.5 * N.y) + uKey * smoothstep(0.02, 0.24, dot(N, uKeyDir)) * (0.65 + 0.35 * max(dot(N, uKeyDir), 0.0));
  #endif
  l += points(vP, N) + uFlash * (0.4 + 0.6 * max(N.y, 0.0));
  vec3 c = a * l;
  #ifdef EMAP
  c += texture2D(emap, vT).rgb * uE;
  #endif
  gl_FragColor = vec4(fogged(c, vD), 1.0);
}`,
});

/** self-lit parts (lamps, lit windows, fire) */
export const glow = (k = 1.7) => new THREE.ShaderMaterial({
  vertexColors: true, side: THREE.DoubleSide, uniforms: { ...U, uK: { value: k } }, vertexShader: VERT,
  fragmentShader: COMMON + `uniform float uK; varying vec3 vP; varying vec3 vL; varying vec3 vN; varying vec2 vT; varying vec3 vC; varying float vD;
void main() { gl_FragColor = vec4(fogged(vC * uK, vD * 0.5), 1.0); }`,
});

/** the sea: colour by viewing angle, a wobbled mirror image, drawn wave marks, moon or sun sparkle */
export const waterMat = () => new THREE.ShaderMaterial({
  uniforms: { ...U },
  vertexShader: `uniform mat4 uReflM; varying vec4 vR; varying vec3 vP; varying float vD;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vR = uReflM * vec4(w.x, 0.0, w.z, 1.0); vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: COMMON + /* glsl */ `
uniform sampler2D uRefl; uniform vec3 uW0; uniform vec3 uW1; uniform vec3 uW2; uniform float uMirror;
varying vec4 vR; varying vec3 vP; varying float vD;
// short drawn strokes: one per cell, gently bobbing, thinning out with distance
float marks(vec2 p, float cell, float seed) {
  vec2 q = p / vec2(cell, cell * 0.45); vec2 i = floor(q), f = fract(q) - 0.5;
  float r = h1(i + seed), s = h1(i + seed + 7.7), life = 0.5 + 0.5 * sin(uTime * (0.7 + s) + r * 40.0);
  f -= vec2(r - 0.5, s - 0.5) * 0.4;
  float arc = f.y - 0.22 * cos(f.x * 5.0) * (0.6 + 0.4 * life) + 0.1, w = 0.045, aa = fwidth(q.y) * 0.9;
  return smoothstep(w + aa, w * 0.3, abs(arc)) * smoothstep(0.36 * life + 0.02, 0.2 * life, abs(f.x)) * step(0.45, r) * smoothstep(0.9, 0.25, aa / 0.3);
}
void main() {
  vec3 V = normalize(cameraPosition - vP); vec2 p = vP.xz; float g = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
  vec2 w = vec2(vn(p * 0.55 + vec2(uTime * 0.35, 0.0)) + 0.5 * vn(p * 1.7 - uTime * 0.5), vn(p * 0.55 + 31.0 - vec2(0.0, uTime * 0.3)) + 0.5 * vn(p * 1.7 + 9.0 + uTime * 0.45)) - 0.75;
  vec3 c = mix(uW0, uW1, smoothstep(0.05, 0.85, g));
  c *= 0.9 + 0.22 * smoothstep(0.45, 0.6, vn(p * vec2(0.12, 0.3) + uTime * 0.05));
  vec2 uv = vR.xy / vR.w + w * vec2(0.012, 0.05) * (0.3 + 0.7 * exp(-vD * 0.02));
  vec3 R = 0.5 * texture2D(uRefl, uv).rgb + 0.25 * texture2D(uRefl, uv + vec2(0.0, 0.012)).rgb + 0.25 * texture2D(uRefl, uv - vec2(0.0, 0.012)).rgb;
  c = mix(c, min(R, 3.0), uMirror * (0.35 + 0.65 * g));
  c += points(vP, vec3(0.0, 1.0, 0.0)) * vec3(0.10, 0.14, 0.2) + uFlash * 0.35;
  float m = max(marks(p, 1.7, 1.0), marks(p + 3.3, 5.5, 5.0) * smoothstep(8.0, 25.0, vD));
  c = mix(c, uW2, m * 0.62 * (1.0 - smoothstep(60.0, 220.0, vD)));
  // sparkle under the key light
  vec3 H = reflect(-V, normalize(vec3(w.x * 0.5, 1.0, w.y * 0.5)));
  c += uKey * smoothstep(0.955, 0.985, dot(H, uKeyDir)) * 0.9;
  gl_FragColor = vec4(fogged(c, vD), 1.0);
}`,
});

export const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { ...U },
  vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec3 vP; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform float uStars; uniform float uTime; uniform vec3 uFlash; ${NOISE}
void main() {
  vec3 d = normalize(vP); float e = d.y;
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.2, e)); c = mix(c, uTop, smoothstep(0.16, 0.7, e));
  if (uStars > 0.5 && e > 0.03) {
    vec2 q = vec2(atan(d.z, d.x) * 16.0, e * 20.0), i = floor(q), f = fract(q) - 0.5; float r = h1(i + 3.0);
    f -= (vec2(h1(i + 11.0), h1(i + 23.0)) - 0.5) * 0.7; f.x *= sqrt(max(1.0 - e * e, 0.05));
    c += vec3(0.85, 0.9, 1.0) * step(0.62, r) * smoothstep(0.05 + 0.05 * r, 0.02, length(f)) * smoothstep(0.03, 0.2, e) * (0.75 + 0.25 * sin(uTime * 3.0 + r * 90.0));
  }
  gl_FragColor = vec4(c + uFlash * 0.12, 1.0);
}`,
});
