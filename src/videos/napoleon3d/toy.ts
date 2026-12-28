// The two toy characters: sculpted once, then posed every frame. Units: about 1 = a head's width; feet at y = 0, facing +z.
import * as THREE from "three";
import { both, box, cap, cut, ell, F, grow, join, mirror, sculpt, V } from "./sdf";

const lin = (hex: string) => new THREE.Color(hex);
export const mat = (hex: string, rough = 0.72, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color: lin(hex), roughness: rough, vertexColors: true, clearcoat: 0.12, clearcoatRoughness: 0.55, ...o });
/** plain geometry gets white vertex colours so it can share the same materials */
export const solid = (g: THREE.BufferGeometry, m: THREE.Material, p: V = [0, 0, 0], r: V = [0, 0, 0]) => { if (!g.getAttribute("color")) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 3).fill(1), 3)); const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; return o; };
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;

/** eyeball: white, iris, pupil and highlight are drawn by angle from the gaze, so edges stay crisp in close-ups */
class Eye {
  root = new THREE.Group(); private u = { gaze: { value: new THREE.Vector3(0, 0, 1) }, red: { value: 0 }, size: { value: 1 } }; private top: THREE.Mesh; private low: THREE.Mesh;
  constructor(r: number, iris: string, skin: THREE.Material, private side: number) {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { iris: { value: lin(iris) } });
      s.vertexShader = "varying vec3 vO;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
      s.fragmentShader = "varying vec3 vO; uniform vec3 gaze, iris; uniform float red, size;\n" + s.fragmentShader.replace("#include <color_fragment>", `
        vec3 q = normalize(vO), g = normalize(gaze); float a = acos(clamp(dot(q, g), -1., 1.)) / size, w = fwidth(a) + .004;
        vec3 up = normalize(vec3(0., 1., 0.) - g * g.y), rt = cross(up, g); float vein = 0.; for (int i = 0; i < 7; i++) { float th = float(i) * .92 + .4, an = atan(dot(q, up), dot(q, rt)); float d = abs(mod(an - th - .1 * sin(a * 17. + float(i)) + 3.14159, 6.28318) - 3.14159); vein = max(vein, (1. - smoothstep(.012, .035, d * a)) * smoothstep(.72, 1.05, a)); }
        vec3 c = mix(vec3(.93, .93, .97), mix(vec3(.95, .36, .40), vec3(.62, .05, .12), vein * .8), red);
        c = mix(c, iris * .28, 1. - smoothstep(.60 - w, .60 + w, a)); c = mix(c, iris * (1.25 - .55 * dot(q, up) / .5), 1. - smoothstep(.53 - w, .53 + w, a)); c = mix(c, vec3(.006, .004, .014), 1. - smoothstep(.34 - w, .34 + w, a));
        float h = distance(q, normalize(g + up * .23 * size - rt * .2 * size)); c = mix(c, vec3(1.7), 1. - smoothstep(.115 * size, .115 * size + w, h)); h = distance(q, normalize(g - up * .2 * size + rt * .17 * size)); c = mix(c, vec3(.55, .5, .6), (1. - smoothstep(.05, .05 + w, h)) * .8);
        diffuseColor.rgb = c;`);
    };
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), m); ball.castShadow = false; ball.receiveShadow = true; this.root.add(ball);
    const lid = (k: number) => { const g = new THREE.SphereGeometry(r * k, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2); return solid(g, skin); }; // a skin-coloured half shell that swings over the ball
    this.top = lid(1.055); this.low = lid(1.04); (this.top.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide; this.root.add(this.top, this.low);
  }
  /** open 0..1 (1.15 = wide), slant tilts the lid like an angry or sad brow */
  set(open: number, low: number, slant: number, gx: number, gy: number, red: number, size: number) {
    const shut = 1 - clamp(open, 0, 1); this.top.rotation.set(lerp(-1, 0.42, shut) - Math.max(0, open - 1) * 0.6, 0, slant * this.side, "ZXY"); this.low.rotation.x = Math.PI + lerp(1, 0.38, Math.max(low, clamp(shut * 3 - 2, 0, 1)));
    this.u.gaze.value.set(gx - this.side * 0.05, gy, 1).normalize(); this.u.red.value = red; this.u.size.value = size;
  }
}

/** mouth: a small canvas wrapped onto the face */
class Mouth {
  mesh: THREE.Mesh; private g: CanvasRenderingContext2D; private tex: THREE.CanvasTexture;
  constructor(face: F, y: number, w: number, h: number) {
    const c = document.createElement("canvas"); c.width = 768; c.height = 512; this.g = c.getContext("2d")!; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const g = new THREE.PlaneGeometry(w, h, 32, 24), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i) + y; let z = 1; for (let k = 0; k < 60; k++) { const d = face(x, yy, z); if (d < 0.0005) break; z -= d * 0.7; } p.setXYZ(i, x, yy, z + 0.006); } g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: this.tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 })); this.mesh.receiveShadow = true;
  }
  /** open 0..1, wide 0..1, smile -1..1 */
  set(open: number, wide: number, smile: number) {
    const g = this.g, W = 768, H = 512, cx = W / 2, cy = 215, w = 135 + 85 * wide - 25 * open, o = 9 + 185 * open, s = smile * 48; g.clearRect(0, 0, W, H);
    const shape = (k: number) => { g.beginPath(); g.moveTo(cx - w - k, cy - s); g.bezierCurveTo(cx - w * 0.55, cy - 16 - k - open * 32 + s * 0.4, cx + w * 0.55, cy - 16 - k - open * 32 + s * 0.4, cx + w + k, cy - s); g.bezierCurveTo(cx + w * 0.85, cy + o * 1.15 + k + s, cx - w * 0.85, cy + o * 1.15 + k + s, cx - w - k, cy - s); g.closePath(); };
    g.lineJoin = "round"; shape(15); g.fillStyle = "#7c2b34"; g.fill(); shape(0); g.fillStyle = "#2a0713"; g.fill();
    if (open > 0.12) { g.save(); shape(-2); g.clip(); g.fillStyle = "#d9596b"; g.beginPath(); g.ellipse(cx, cy + o * 0.98, w * 0.6, o * 0.38, 0, 0, 7); g.fill(); g.fillStyle = "#f6f1ee"; g.beginPath(); g.roundRect(cx - w * 0.78, cy - 70, w * 1.56, 62 + Math.min(34, open * 60), 20); g.fill(); g.restore(); }
    this.tex.needsUpdate = true;
  }
}

/** arm: a soft sleeve bent between shoulder and wrist, with a cuff and a hand */
class Arm {
  root = new THREE.Group(); hand = new THREE.Group(); private sleeve: THREE.Mesh; private cuff: THREE.Mesh; private fist: THREE.Mesh; private point: THREE.Mesh; private N = 26; private M = 20;
  constructor(coat: THREE.Material, cuffM: THREE.Material, skin: THREE.Material, private S: THREE.Vector3, private side: number, private len = 0.98) {
    const g = new THREE.BufferGeometry(), idx: number[] = []; for (let i = 0; i < this.N - 1; i++) for (let j = 0; j < this.M; j++) { const a = i * (this.M + 1) + j, b = a + this.M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } const n = this.N * (this.M + 1) * 3;
    for (const k of ["position", "normal"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n).fill(1), 3)); g.setIndex(idx);
    this.sleeve = new THREE.Mesh(g, coat); this.sleeve.castShadow = this.sleeve.receiveShadow = true; this.sleeve.frustumCulled = false; this.cuff = solid(new THREE.LatheGeometry([[0.0, -0.1], [0.135, -0.1], [0.158, -0.075], [0.165, 0.07], [0.15, 0.095], [0, 0.095]].map(([x, y]) => new THREE.Vector2(x, y)), 40), cuffM, [0, -0.02, 0]);
    const finger = (x: number, r = 0.047): F => join(0.02, cap([x, 0.215, -0.03], [x, 0.25, 0.08], r), cap([x, 0.25, 0.08], [x, 0.15, 0.135], r)), palm = join(0.06, ell([0, 0.14, 0], [0.135, 0.13, 0.09]), cap([0, 0, 0], [0, 0.1, 0], 0.075)), thumb = join(0.03, cap([-0.11, 0.08, 0.03], [-0.115, 0.16, 0.12], 0.05), cap([-0.115, 0.16, 0.12], [-0.01, 0.185, 0.19], 0.046)), xs = [-0.1, -0.033, 0.034, 0.1];
    const mk = (f: F) => solid(sculpt(f, [-0.22, -0.1, -0.16], [0.22, 0.62, 0.28], 0.011, 0.05), skin); this.fist = mk(join(0.016, palm, ...xs.map((x) => finger(x)), thumb)); this.point = mk(join(0.016, palm, ...xs.slice(1).map((x) => finger(x)), join(0.02, cap([-0.1, 0.19, 0], [-0.105, 0.36, 0.02], 0.05), cap([-0.105, 0.36, 0.02], [-0.105, 0.5, 0.035], 0.046)), thumb));
    this.hand.add(this.cuff, this.fist, this.point); this.root.add(this.sleeve, this.hand); if (side > 0) this.hand.scale.x = -1;
  }
  /** wrist position; dir = where the fingers go; palm = where the palm faces; bend pushes the elbow */
  set(wrist: V, dir: V, palm: V, pointing = false, bend: V = [0.5, -0.8, -0.25]) {
    const S = this.S, W = new THREE.Vector3(...wrist), y = new THREE.Vector3(...dir).normalize(), z = new THREE.Vector3(...palm); z.addScaledVector(y, -z.dot(y)).normalize(); const x = new THREE.Vector3().crossVectors(y, z);
    this.hand.position.copy(W); this.hand.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); this.fist.visible = !pointing; this.point.visible = pointing;
    const mid = S.clone().add(W).multiplyScalar(0.5), d = S.distanceTo(W), h = Math.sqrt(Math.max(0.004, (this.len / 2) ** 2 - (d / 2) ** 2)), ax = W.clone().sub(S).normalize(), pole = new THREE.Vector3(bend[0] * this.side, bend[1], bend[2]); pole.addScaledVector(ax, -pole.dot(ax)).normalize(); const E = mid.addScaledVector(pole, h);
    const c = new THREE.CatmullRomCurve3([S, S.clone().lerp(E, 0.55), E.clone().lerp(S, 0.1).lerp(W, 0.1), E.clone().lerp(W, 0.55), W.clone().addScaledVector(y, 0.01)], false, "catmullrom", 0.5), p = this.sleeve.geometry.getAttribute("position") as THREE.BufferAttribute, q = this.sleeve.geometry.getAttribute("normal") as THREE.BufferAttribute; let up = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < this.N; i++) { const u = i / (this.N - 1), P = c.getPoint(u), t = c.getTangent(u); const b = new THREE.Vector3().crossVectors(t, up).normalize(); up = new THREE.Vector3().crossVectors(b, t).normalize(); const r = lerp(0.185, 0.122, Math.min(1, u * 1.15)) * (1 + 0.05 * Math.sin(u * 26) * Math.exp(-(((u - 0.5) / 0.12) ** 2))); for (let j = 0; j <= this.M; j++) { const a = (j / this.M) * Math.PI * 2, n = b.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), k = i * (this.M + 1) + j; p.setXYZ(k, P.x + n.x * r, P.y + n.y * r, P.z + n.z * r); q.setXYZ(k, n.x, n.y, n.z); } } p.needsUpdate = q.needsUpdate = true;
  }
}

export type Pose = { open?: number; low?: number; slant?: number; gaze?: [number, number]; red?: number; iris?: number; brow?: number; angry?: number; talk?: number; wide?: number; smile?: number; head?: V; body?: V; y?: number };
export class Toy {
  root = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group(); L!: Arm; R!: Arm; private eyes: Eye[]; private brows: THREE.Mesh[]; private mouth: Mouth; private neck: number;
  constructor(o: { face: F; skin: THREE.Material; iris: string; browCol: string; eyeY: number; mouthY: number; neck: number; lid: string }) {
    this.neck = o.neck; this.root.add(this.body); this.body.add(this.head); this.head.position.y = o.neck; const at = (y: number) => y + 0.56, lid = mat(o.lid, 0.7);
    const f = o.face; this.head.add(solid(sculpt(f, [-0.68, -0.72, -0.62], [0.68, 0.7, 0.72], 0.0165, 0.13), o.skin, [0, 0.56, 0]));
    this.eyes = [-1, 1].map((s) => { const e = new Eye(0.17, o.iris, lid, s); e.root.position.set(s * 0.2, at(o.eyeY), 0.375); e.root.rotation.y = s * 0.1; this.head.add(e.root); return e; });
    this.brows = [-1, 1].map((s) => { const g = sculpt(join(0.05, cap([-0.13, -0.012, 0], [0, 0.026, 0.018], 0.03, 0.042), cap([0, 0.026, 0.018], [0.14, 0.0, -0.02], 0.042, 0.034)), [-0.22, -0.1, -0.12], [0.22, 0.13, 0.12], 0.012, 0.03), m = solid(g, mat(o.browCol, 0.8)); m.position.set(s * 0.2, at(o.eyeY) + 0.25, 0.47); this.head.add(m); return m; });
    this.mouth = new Mouth(f, o.mouthY, 0.5, 0.333); this.mouth.mesh.position.y = 0.56; this.head.add(this.mouth.mesh); this.eyeY = at(o.eyeY);
  }
  private eyeY: number;
  pose(p: Pose) {
    const { open = 0.9, low = 0, slant = 0, gaze = [0, 0], red = 0, iris = 1, brow = 0, angry = 0, talk = 0, wide = 0.3, smile = 0 } = p;
    for (const e of this.eyes) { e.set(open, low, slant, gaze[0], gaze[1], red, iris); const k = 1 + 0.1 * clamp(open - 1, 0, 0.3) / 0.15; e.root.scale.setScalar(k); }
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = this.eyeY + 0.225 + brow * 0.09 - Math.max(0, angry) * 0.035 - (1 - clamp(open, 0, 1)) * 0.045; b.position.z = 0.475 - brow * 0.02; b.rotation.set(-0.15, s * 0.3, s * angry * 0.42); });
    this.mouth.set(talk, wide, smile); const h = p.head ?? [0, 0, 0]; this.head.rotation.set(h[0], h[1], h[2], "YXZ"); const b = p.body ?? [0, 0, 0]; this.body.rotation.set(b[0], b[1], b[2]); this.body.position.y = p.y ?? 0; this.head.position.y = this.neck;
  }
}

const torus = (R: number, r: number, m: THREE.Material, p: V, rot: V, sx = 1, sy = 1) => { const o = solid(new THREE.TorusGeometry(R, r, 16, 48), m, p, rot); o.scale.set(sx, sy, 1); return o; };
const buttons = (at: V[], r: number, m: THREE.Material) => at.map((p) => { const b = solid(new THREE.SphereGeometry(r, 20, 14), m, p); b.scale.z = 0.6; return b; });
/** z of a solid's front surface, to seat buttons and medals on it */
const front = (f: F, x: number, y: number) => { let z = 1.2; for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < 0.001) break; z -= Math.max(0.002, d * 0.7); } return z; };

export function makeNapoleon() {
  const skin = mat("#e2a07c", 0.62), coat = mat("#1f6a4c"), red = mat("#b3202c"), white = mat("#e9e2d6"), gold = mat("#e0a030", 0.38, { metalness: 0.35 }), black = mat("#2b2947", 0.8), hair = mat("#3a2026", 0.75);
  const face = join(0.05, join(0.16, ell([0, 0.05, -0.02], [0.52, 0.52, 0.48]), mirror(ell([0.17, -0.2, 0.12], [0.3, 0.27, 0.3])), ell([0, -0.42, 0.16], [0.17, 0.12, 0.17])), mirror(ell([0.53, -0.02, -0.02], [0.075, 0.13, 0.1])), join(0.05, ell([0, -0.05, 0.47], [0.05, 0.11, 0.08]), ell([0, -0.115, 0.52], [0.078, 0.068, 0.08]), mirror(ell([0.06, -0.125, 0.47], [0.045, 0.042, 0.05]))));
  const t = new Toy({ face, skin, iris: "#3f7fa8", browCol: "#2c161c", eyeY: 0.075, mouthY: -0.285, neck: 1.36, lid: "#d38f70" });
  // hair: swept forward, with the famous lock on the forehead
  const cover = cut(0.05, ell([0, 0.09, -0.05], [0.565, 0.53, 0.52]), ell([0, -0.16, 0.42], [0.47, 0.52, 0.5])), lock = join(0.05, cap([0.24, 0.47, 0.32], [0.05, 0.41, 0.45], 0.1, 0.075), cap([0.05, 0.41, 0.45], [-0.04, 0.29, 0.5], 0.075, 0.028)), burns = mirror(cap([0.5, 0.12, 0.14], [0.485, -0.13, 0.2], 0.07, 0.035));
  t.head.add(solid(sculpt(join(0.045, cover, lock, burns), [-0.68, -0.6, -0.68], [0.68, 0.72, 0.68], 0.0165, 0.1), hair, [0, 0.56, 0]));
  // the hat, worn sideways: two flaps that meet at the points
  const flap = (s: number): F => { const g: F = (x, y, z) => { const u = Math.min(1.25, Math.abs(x) / 0.98), zc = s * (0.4 * (1 - u * u) + 0.012), top = 0.98 - 0.62 * u ** 2.1 - (s > 0 ? 0.02 : -0.05), bot = 0.3 + 0.13 * u * u, a = Math.abs(z - zc - s * (y - 0.5) * 0.06) - 0.045, b = y - top, c = bot - y, m = Math.max(a, b + 0.045, c + 0.045, Math.abs(x) - 0.97); return (Math.hypot(Math.max(a + 0.04, 0), Math.max(b + 0.045, 0), Math.max(c + 0.045, 0), Math.max(Math.abs(x) - 0.93, 0)) - 0.045) * 0.7 + Math.min(0, m) * 0.3; }; return g; };
  const hat = join(0.03, flap(1), flap(-1), ell([0, 0.48, 0], [0.6, 0.33, 0.42])); const hatM = solid(sculpt(hat, [-1.08, 0.16, -0.62], [1.08, 1.08, 0.62], 0.0185, 0.1), black, [0, 0.56, 0]), hg = new THREE.Group(); hg.add(hatM); t.head.add(hg); hg.position.set(0, 0.05, -0.02); hg.rotation.set(-0.06, 0, 0.05);
  const cz = front(hat, 0.3, 0.66); const disc = (r: number, m: THREE.Material, d: number) => hg.add(solid(new THREE.CylinderGeometry(r, r, 0.03, 40), m, [0.3, 1.22, cz + d], [Math.PI / 2 - 0.1, 0, -0.35])); disc(0.115, red, 0.012); disc(0.082, white, 0.02); disc(0.048, mat("#2c4f9e"), 0.028); hg.add(solid(new THREE.CapsuleGeometry(0.02, 0.2, 8, 16), gold, [0.27, 1.06, front(hat, 0.27, 0.5) + 0.01], [-0.05, 0, -0.12]));
  // green coat open over a round white waistcoat
  const trunk = join(0.16, ell([0, 0.98, 0], [0.45, 0.42, 0.34]), ell([0, 0.72, 0.07], [0.46, 0.36, 0.4]), cap([-0.27, 1.2, 0], [0.27, 1.2, 0], 0.13)), open = (y: number) => 0.13 + Math.max(0, 1.18 - y) * 0.3; const slot: F = (x, y, z) => Math.max(Math.abs(x) - open(y), -z);
  const shell = cut(0.035, join(0.05, grow(trunk, 0.045), both(0.05, ell([0, 0.55, -0.08], [0.5, 0.42, 0.4]), (_x, _y, z) => z - 0.12)), slot); t.body.add(solid(sculpt(shell, [-0.7, 0.1, -0.62], [0.7, 1.45, 0.62], 0.0165, 0.12), coat), solid(sculpt(trunk, [-0.62, 0.3, -0.5], [0.62, 1.45, 0.6], 0.018, 0.1), white));
  const edge = (y: number, s: number): V => [s * (open(y) + 0.09), y, front(grow(trunk, 0.045), open(y) + 0.09, y)]; t.body.add(...buttons([1.08, 0.94, 0.8, 0.66].flatMap((y) => [edge(y, 1), edge(y, -1)]), 0.036, gold), ...buttons([1.05, 0.93, 0.81, 0.69, 0.57].map((y): V => [0, y, front(trunk, 0, y) + 0.004]), 0.024, gold));
  t.body.add(torus(0.225, 0.078, red, [0, 1.335, 0.015], [Math.PI / 2 + 0.12, 0, 0], 1.12, 1), torus(0.2, 0.06, white, [0, 1.4, 0.02], [Math.PI / 2 + 0.12, 0, 0], 1.1, 1));
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.add(solid(sculpt(ell([0, 0, 0], [0.19, 0.06, 0.16]), [-0.25, -0.1, -0.22], [0.25, 0.1, 0.22], 0.015, 0.03), gold)); for (let i = 0; i < 11; i++) { const a = -1.9 + (i / 10) * 3.8; e.add(solid(new THREE.CapsuleGeometry(0.024, 0.08, 6, 12), gold, [Math.cos(a) * 0.165, -0.065, Math.sin(a) * 0.14])); } e.position.set(s * 0.45, 1.315, 0); e.rotation.set(0, s > 0 ? 0 : Math.PI, 0); e.rotation.z = -0.28; t.body.add(e); }
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.045 : 0.098; star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } t.body.add(solid(new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), gold, [0.36, 0.98, front(grow(trunk, 0.045), 0.36, 0.98) - 0.004], [0, 0.55, 0]));
  t.root.add(solid(sculpt(mirror(cap([0.2, 0.55, 0], [0.2, 0.28, 0], 0.19, 0.16)), [-0.45, 0.05, -0.25], [0.45, 0.8, 0.25], 0.02), white), solid(sculpt(mirror(join(0.08, cap([0.2, 0.32, 0], [0.2, 0.1, 0], 0.155, 0.13), ell([0.2, 0.08, 0.1], [0.14, 0.09, 0.22]))), [-0.45, -0.03, -0.25], [0.45, 0.52, 0.38], 0.02), black));
  t.L = new Arm(coat, red, skin, new THREE.Vector3(0.42, 1.18, 0), 1); t.R = new Arm(coat, red, skin, new THREE.Vector3(-0.42, 1.18, 0), -1); t.body.add(t.L.root, t.R.root); return t;
}

export function makeGuard() {
  const skin = mat("#eab296", 0.62), coat = mat("#b02430"), white = mat("#e6e2dc"), navy = mat("#2a3768"), brass = mat("#d79a34", 0.36, { metalness: 0.4 }), black = mat("#2b2947", 0.7), ginger = mat("#b8571f", 0.75);
  const face = join(0.05, join(0.16, ell([0, 0.04, -0.02], [0.47, 0.56, 0.46]), mirror(ell([0.14, -0.27, 0.1], [0.28, 0.25, 0.28])), ell([0, -0.5, 0.15], [0.2, 0.13, 0.18])), mirror(ell([0.49, -0.02, -0.02], [0.08, 0.14, 0.1])), ell([0, -0.08, 0.5], [0.1, 0.095, 0.12]));
  const t = new Toy({ face, skin, iris: "#5f7f3c", browCol: "#9a431a", eyeY: 0.075, mouthY: -0.36, neck: 1.62, lid: "#dc9c80" });
  const cover = cut(0.05, ell([0, 0.06, -0.05], [0.52, 0.57, 0.5]), ell([0, -0.14, 0.42], [0.43, 0.62, 0.48])), burns = mirror(join(0.05, cap([0.46, 0.1, 0.1], [0.43, -0.24, 0.2], 0.085, 0.095), ell([0.39, -0.33, 0.24], [0.1, 0.09, 0.1]))), tache = mirror(join(0.03, cap([0.02, -0.225, 0.52], [0.15, -0.255, 0.475], 0.05, 0.045), cap([0.15, -0.255, 0.475], [0.25, -0.215, 0.41], 0.045, 0.022)));
  t.head.add(solid(sculpt(join(0.04, cover, burns), [-0.64, -0.62, -0.66], [0.64, 0.7, 0.6], 0.0165, 0.1), ginger, [0, 0.56, 0]), solid(sculpt(tache, [-0.34, -0.36, 0.3], [0.34, -0.1, 0.64], 0.011, 0.05), ginger, [0, 0.56, 0]));
  const hat = new THREE.Group(), lathe = (p: [number, number][], m: THREE.Material) => solid(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 64), m); hat.add(lathe([[0, 0], [0.5, 0], [0.525, 0.03], [0.51, 0.4], [0.53, 0.78], [0.55, 0.83], [0.53, 0.87], [0, 0.88]], black), lathe([[0.51, 0.0], [0.54, 0.02], [0.54, 0.09], [0.51, 0.11]], brass), lathe([[0.52, 0.74], [0.56, 0.76], [0.565, 0.83], [0.53, 0.85]], white));
  const visor = solid(sculpt(both(0.02, ell([0, 0, 0.3], [0.46, 0.055, 0.42]), (_x, _y, z) => 0.33 - z), [-0.55, -0.12, 0.2], [0.55, 0.12, 0.82], 0.016, 0.04), black, [0, 0.015, 0], [0.16, 0, 0]); hat.add(visor, solid(sculpt(join(0.05, cap([0, 0, 0], [0, 0.34, 0], 0.075, 0.11), ell([0, 0.4, 0], [0.11, 0.13, 0.11])), [-0.18, -0.12, -0.18], [0.18, 0.6, 0.18], 0.014, 0.05), white, [0, 0.8, 0.48]));
  const plate = solid(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 48), brass, [0, 0.42, 0.515], [Math.PI / 2, 0, 0]); plate.scale.set(0.85, 1, 1.1); hat.add(plate, solid(new THREE.TorusGeometry(0.1, 0.018, 12, 40), brass, [0, 0.42, 0.535])); hat.position.set(0, 0.56 + 0.41, -0.03); hat.rotation.x = -0.07; t.head.add(hat);
  const trunk = join(0.14, ell([0, 1.18, 0], [0.42, 0.46, 0.31]), ell([0, 0.86, 0.02], [0.37, 0.36, 0.3]), cap([-0.27, 1.45, 0], [0.27, 1.45, 0], 0.13)), coatF = join(0.06, trunk, ell([0, 0.66, -0.02], [0.42, 0.24, 0.34])); t.body.add(solid(sculpt(coatF, [-0.6, 0.35, -0.48], [0.6, 1.7, 0.48], 0.0165, 0.12), coat));
  const strap = (s: number): F => both(0.012, both(0.012, grow(trunk, 0.032), (x, y) => Math.abs((x * s) * 0.86 + (y - 1.12) * 0.5) - 0.062), (_x, y) => Math.abs(y - 1.12) - 0.46); t.body.add(solid(sculpt(join(0, strap(1), strap(-1)), [-0.56, 0.58, -0.44], [0.56, 1.66, 0.46], 0.0125, 0.05), white)); const pz = front(trunk, 0, 1.12) + 0.04; t.body.add(solid(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 40), brass, [0, 1.12, pz], [Math.PI / 2, 0, 0]));
  t.body.add(...buttons([1.42, 1.3, 0.94, 0.8].map((y): V => [0, y, front(coatF, 0, y) + 0.004]), 0.033, brass), torus(0.215, 0.085, navy, [0, 1.6, 0.01], [Math.PI / 2 + 0.1, 0, 0], 1.1, 1)); for (const s of [-1, 1]) t.body.add(solid(sculpt(ell([0, 0, 0], [0.17, 0.065, 0.15]), [-0.22, -0.1, -0.2], [0.22, 0.1, 0.2], 0.015, 0.03), navy, [s * 0.43, 1.55, 0], [0, 0, -s * 0.35]));
  t.root.add(solid(sculpt(mirror(cap([0.18, 0.7, 0], [0.18, 0.3, 0], 0.17, 0.14)), [-0.42, 0.1, -0.22], [0.42, 0.92, 0.22], 0.02), mat("#6b7290")), solid(sculpt(mirror(join(0.08, cap([0.18, 0.3, 0], [0.18, 0.1, 0], 0.14, 0.12), ell([0.18, 0.08, 0.1], [0.13, 0.09, 0.21]))), [-0.42, -0.03, -0.25], [0.42, 0.48, 0.38], 0.02), black));
  t.L = new Arm(coat, navy, skin, new THREE.Vector3(0.4, 1.42, 0), 1, 1.05); t.R = new Arm(coat, navy, skin, new THREE.Vector3(-0.4, 1.42, 0), -1, 1.05); t.body.add(t.L.root, t.R.root); return t;
}
