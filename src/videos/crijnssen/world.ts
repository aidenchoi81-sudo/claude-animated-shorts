// The stage. A shot function runs once per frame and says what is there: world.put(), boat(), card(), cam(), mood().
// Nothing is remembered between frames, so any frame can be drawn on its own.
import * as THREE from "three";
import { Pen } from "../../../templates/bridge/toon";
import { NOINK } from "../../../templates/bridge/ink";
import { cloudHD, CLOUD_DAY } from "../../../templates/bridge/paint";
import { U, setLights, skyMat, waterMat } from "../postmaster/mats";
import type { V3 } from "../postmaster/kit";
import { waveFlag } from "../postmaster/ships";
import { applyLook, blend, type Look, type Mood } from "./mats";
import { setClock, type Card } from "./cast";
import { art } from "./art";
import * as M from "./models";

const SETS = {
  coast: () => M.coast(1), coastB: () => M.coast(2), dockyard: M.dockyard, geraldton: M.geraldton, museum: M.museum, volcano: M.volcano,
  isletA: () => M.islet(1, 9, 9, 5), isletB: () => M.islet(2, 13, 14, 6), isletC: () => M.islet(3, 7, 6, 4), isletD: () => M.islet(4, 17, 17, 8), isletE: () => M.islet(5, 10, 10, 6),
  wardroom: () => M.cabin("#d9c9a4", "#8a5a3c", true), office: () => M.cabin("#7fa394", "#6b4632", false), court: () => M.cabin("#8f6a6a", "#4f3428", false), desk: () => M.desk(6.4, "#6b452c"), bench: () => M.desk(9, "#2f5a4a"),
  queen: () => M.frame("queen", 1.9), king: () => M.frame("king"), star: () => M.frame("star", 1.8), dinghy: M.dinghy, jumbo: M.jumbo, cockpit: M.cockpit, beam: M.beam,
  mine: M.mine, barrels: M.barrels, raft: M.raft, gangway: M.gangway, cellBars: M.cellBars, radio: M.radio, tree: M.tree, treeB: M.tree, podium: M.podium, wallmap: M.wallmap, palmA: M.tree, palmB: M.tree,
} satisfies Record<string, () => THREE.Object3D>;
export type SetName = keyof typeof SETS;
const BOATS = { cr: () => M.sweeper(1), ja: () => M.sweeper(2), ed: () => M.sweeper(3), pb: () => M.sweeper(4), arashio: () => M.warship("arashio"), dutch: () => M.warship("dutch"), british: () => M.warship("british"), american: () => M.warship("american"), australian: () => M.warship("australian"), cargo: M.cargo } satisfies Record<string, () => M.Boat>;
export type BoatName = keyof typeof BOATS;
export type Cam = { pos: V3; look: V3; fov: number; roll: number; blur: number; focus?: V3 };
type Tex = { tex: THREE.CanvasTexture; g: CanvasRenderingContext2D; size: string; used: number };
/** the shared sea, without sun sparkle when seen from straight above, where it looked like litter */
const sea = () => { const m = waterMat(); m.fragmentShader = m.fragmentShader.replace("dot(H, uKeyDir)) * 0.9", "dot(H, uKeyDir)) * 0.9 * (1.0 - smoothstep(0.85, 0.94, V.y))"); return m; };
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pop = (x: number) => { const u = clamp01(x); return u <= 0 ? 0 : 1 + 1.6 * (u - 1) ** 3 + 0.6 * (u - 1) ** 2; };

export class World {
  root = new THREE.Group(); camera = new THREE.PerspectiveCamera(36, 1, 0.2, 1500); view: Cam = { pos: [0, 5, 20], look: [0, 2, 0], fov: 36, roll: 0, blur: 0 };
  t = 0; tint = "#ffffff"; /** raises the clouds, for high cameras that would see them in front of the sea */ cloudLift = 0; private sky: THREE.Mesh; private water: THREE.Mesh; private clouds: THREE.Mesh[] = []; private moonM = M.moon();
  private sets = new Map<string, THREE.Object3D>(); private boats = new Map<string, M.Boat>(); private planes: M.Plane[] = []; private nPlanes = 0; private eng: ReturnType<typeof M.engineRoom> | null = null; private chartM: M.Chart | null = null;
  private cards: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = []; private list: Card[] = []; private texs = new Map<string, Tex>(); private free: Tex[] = []; private n = 0; private flats: THREE.Object3D[] = [];
  private mirror = new THREE.PerspectiveCamera(); private rt: THREE.WebGLRenderTarget; private wet = false; private skyOn = false; private look: Look = blend("day", "day", 0); private empty: THREE.CanvasTexture;

  constructor(public aspect: number) {
    const c = document.createElement("canvas"); c.width = c.height = 2; this.empty = new THREE.CanvasTexture(c);
    this.rt = aspect > 1 ? new THREE.WebGLRenderTarget(720, 405, { type: THREE.HalfFloatType }) : new THREE.WebGLRenderTarget(405, 720, { type: THREE.HalfFloatType });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), skyMat()); this.sky.layers.set(NOINK); this.sky.renderOrder = -1; this.sky.frustumCulled = false;
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), sea()); this.water.layers.set(NOINK); this.root.add(this.sky, this.water, this.moonM);
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, CLOUD_DAY), transparent: true, depthWrite: false, fog: false })); m.layers.set(NOINK); m.renderOrder = -0.6; this.clouds.push(m); this.root.add(m); }
    U.uRefl.value = this.rt.texture; this.camera.layers.enable(NOINK);
  }
  begin(t: number) {
    this.t = t; this.n++; setClock(t); U.uTime.value = t; this.list = []; this.wet = false; this.skyOn = false; this.nPlanes = 0; this.moonM.visible = false; U.uFlash.value.set(0, 0, 0); setLights([]);
    for (const o of this.sets.values()) o.visible = false; for (const b of this.boats.values()) b.o.visible = false; for (const p of this.planes) p.o.visible = false; if (this.eng) this.eng.o.visible = false; if (this.chartM) this.chartM.o.visible = false; this.mood("day");
  }
  mood(a: Mood, b: Mood = a, k = 0) { this.look = blend(a, b, k); applyLook(this.look); this.tint = this.look.card; }
  sea(sky = true) { this.wet = true; this.skyOn = sky; }
  onlySky() { this.skyOn = true; }
  cam(pos: V3, look: V3, fov = 36, o: { roll?: number; blur?: number; focus?: V3 } = {}) { this.view = { pos, look, fov, roll: o.roll ?? 0, blur: o.blur ?? 0, focus: o.focus }; }
  lights(l: { at: V3; col: string; reach: number; k?: number }[]) { setLights(l); }
  flash(k: number) { U.uFlash.value.set(1.6, 1.0, 0.5).multiplyScalar(k); }
  moon(dir: V3, s = 110) { this.moonM.visible = true; this.moonM.userData = { d: new THREE.Vector3(...dir).normalize(), s }; }
  put(name: SetName, at: V3 = [0, 0, 0], yaw = 0, o: { s?: number; roll?: number; pitch?: number } = {}) { return this.thing(name, SETS[name], at, yaw, o); }
  /** same as put(), for a model that belongs to one video; `make` runs once per name */
  thing(name: string, make: () => THREE.Object3D, at: V3 = [0, 0, 0], yaw = 0, o: { s?: number; roll?: number; pitch?: number } = {}) {
    let m = this.sets.get(name); if (!m) { m = make(); this.sets.set(name, m); this.root.add(m); }
    m.visible = true; m.position.set(...at); m.rotation.set(o.roll ?? 0, yaw, o.pitch ?? 0, "YXZ"); m.scale.setScalar(o.s ?? 1); m.updateMatrixWorld(true); return m;
  }
  /** cover 0..1: how much greenery is tied on; paint 0..1: how far the camouflage paint has got from the bow; wake 0..1 */
  boat(name: BoatName, x: number, z: number, yaw = 0, o: { cover?: number; paint?: number; wake?: number; s?: number; y?: number; roll?: number; pitch?: number; calm?: boolean; dark?: number; flag?: "british" } = {}) {
    let b = this.boats.get(name); if (!b) { b = BOATS[name](); this.boats.set(name, b); this.root.add(b.o); }
    const s = o.s ?? 1, k = o.calm ? 0.25 : 1, p = name.length * 1.7 + name.charCodeAt(0), t = this.t, cv = o.cover ?? 0; b.o.visible = true;
    b.o.position.set(x, (o.y ?? 0) + 0.09 * k * Math.sin(t * 1.15 + p) * s, z); b.o.rotation.set((o.roll ?? 0) + 0.017 * k * Math.sin(t * 0.85 + p), yaw, (o.pitch ?? 0) + 0.01 * k * Math.sin(t * 1.05 + p + 1), "YXZ"); b.o.scale.setScalar(s); b.o.updateMatrixWorld(true);
    for (const m of b.mats) { if (m.uniforms.uPaint) m.uniforms.uPaint.value = 17 - 35 * (o.paint ?? (cv > 0.5 ? 1 : 0)); m.uniforms.uTint.value.setScalar(1 - (o.dark ?? 0)); }
    for (const g of b.green) { const q = cv >= 1 ? 1 : pop((cv - g.at * 0.93) / 0.07); g.m.visible = q > 0; if (q > 0) { g.m.scale.setScalar(g.s * q); g.m.rotation.z = 0.02 * Math.sin(t * 1.6 + g.at * 40); } }
    if (b.flag) { waveFlag(b.flag, t, p); b.flag.visible = cv < 0.9; const m = (b.flag.material as THREE.ShaderMaterial).uniforms.map; b.flag.userData.own ??= m.value; m.value = o.flag ? art.flag(o.flag) : b.flag.userData.own; }
    const w = o.wake ?? 0, L = (M.SW.len * (name === "arashio" || name === "dutch" ? 1.35 : 1)); b.bow.visible = w > 0.02; b.bow.scale.set(L * 1.75, 1, 15); b.bow.position.x = L / 2 + 0.6 - (L * 1.75) / 2; (b.bow.material as THREE.MeshBasicMaterial).opacity = w; (b.foam.material as THREE.MeshBasicMaterial).color.set(this.look.water[2]); (b.bow.material as THREE.MeshBasicMaterial).color.set(this.look.water[2]);
    return b;
  }
  plane(at: V3, yaw: number, o: { roll?: number; pitch?: number; s?: number } = {}) { let p = this.planes[this.nPlanes]; if (!p) { p = M.floatplane(); this.planes.push(p); this.root.add(p.o); } this.nPlanes++; p.o.visible = true; p.o.position.set(...at); p.o.rotation.set(o.roll ?? 0, yaw, o.pitch ?? 0, "YXZ"); p.o.scale.setScalar(o.s ?? 1); p.prop.rotation.x = this.t * 47; p.o.updateMatrixWorld(true); return p; }
  engine() { if (!this.eng) { this.eng = M.engineRoom(); this.root.add(this.eng.o); } this.eng.o.visible = true; this.eng.rods.forEach((r, i) => { r.position.y = 3.05 + 0.55 * Math.sin(this.t * 7 + i * 2.09); }); }
  chart() { if (!this.chartM) { this.chartM = M.chart(); this.root.add(this.chartM.o); } this.chartM.o.visible = true; return this.chartM; }
  at(boat: BoatName, x: number, y: number, z: number): V3 { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.boats.get(boat)!.o.matrixWorld); return [v.x, v.y, v.z]; }
  card(...c: (Card | Card[])[]) { this.list.push(...c.flat()); }

  private cardMesh(i: number) { while (this.cards.length <= i) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.empty, side: THREE.DoubleSide, alphaTest: 0.4 })); m.layers.set(NOINK); m.rotation.order = "YXZ"; m.frustumCulled = false; this.cards.push(m); this.root.add(m); } return this.cards[i]; }
  private texture(c: Card) {
    const key = `${c.key}@${c.k}`, hit = this.texs.get(key); if (hit) { hit.used = this.n; return hit.tex; }
    const w = Math.round(c.cw * c.k), h = Math.round(c.ch * c.k), size = `${w}x${h}`; let t: Tex | undefined; const i = this.free.findIndex((x) => x.size === size);
    if (i >= 0) t = this.free.splice(i, 1)[0]; else { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; t = { tex, g: cv.getContext("2d")!, size, used: 0 }; }
    const g = t.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.setTransform(c.k, 0, 0, c.k, 0, 0); g.save(); c.draw(new Pen(g)); g.restore(); t.tex.needsUpdate = true; t.used = this.n; this.texs.set(key, t); return t.tex;
  }
  /** poses camera, sky and cards after the shot function has run */
  finish() {
    const c = this.view, cam = this.camera, t = this.t, L = this.look;
    cam.aspect = this.aspect; cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ((c.roll * Math.PI) / 180); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    this.sky.visible = this.skyOn; this.sky.position.copy(cam.position); this.water.visible = this.wet; this.water.position.set(cam.position.x, 0, cam.position.z);
    if (this.moonM.visible) { const { d, s } = this.moonM.userData as { d: THREE.Vector3; s: number }; this.moonM.position.copy(cam.position).addScaledVector(d, 700); this.moonM.scale.setScalar(s); this.moonM.lookAt(cam.position); }
    this.clouds.forEach((m, i) => { m.visible = this.skyOn && L.cloudA > 0; const a = (i / 9) * Math.PI * 2 + 0.35, d = 640; m.position.set(cam.position.x + Math.cos(a) * d + ((t * 1.5) % 200), 95 + this.cloudLift + (i % 3) * 60, cam.position.z + Math.sin(a) * d); const w = 190 + (i % 4) * 55; m.scale.set(w, w, 1); m.lookAt(cam.position.x, m.position.y, cam.position.z); const q = m.material as THREE.MeshBasicMaterial; q.color.set(L.cloud); q.opacity = L.cloudA; });
    for (const [k, e] of this.texs) if (e.used < this.n - 1) { this.texs.delete(k); this.free.push(e); }
    while (this.free.length > 24) this.free.shift()!.tex.dispose();
    this.flats = []; const v = new THREE.Vector3();
    this.list.forEach((p, i) => {
      const m = this.cardMesh(i), mat = m.material; m.visible = true; mat.map = this.texture(p); mat.color.set(p.tint ?? L.card);
      const sf = !!(p.soft || p.add); if (mat.transparent !== sf) { mat.transparent = sf; mat.depthWrite = !sf; mat.alphaTest = sf ? 0 : 0.4; mat.needsUpdate = true; }
      v.set(...p.at); if (p.ship) v.applyMatrix4(this.boats.get(p.ship)!.o.matrixWorld);
      m.renderOrder = p.order ?? (p.flat ? 1 : sf ? 6 : 2);
      if (p.flat) { m.position.copy(v); m.rotation.set(-Math.PI / 2, 0, p.roll ?? 0); m.scale.set(p.w, p.h, 1); this.flats.push(m); return; }
      const top = Math.abs(cam.getWorldDirection(new THREE.Vector3()).y) > 0.75, yaw = Math.atan2(cam.position.x - v.x, cam.position.z - v.z), up = (0.5 - p.pivot) * p.h, r = p.roll ?? 0;
      if (top) { m.quaternion.copy(cam.quaternion); m.rotateZ(r); m.position.copy(v); } else { m.position.set(v.x - Math.sin(r) * up * Math.cos(yaw), v.y + Math.cos(r) * up, v.z + Math.sin(r) * up * Math.sin(yaw)); m.rotation.set(0, yaw, r); }
      m.scale.set(p.w * (p.mirror ? -1 : 1), p.h, 1);
    });
    for (let i = this.list.length; i < this.cards.length; i++) this.cards[i].visible = false;
    return c;
  }
  /** mirrored view for the water */
  reflect(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
    if (!this.wet) return; const cam = this.camera, m = this.mirror, d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(d); if (d.y < -0.8) { U.uMirror.value = 0; return; }
    m.position.set(cam.position.x, -cam.position.y, cam.position.z); m.up.set(up.x, -up.y, up.z); m.lookAt(m.position.x + d.x, m.position.y - d.y, m.position.z + d.z); m.updateMatrixWorld(true); m.layers.enable(NOINK); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const hide = [this.water, ...this.flats, ...[...this.boats.values()].flatMap((b) => [b.foam, b.bow])], was = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
    const old = gl.getRenderTarget(), ac = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(this.rt); gl.render(scene, m); gl.setRenderTarget(old); gl.autoClear = ac; hide.forEach((o, i) => { o.visible = was[i]; });
  }
}
