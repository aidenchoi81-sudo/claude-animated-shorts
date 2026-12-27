// Blue-hour materials: every surface is albedo x (cool sky light + warm lamps + warm spill from the shop windows),
// plus painted light (`emap`). The ground adds wet reflections (a mirrored render), puddles and rain rings.
import * as THREE from "three";

export const LAMPS: [number, number, number][] = [-55.5, -42.5, -29.5, -16.5, -3.5, 9.5, 22.5].map((x) => [x, 4.05, 0.75]);
export const FOG = new THREE.Color("#32479a");

export const U = {
  uLamps: { value: LAMPS.map((l) => new THREE.Vector3(...l)) },
  uFog: { value: FOG }, uTime: { value: 0 },
  uGlow: { value: null as THREE.Texture | null }, // colour of the shop light along x (1-D strip)
  uRefl: { value: null as THREE.Texture | null }, uReflM: { value: new THREE.Matrix4() },
  uPuddle: { value: new THREE.Vector4(0, 0, 0.62, 0.3) }, // x, z, radii of the hero puddle
  uHit: { value: -1 }, // seconds since the boot hit it (< 0 = not yet)
  uCar: { value: new THREE.Vector3(-99, 0, 0) },
};
export const GLOW_X0 = -80, GLOW_X1 = 48;

const COMMON = /* glsl */ `
#define NL ${LAMPS.length}
uniform vec3 uLamps[NL]; uniform vec3 uFog; uniform float uTime; uniform sampler2D uGlow;
vec3 shopGlow(float x) { return texture2D(uGlow, vec2((x - (${GLOW_X0.toFixed(1)})) / ${(GLOW_X1 - GLOW_X0).toFixed(1)}, 0.5)).rgb; }
vec3 lampLight(vec3 P, vec3 N) {
  float s = 0.0;
  for (int i = 0; i < NL; i++) { vec3 d = uLamps[i] - P; float r2 = dot(d, d); s += (0.35 + 0.65 * max(dot(N, d) / sqrt(r2), 0.0)) / (1.0 + r2 * 0.16); }
  return vec3(1.0, 0.62, 0.3) * s * 1.5;
}
vec3 fogged(vec3 c, float d) { return mix(c, uFog, 0.88 * (1.0 - exp(-max(d - 9.0, 0.0) * 0.021))); }`;

const VERT = /* glsl */ `
varying vec3 vP; varying vec3 vN; varying vec2 vUv2; varying vec3 vC; varying float vD;
void main() {
  vUv2 = uv;
  #ifdef USE_COLOR
  vC = color;
  #else
  vC = vec3(1.0);
  #endif
  vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv;
}`;

/** lit surface; map = painted albedo, emap = painted light, or vertex colours */
export const lit = (o: { map?: THREE.Texture; emap?: THREE.Texture; vertexColors?: boolean; glow?: number }) => new THREE.ShaderMaterial({
  vertexColors: !!o.vertexColors,
  uniforms: { ...U, map: { value: o.map ?? null }, emap: { value: o.emap ?? null }, uE: { value: o.glow ?? 1.2 } },
  defines: { ...(o.map ? { MAP: 1 } : {}), ...(o.emap ? { EMAP: 1 } : {}) },
  vertexShader: VERT,
  fragmentShader: COMMON + /* glsl */ `
uniform sampler2D map; uniform sampler2D emap; uniform float uE;
varying vec3 vP; varying vec3 vN; varying vec2 vUv2; varying vec3 vC; varying float vD;
void main() {
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), a = vC;
  #ifdef MAP
  a *= texture2D(map, vUv2).rgb;
  #endif
  vec3 l = mix(vec3(0.13, 0.17, 0.42), vec3(0.34, 0.46, 0.95), 0.5 + 0.5 * N.y);
  l += vec3(0.26, 0.34, 0.66) * smoothstep(0.0, 0.2, dot(N, normalize(vec3(0.55, 0.5, 0.65))));
  l += lampLight(vP, N);
  float near = exp(-abs(vP.z + 3.0) * 0.45) * (1.0 - smoothstep(1.5, 5.5, vP.y));
  l += shopGlow(vP.x) * near * (0.3 + 0.9 * max(-N.z, 0.0) + 0.35 * max(-N.y, 0.0));
  vec3 c = a * l;
  #ifdef EMAP
  c += texture2D(emap, vUv2).rgb * uE;
  #endif
  gl_FragColor = vec4(fogged(c, vD), 1.0);
}`,
});

/** self-lit parts (lamp globes, car lights, signs) */
export const glowMat = () => new THREE.ShaderMaterial({
  vertexColors: true, uniforms: { ...U }, vertexShader: VERT,
  fragmentShader: COMMON + `varying vec3 vP; varying vec3 vN; varying vec2 vUv2; varying vec3 vC; varying float vD;
void main() { gl_FragColor = vec4(fogged(vC * 1.9, vD * 0.6), 1.0); }`,
});

/** wet sidewalk (road = 0) or asphalt (road = 1) */
export const groundMat = (road: number) => new THREE.ShaderMaterial({
  uniforms: { ...U, uRoad: { value: road } },
  vertexShader: `uniform mat4 uReflM; varying vec4 vR; varying vec3 vP; varying float vD;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vR = uReflM * vec4(w.x, 0.0, w.z, 1.0); vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: COMMON + /* glsl */ `
uniform float uRoad; uniform sampler2D uRefl; uniform vec4 uPuddle; uniform float uHit; uniform vec3 uCar;
varying vec4 vR; varying vec3 vP; varying float vD;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.3)); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
// expanding rain rings: one drop per cell and period; returns a signed slope along the ring normal
vec3 rings(vec2 p, float cell, float per, float seed) {
  vec2 i = floor(p / cell); vec3 o = vec3(0.0);
  float ph = h1(i + seed), T = uTime / per + ph, k = floor(T), t = fract(T);
  vec2 c = (i + 0.3 + 0.4 * h2(i + k * 3.7 + seed)) * cell, d = p - c; float r = length(d) + 1e-4;
  float R = t * cell * 0.3, w = cell * 0.035 + fwidth(r) * 0.8;
  float q = exp(-pow((r - R) / w, 2.0)) * (1.0 - t) * smoothstep(0.0, 0.08, t);
  o.xy = d / r * q; o.z = q; return o;
}
void main() {
  vec2 p = vP.xz; float fade = exp(-vD * 0.09);
  // ---- paint ----
  vec3 a;
  float ink = 0.0;
  if (uRoad < 0.5) {
    vec2 g = vec2(p.x / 1.5, (p.y + 3.0) / 1.4), id = floor(g), q = abs(fract(g) - 0.5);
    vec2 e = fwidth(g) * 0.9 + 0.006;
    float j = max(smoothstep(0.5 - e.x - 0.006, 0.5 - 0.002, q.x), smoothstep(0.5 - e.y - 0.006, 0.5 - 0.002, q.y));
    a = mix(vec3(0.30, 0.31, 0.38), vec3(0.42, 0.42, 0.47), h1(id)) * (0.88 + 0.2 * vn(p * 5.0));
    ink = j * mix(0.85, 0.35, 1.0 - fade);
  } else {
    a = vec3(0.17, 0.18, 0.25) * (0.85 + 0.3 * vn(p * 9.0));
    float dash = step(abs(p.y - 5.4), 0.08) * step(fract(p.x / 4.0), 0.5);
    a = mix(a, vec3(0.72, 0.68, 0.55), dash * 0.8);
  }
  // ---- puddles ----
  vec2 hp = (p - uPuddle.xy) / uPuddle.zw;
  float ang = atan(hp.y, hp.x), hero = uRoad < 0.5 ? 1.0 - length(hp) * (1.0 + 0.09 * sin(ang * 3.0 + 1.0) + 0.06 * sin(ang * 5.0)) : -1.0;
  float n = vn(p * vec2(0.55, 1.1) + 4.0) * 0.7 + vn(p * vec2(1.7, 2.9)) * 0.3;
  float pud = max(smoothstep(0.0, 0.05, hero), smoothstep(0.62, 0.65, n) * step(hero, -0.35));
  float rim = max(smoothstep(-0.07, -0.01, hero) - smoothstep(0.0, 0.05, hero), 0.0);
  // ---- light on the ground ----
  vec3 l = vec3(0.30, 0.40, 0.86) + lampLight(vP, vec3(0.0, 1.0, 0.0)) * 1.15;
  l += shopGlow(p.x) * exp(-max(p.y + 3.0, 0.0) * 0.55) * 1.7;
  vec2 cd = (p - uCar.xy - vec2(5.5, 0.0)) / vec2(5.0, 1.6); l += vec3(1.3, 1.15, 0.8) * exp(-dot(cd, cd)) * uCar.z;
  vec3 c = a * l * mix(1.0, 0.45, pud) * (1.0 - ink) ;
  // ---- reflection, broken up by the film of water and the rings ----
  vec3 rr = rings(p, 0.34, 0.62, 1.0) + rings(p + 0.17, 0.41, 0.74, 9.0) + rings(p * mat2(0.8, 0.6, -0.6, 0.8), 0.29, 0.55, 5.0);
  if (uHit >= 0.0) { vec2 d = (p - uPuddle.xy); float r = length(d) + 1e-4; for (int i = 0; i < 3; i++) { float R = uHit * 0.9 - float(i) * 0.13; if (R > 0.0) { float q = exp(-pow((r - R) / 0.02, 2.0)) * exp(-uHit * 1.6) * pud; rr += vec3(d / r * q, q) * 1.6; } } }
  vec2 wob = (vec2(vn(p * 7.0 + uTime * 0.7), vn(p * 7.0 + 31.0 - uTime * 0.6)) - 0.5);
  vec2 uv = vR.xy / vR.w + (wob * mix(0.035, 0.008, pud) + rr.xy * 0.02) * vec2(1.0, 1.6) * (0.35 + 0.65 * fade);
  float blur = mix(0.030, 0.005, pud); vec3 R = vec3(0.0); float ws = 0.0;
  for (int i = -3; i <= 3; i++) { float w = 1.0 - abs(float(i)) * 0.22; R += min(texture2D(uRefl, uv + vec2(0.0, float(i) * blur)).rgb, 2.5) * w; ws += w; }
  R /= ws;
  float graze = 1.0 - clamp(normalize(cameraPosition - vP).y, 0.0, 1.0), k = mix(0.26, 0.5, pow(graze, 2.0));
  k = mix(k, mix(0.6, 0.86, graze), pud) * (1.0 - 0.6 * ink);
  c = mix(c, R * mix(vec3(0.86, 0.9, 1.0), vec3(0.92, 0.95, 1.0), pud), k);
  c += vec3(0.55, 0.7, 1.0) * rr.z * mix(0.16, 0.42, pud) * (1.0 - smoothstep(3.0, 16.0, vD));
  c = mix(c, vec3(0.02, 0.02, 0.05), rim * 0.75);
  gl_FragColor = vec4(fogged(c, vD), 1.0);
}`,
});

/** gradient dusk sky */
export const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec3 vP;
void main() { float e = normalize(vP).y; vec3 c = mix(vec3(0.36, 0.23, 0.50), vec3(0.095, 0.13, 0.42), smoothstep(0.0, 0.22, e)); c = mix(c, vec3(0.018, 0.026, 0.135), smoothstep(0.15, 0.75, e)); gl_FragColor = vec4(c, 1.0); }`,
});

/** rain: thin camera-facing quads wrapped in a box around the lens, a pure function of time */
export const rainMesh = (n: number) => {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 18), seed = new Float32Array(n * 18);
  const r = (k: number) => { const x = Math.sin(k * 91.7) * 47453.3; return x - Math.floor(x); };
  const q = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]];
  for (let i = 0; i < n; i++) q.forEach(([a, b], j) => { pos.set([a, b, r(i * 4 + 3)], (i * 6 + j) * 3); seed.set([r(i * 4), r(i * 4 + 1), r(i * 4 + 2)], (i * 6 + j) * 3); });
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U },
    vertexShader: `attribute vec3 seed; uniform float uTime; varying float vA; varying float vB;
void main() {
  vec3 B = vec3(16.0, 9.0, 16.0), vel = vec3(-1.3, -10.5 - 2.5 * position.z, 0.5);
  vec3 c = mod(seed * B + vel * uTime - cameraPosition, B) - 0.5 * B + cameraPosition;
  vec3 d = normalize(vel), top = c - d * (0.24 + 0.22 * position.z) * position.y;
  vec4 mv = viewMatrix * vec4(top, 1.0); vec3 vd = mat3(viewMatrix) * d; vec2 s = normalize(vec2(-vd.y, vd.x));
  float z = -mv.z; mv.xy += s * position.x * (0.0016 + 0.00075 * z); 
  vA = smoothstep(0.9, 2.2, z) * (1.0 - smoothstep(5.0, 9.0, z)) * (0.35 + 0.65 * position.z) * step(0.0, top.y); vB = position.y;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `varying float vA; varying float vB; void main() { gl_FragColor = vec4(vec3(0.50, 0.66, 1.0) * vA * 0.62 * (1.0 - 0.7 * vB), 1.0); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
};
