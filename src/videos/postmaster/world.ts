// One scene graph for the whole short: update() poses sets, ships, lights and cards for a shot and frame.
import * as THREE from "three";
import { Pen } from "../../../templates/bridge/toon";
import { NOINK } from "../../../templates/bridge/ink";
import { cloudHD, CLOUD_DAY } from "../../../templates/bridge/paint";
import { LOOKS, U, lit, setLights, setLook, skyMat, waterMat } from "./mats";
import { Kit, type V3 } from "./kit";
import { Card, stage } from "./cast";
import { CON_X, FL, GUN, LON_X, QY, consulate, deep, harbour, london } from "./sets";
import { Rope, Ship, barge, kayak, likomba, liner, nuneaton, violet, vulcan, waveFlag } from "./ships";
import { FPS, Shot, T, camAt, clamp01, ease, fleetAt, kickAt, ramp, swell } from "./story";

type Tex = { tex: THREE.CanvasTexture; g: CanvasRenderingContext2D; size: string; used: number };
const blank = () => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); };

export class World {
  root = new THREE.Group();
  private sky: THREE.Mesh; private water: THREE.Mesh; private clouds: THREE.Mesh[] = [];
  private hb = harbour(); private con = consulate(); private lon = london(); private dp = deep();
  private ships: Record<string, Ship>; private kayaks: Record<string, THREE.Group>; private ropes = [new Rope(), new Rope(), new Rope()];
  private cards: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = []; private texs = new Map<string, Tex>(); private free: Tex[] = [];
  private mirror = new THREE.PerspectiveCamera(); private rt = new THREE.WebGLRenderTarget(405, 720, { type: THREE.HalfFloatType }); private flats: THREE.Object3D[] = [];
  private wet = false; private ladders: THREE.Object3D; private empty = blank();

  constructor() {
    const R = this.root;
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), skyMat()); this.sky.layers.set(NOINK); this.sky.renderOrder = -1; this.sky.frustumCulled = false;
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 900).rotateX(-Math.PI / 2), waterMat()); this.water.layers.set(NOINK); // the sea is never inked
    R.add(this.sky, this.water, this.hb.moon, this.hb.o, this.con.o, this.lon, this.dp);
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, CLOUD_DAY), transparent: true, depthWrite: false, fog: false })); m.layers.set(NOINK); m.renderOrder = -0.6; this.clouds.push(m); R.add(m); }
    this.ships = { liner: liner(), likomba: likomba(), barge: barge(), vulcan: vulcan(), nuneaton: nuneaton(), violet: violet() };
    for (const s of Object.values(this.ships)) R.add(s.o);
    this.kayaks = { kayakA: kayak(), kayakB: kayak() }; for (const k of Object.values(this.kayaks)) R.add(k);
    for (const r of this.ropes) R.add(r.o);
    U.uRefl.value = this.rt.texture;
    // rope ladders for the boarding shot
    const k = new Kit(), zs = this.ships.liner.side(0, 4) + 0.22; for (const x of [-0.7, 0.75, 2.3]) { for (const s of [-1, 1]) k.bar([x + s * 0.3, -0.3, zs], [x + s * 0.3, 5.6, zs], 0.045, "#e3cfa0"); for (let y = 0; y < 5.6; y += 0.42) k.bar([x - 0.33, y, zs], [x + 0.33, y, zs], 0.05, "#c98f4a"); }
    this.ladders = k.mesh(lit({ colors: true })); this.ships.liner.o.add(this.ladders);
  }

  private card(i: number) {
    while (this.cards.length <= i) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.empty, side: THREE.DoubleSide, alphaTest: 0.4 })); m.layers.set(NOINK); m.rotation.order = "YXZ"; m.frustumCulled = false; this.cards.push(m); this.root.add(m); }
    return this.cards[i];
  }
  private texture(c: Card, f: number): THREE.Texture {
    const key = `${c.key}@${c.k}`, hit = this.texs.get(key); if (hit) { hit.used = f; return hit.tex; }
    const w = Math.round(c.cw * c.k), h = Math.round(c.ch * c.k), size = `${w}x${h}`;
    let t: Tex | undefined; const i = this.free.findIndex((x) => x.size === size);
    if (i >= 0) t = this.free.splice(i, 1)[0];
    else { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; t = { tex, g: cv.getContext("2d")!, size, used: f }; }
    const g = t.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.setTransform(c.k, 0, 0, c.k, 0, 0);
    g.save(); c.draw(new Pen(g)); g.restore(); t.tex.needsUpdate = true; t.used = f; this.texs.set(key, t); return t.tex;
  }

  update(s: Shot, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, c = camAt(s, f), look = LOOKS[s.mood], inHarbour = s.place === "harbour" || s.place === "dining";
    setLook(s.mood); U.uTime.value = t;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ((c.roll * Math.PI) / 180); cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); cam.layers.enable(NOINK);
    scene.fog = null; scene.background = null; this.sky.position.copy(cam.position);
    // ---- places ----
    this.hb.o.visible = inHarbour; this.hb.room.visible = s.place === "dining"; this.con.o.visible = s.place === "consulate"; this.lon.visible = s.place === "london"; this.dp.visible = s.place === "deep";
    this.wet = inHarbour || s.place === "sea"; this.water.visible = this.wet; this.water.position.set(cam.position.x, 0, s.place === "sea" ? 0 : 449.9);
    if (s.place === "sea") this.water.position.z = cam.position.z;
    // ---- sky ----
    const night = s.mood === "night"; this.hb.moon.visible = night && this.wet;
    if (night) { const d = s.id === "bird" || s.id === "flak" || s.id === "town" || s.id === "leave" || s.id === "cheer" || s.id === "tow" || s.id === "kayak" ? new THREE.Vector3(-0.5, 0.42, -0.95) : new THREE.Vector3(-0.1, 0.26, 1); this.hb.moon.position.copy(cam.position).addScaledVector(d.normalize(), 700); this.hb.moon.scale.setScalar(120); this.hb.moon.lookAt(cam.position); }
    this.clouds.forEach((m, i) => { m.visible = this.wet; const a = (i / 8) * Math.PI * 2 + 0.35, d = 640; m.position.set(cam.position.x * 0.9 + Math.cos(a) * d + t * 2, 105 + (i % 3) * 55, cam.position.z * 0.9 + Math.sin(a) * d); const w = 190 + (i % 4) * 50; m.scale.set(w, w, 1); m.lookAt(cam.position.x, m.position.y, cam.position.z); m.material = m.material; (m.material as THREE.MeshBasicMaterial).color.set(night ? "#3d5aa6" : "#ffffff"); (m.material as THREE.MeshBasicMaterial).opacity = night ? 0.55 : 0.95; });
    // ---- ships ----
    const fl = fleetAt(s.id, f), mats: Record<string, THREE.Matrix4> = {};
    for (const [k, o] of [...Object.entries(this.ships).map(([k, v]) => [k, v.o] as const), ...Object.entries(this.kayaks)]) {
      const p = fl[k as "liner"]; o.visible = !!p; if (!p) continue;
      const w = swell(k, f); o.position.set(p.x, (p.y ?? 0) + w.y, p.z); o.rotation.set(w.roll, p.yaw ?? 0, w.pitch, "YXZ"); o.updateMatrixWorld(true); mats[k] = o.matrixWorld;
      const sh = this.ships[k]; if (sh) { sh.flags.forEach((m, i) => waveFlag(m, t, i)); if (sh.chain) sh.chain.visible = !(["tow", "slide", "leave", "cheer", "hookDinner", "found"].includes(s.id) || f >= T.boom); }
    }
    waveFlag(this.hb.flag, t); this.ladders.visible = s.id === "climb";
    this.ropes.forEach((r, i) => { const l = fl.tow?.[i]; r.o.visible = !!l; if (!l) return; const a = this.ships[l[0]], b = this.ships[l[1]], pa = new THREE.Vector3(-a.h.len * 0.36, a.h.deck + 0.9, 0).applyMatrix4(mats[l[0]]), pb = new THREE.Vector3(b.h.len * 0.5, b.deck(b.h.len * 0.48) + 0.3, 0).applyMatrix4(mats[l[1]]); r.set(pa.toArray() as V3, pb.toArray() as V3, 0.9); });
    // ---- set animation ----
    const fire = s.id === "flak" && f >= T.guns ? Math.max(0, 1 - ((f - T.guns) % 6) / 3) : 0;
    this.hb.barrel.rotation.set(0, 0, -0.42); this.hb.barrel.position.set(-0.41 * 0.5 * fire * 0.6, 1.5 - 0.3 * fire, 0);
    this.hb.beams.forEach((b, i) => { (b.material as THREE.MeshBasicMaterial).opacity = s.id === "bird" ? 0.3 : 0.38; b.visible = ["flak", "bird", "leave"].includes(s.id); const w = Math.sin(t * 1.1 + i * 2.2); if (s.id === "bird") { const tg = new THREE.Vector3(GUN[0] + 0.7 * Math.sin(t * 2.2), GUN[1] + 21.5, GUN[2] - 12), q = ease((f - s.a) / 12), d = tg.sub(b.position).normalize(), d0 = new THREE.Vector3(i ? 0.35 : -0.35, 1, -0.2).normalize(); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d0.lerp(d, q).normalize()); } else b.rotation.set(-0.35, 0, (i ? 0.3 : -0.3) + 0.25 * w); });
    const on = (i: number) => (s.mood === "day" ? 0 : s.id === "town" ? (f > s.a + 4 + i * 8 ? 1.25 : 0.08) : 0.95);
    this.hb.fronts.forEach((m, i) => { m.uniforms.uE.value = on(i); });
    for (const h of this.hb.halos) { h.visible = s.mood !== "day"; h.quaternion.copy(cam.quaternion); }
    this.hb.candles.forEach((h, i) => h.scale.setScalar(1 + 0.12 * Math.sin(t * 17 + i * 2)));
    const door = s.id === "storm" ? ease((f - T.storm + 3) / 6) : s.place === "consulate" ? 1 : 0; this.con.doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * -1.75 * door; });
    // ---- lamps near the action ----
    const boom = f >= T.boom && f < T.boom + 16 ? 1 - (f - T.boom) / 16 : 0;
    U.uFlash.value.set(1.6, 1.0, 0.5).multiplyScalar(s.id === "boom" ? boom * 0.8 : 0).addScalar(fire * 0.06);
    if (inHarbour && s.mood !== "day") {
      const cx = Math.round((c.look[0] * 0.6 + c.pos[0] * 0.4) / 12) * 12, l = [-1, 0, 1].map((i) => ({ at: [cx + i * 12, QY + 4.1, -1.2] as V3, col: "#ffb45a", reach: 11, k: 1.2 }));
      if (s.place === "dining") setLights([{ at: [-2.7, FL + 3.9, -7], col: "#ffc27a", reach: 9, k: 1.0 }, { at: [2.7, FL + 3.9, -7], col: "#ffc27a", reach: 9, k: 1.0 }, { at: [0, FL + 2.1, -6.6], col: "#ffa860", reach: 5.5, k: 0.7 + 0.05 * Math.sin(t * 19) }, { at: [0, FL + 2.6, 0.6], col: "#ffb45a", reach: 9, k: 0.6 }, ...l]);
      else {
        const e: { at: V3; col: string; reach: number; k: number }[] = [];
        if (s.id === "watch") e.push({ at: [17.6, 3.2, 18.2], col: "#ffb45a", reach: 5, k: 0.35 });
        if (s.id === "crew") e.push({ at: [8.6, 9, 27], col: "#ffc27a", reach: 9, k: 1.2 });
        if (s.id === "flak") e.push({ at: [GUN[0] + 1.2, GUN[1] + 4.4, GUN[2] + 1], col: "#ffc24a", reach: 9, k: 0.4 + 1.4 * fire });
        if (s.id === "boom") e.push({ at: [24, 4, 32], col: "#ff9d45", reach: 34, k: 3.2 * boom });
        if (s.id === "town") e.push({ at: [-15, QY + 3.4, 0.4], col: "#ffc27a", reach: 9, k: 0.7 });
        setLights([...e, ...l, { at: [0, FL + 2.8, 1.2], col: "#ffa860", reach: 14, k: 0.9 }]);
      }
    } else if (s.place === "consulate") setLights([{ at: [CON_X + 2.6, 1.7, -1.9], col: "#ffc27a", reach: 4.5, k: 0.9 }, { at: [CON_X, 4.6, 0.5], col: "#ffd9a0", reach: 9, k: 0.55 }]);
    else if (s.place === "london") setLights([{ at: [LON_X + 1.7, 4.5, -2.4], col: "#dfe8f2", reach: 7, k: 0.5 }]);
    else setLights([]);
    // ---- characters and drawn effects ----
    const list = stage(s, f), v = new THREE.Vector3(); this.flats = [];
    for (const [k, e] of this.texs) if (e.used !== f && !list.some((x) => `${x.key}@${x.k}` === k)) { this.texs.delete(k); this.free.push(e); }
    while (this.free.length > 24) this.free.shift()!.tex.dispose();
    list.forEach((p, i) => {
      const m = this.card(i), mat = m.material; m.visible = true; mat.map = this.texture(p, f); mat.color.set(p.tint ?? look.card);
      const soft = !!(p.soft || p.add); if (mat.transparent !== soft) { mat.transparent = soft; mat.depthWrite = !soft; mat.alphaTest = soft ? 0 : 0.4; mat.needsUpdate = true; }
      mat.blending = p.add ? THREE.AdditiveBlending : THREE.NormalBlending; if (p.add) mat.color.multiplyScalar(1.7);
      v.set(...p.at); if (p.ship && mats[p.ship]) v.applyMatrix4(mats[p.ship]);
      const yaw = Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      m.renderOrder = p.order ?? (p.flat ? 1 : soft ? 6 : 2);
      if (p.flat) { m.position.copy(v); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(p.w, p.h, 1); this.flats.push(m); return; }
      const up = (0.5 - p.pivot) * p.h, r = p.roll ?? 0; // the pivot (soles, or the centre of an effect) stays put when the card rolls
      m.position.set(v.x - Math.sin(r) * up * Math.cos(yaw), v.y + Math.cos(r) * up, v.z + Math.sin(r) * up * Math.sin(yaw)); m.rotation.set(0, yaw, r); m.scale.set(p.w * (p.mirror ? -1 : 1), p.h, 1);
    });
    for (let i = list.length; i < this.cards.length; i++) this.cards[i].visible = false;
    return c;
  }

  /** mirrored view for the water */
  reflect(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    if (!this.wet || this.hb.room.visible) return; // the water is out of sight from the dining room
    const m = this.mirror, d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(d);
    m.position.set(cam.position.x, -cam.position.y, cam.position.z); m.up.set(up.x, -up.y, up.z); m.lookAt(m.position.x + d.x, m.position.y - d.y, m.position.z + d.z); m.updateMatrixWorld(true); m.layers.enable(NOINK);
    m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    const hide = [this.water, ...this.flats, ...Object.values(this.ships).map((s) => s.foam)], was = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
    const old = gl.getRenderTarget(), ac = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(this.rt); gl.render(scene, m); gl.setRenderTarget(old); gl.autoClear = ac; hide.forEach((o, i) => { o.visible = was[i]; });
  }
}
export { clamp01, kickAt, ramp };
