// Sculpts smooth, toy-like meshes: describe a solid as a function (negative inside), get a mesh with soft normals and baked crevice shading.
import * as THREE from "three";

export type F = (x: number, y: number, z: number) => number;
export type V = [number, number, number];

export const ell = (c: V, r: V): F => (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.hypot(a, b, d), g = Math.hypot(a / r[0], b / r[1], d / r[2]); return g < 1e-6 ? -Math.min(...r) : (k * (k - 1)) / g; };
/** a capsule from a to b, with its own radius at each end */
export const cap = (a: V, b: V, ra: number, rb = ra): F => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1; return (x, y, z) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L)); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - ra - (rb - ra) * t; }; };
export const box = (c: V, h: V, r: number): F => (x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r; };
const smin = (a: number, b: number, k: number) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
/** join with a soft seam of width k; cut: remove b from a; both: keep the overlap */
export const join = (k: number, ...f: F[]): F => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const cut = (k: number, a: F, b: F): F => (x, y, z) => -smin(-a(x, y, z), b(x, y, z), k);
export const both = (k: number, a: F, b: F): F => (x, y, z) => -smin(-a(x, y, z), -b(x, y, z), k);
export const grow = (f: F, r: number): F => (x, y, z) => f(x, y, z) - r;
/** the same shape on both sides of x = 0 */
export const mirror = (f: F): F => (x, y, z) => f(Math.sqrt(x * x + 0.0025) - 0.004, y, z);

/** surface nets, then every point is pulled onto the true surface */
export function sculpt(f: F, lo: V, hi: V, step: number, ao = 0.16): THREE.BufferGeometry {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1), [nx, ny, nz] = n, id = (i: number, j: number, k: number) => i + nx * (j + ny * k), v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const pos: number[] = [], at = new Int32Array(v.length).fill(-1), C = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), E: [number, number][] = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = C.map(([a, b, c]) => v[id(i + a, j + b, k + c)]); let m = 0, x = 0, y = 0, z = 0;
    for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++; }
    if (m) { at[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * step, lo[1] + (j + y / m) * step, lo[2] + (k + z / m) * step); }
  }
  const idx: number[] = [], quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (Math.min(a, b, c, d) < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    if (s !== v[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s);
    if (s !== v[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s);
    if (s !== v[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s);
  }
  const nor = new Float32Array(pos.length), col = new Float32Array(pos.length), e = step * 0.5;
  for (let p = 0; p < pos.length; p += 3) {
    let g: V = [0, 0, 0]; const grad = () => { const [x, y, z] = [pos[p], pos[p + 1], pos[p + 2]]; g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)].map((w) => w / (2 * e)) as V; return Math.hypot(...g) || 1; };
    for (let r = 0; r < 2; r++) { const L = grad(), d = Math.max(-step, Math.min(step, f(pos[p], pos[p + 1], pos[p + 2]) / L)); for (let c = 0; c < 3; c++) pos[p + c] -= (g[c] / L) * d * 0.9; }
    const L = grad(); let o = 0; for (let c = 0; c < 3; c++) nor[p + c] = g[c] / L;
    for (const h of [ao * 0.35, ao]) o += Math.max(0, 1 - f(pos[p] + nor[p] * h, pos[p + 1] + nor[p + 1] * h, pos[p + 2] + nor[p + 2] * h) / (h * L)) * 0.5;
    const k = 1 - Math.min(1, o) * 0.75; col[p] = k * k; col[p + 1] = k ** 1.9; col[p + 2] = k ** 1.45; // crevices go purple, not grey
  }
  const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); G.setAttribute("color", new THREE.BufferAttribute(col, 3)); G.setIndex(idx); return G;
}
