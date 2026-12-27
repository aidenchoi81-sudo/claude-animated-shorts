// Canvas-painted textures: colonial fronts, planks, floor tiles, flags, the consulate map, the London window.
import * as THREE from "three";

export const seeded = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };
const INK = "#17111f";
type G = CanvasRenderingContext2D;
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
export const tex = (c: HTMLCanvasElement, tile = false) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const cache = new Map<string, THREE.Texture>();
const once = (k: string, f: () => THREE.Texture) => { let t = cache.get(k); if (!t) cache.set(k, (t = f())); return t; };
const box = (g: G, x: number, y: number, w: number, h: number, fill: string, lw = 5) => { g.fillStyle = fill; g.fillRect(x, y, w, h); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.strokeRect(x, y, w, h); } };
const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };
const mottle = (g: G, w: number, h: number, r: () => number, n: number, a: number) => {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(40,20,60,${a * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 8 + r() * 30, r() * 0.6 - 0.3, 0, 7); g.fill(); }
};

/** two-storey colonial front with arched, shuttered windows; returns albedo + lit windows */
export const colonial = (wall: string, shutter: string, seed: number) => {
  const r = seeded(seed * 131 + 7), w = 640, h = 640, [a, g] = canvas(w, h), [e, q] = canvas(w, h);
  box(g, 0, 0, w, h, wall, 0); mottle(g, w, h, r, 70, 0.09); q.fillStyle = "#000"; q.fillRect(0, 0, w, h);
  box(g, 0, 575, w, 65, shade(wall, 0.45)); box(g, 0, 300, w, 22, "#efe6d6"); box(g, 0, 0, w, 30, "#efe6d6");
  const arch = (c: G, x: number, y: number, ww: number, hh: number, fill: string | null, lw: number) => { c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + ww / 2); c.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); c.lineTo(x + ww, y + hh); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } };
  for (let fl = 0; fl < 2; fl++) for (let b = 0; b < 3; b++) {
    const x = 62 + b * 200, y = fl ? 365 : 75, door = fl === 1 && b === 1, ww = 112, hh = door ? 210 : 165;
    arch(g, x - 12, y - 12, ww + 24, hh + 12, "#efe6d6", 5); arch(g, x, y, ww, hh, door ? shade(shutter, 0.6) : "#2a3560", 5);
    if (!door) {
      const on = r() < 0.62;
      if (on) { const gr = q.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, "#ffd37a"); gr.addColorStop(1, "#ff9d45"); arch(q, x + 3, y + 3, ww - 6, hh - 6, null, 0); q.fillStyle = gr; q.fill(); }
      for (const c of [g, q]) { c.fillStyle = c === g ? INK : "#000"; c.fillRect(x + ww / 2 - 4, y, 8, hh); c.fillRect(x, y + hh * 0.5, ww, 7); }
      for (const s of [-1, 1]) { const sx = s < 0 ? x - 42 : x + ww + 2; box(g, sx, y + 34, 40, hh - 34, shutter, 5); for (let i = 0; i < 7; i++) { g.fillStyle = shade(shutter, 0.55); g.fillRect(sx + 6, y + 46 + i * 17, 28, 6); } q.fillStyle = "#000"; q.fillRect(sx, y + 30, 40, hh); }
      box(g, x - 16, y + hh - 2, ww + 32, 14, "#efe6d6");
    } else { box(g, x + ww / 2 - 3, y + 6, 6, hh - 6, INK, 0); g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(x + ww / 2 + 16, y + hh * 0.6, 6, 0, 7); g.fill(); }
  }
  return { map: tex(a), emap: tex(e) };
};

export const planks = (base = "#b98a5a") => once("planks" + base, () => {
  const r = seeded(5), [c, g] = canvas(512, 512); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,230,190,${0.2 * r()})` : `rgba(60,25,20,${0.22 * r()})`; g.fillRect(i * 64, 0, 64, 512); g.fillStyle = "rgba(30,14,24,.85)"; g.fillRect(i * 64, 0, 4, 512); g.fillRect(i * 64, Math.floor(r() * 500), 64, 4);
    for (let k = 0; k < 5; k++) { g.fillStyle = "rgba(60,30,20,.2)"; g.fillRect(i * 64 + 8 + r() * 46, r() * 400, 2.5, 60 + r() * 120); } }
  return tex(c, true);
});
export const tiles = (a: string, b: string) => once("tiles" + a + b, () => {
  const [c, g] = canvas(512, 512), r = seeded(9);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { box(g, i * 128, j * 128, 128, 128, (i + j) % 2 ? a : b, 5); g.fillStyle = `rgba(255,240,220,${0.12 * r()})`; g.fillRect(i * 128, j * 128, 128, 128); }
  return tex(c, true);
});
export const stones = () => once("stones", () => {
  const [c, g] = canvas(512, 512), r = seeded(21); g.fillStyle = "#7d7268"; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 6; j++) for (let i = -1; i < 5; i++) { const x = i * 110 + (j % 2) * 55, k = 0.85 + 0.3 * r(); box(g, x + 4, j * 85.3 + 4, 102, 78, shade("#b8aa98", k), 5); }
  return tex(c, true);
});
/** panelled wall: wainscot below, plain paint above */
export const panel = (top: string, wood: string) => once("panel" + top + wood, () => {
  const [c, g] = canvas(1024, 512), r = seeded(33); g.fillStyle = top; g.fillRect(0, 0, 1024, 512); mottle(g, 1024, 512, r, 60, 0.06);
  box(g, -10, 330, 1044, 190, wood, 6); for (let i = 0; i < 8; i++) { box(g, i * 128 + 14, 362, 100, 118, shade(wood, 0.78), 5); box(g, i * 128 + 26, 374, 76, 94, shade(wood, 1.12), 3); }
  box(g, -10, 318, 1044, 18, shade(wood, 1.25), 5);
  return tex(c, true);
});

export const flag = (kind: "spain" | "italy" | "jack" | "ensign") => once("flag" + kind, () => {
  const [c, g] = canvas(480, 300);
  const jack = (x: number, y: number, w: number, h: number) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = "#1f3a7a"; g.fillRect(x, y, w, h);
    const L = (x0: number, y0: number, x1: number, y1: number, lw: number, col: string) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x + x0 * w, y + y0 * h); g.lineTo(x + x1 * w, y + y1 * h); g.stroke(); };
    for (const [lw, col] of [[0.2, "#f7f3ea"], [0.075, "#cf2f35"]] as const) { L(0, 0, 1, 1, lw * h, col); L(1, 0, 0, 1, lw * h, col); }
    for (const [lw, col] of [[0.34, "#f7f3ea"], [0.2, "#cf2f35"]] as const) { L(0.5, 0, 0.5, 1, lw * h, col); L(0, 0.5, 1, 0.5, lw * h, col); }
    g.restore();
  };
  if (kind === "spain") { box(g, 0, 0, 480, 300, "#c9302c", 0); box(g, 0, 75, 480, 150, "#f2bd2f", 0); }
  if (kind === "italy") { box(g, 0, 0, 160, 300, "#2f8a4f", 0); box(g, 160, 0, 160, 300, "#f5f1e6", 0); box(g, 320, 0, 160, 300, "#cf3438", 0); }
  if (kind === "jack") jack(0, 0, 480, 300);
  if (kind === "ensign") { box(g, 0, 0, 480, 300, "#f7f3ea", 0); box(g, 210, 0, 60, 300, "#cf2f35", 0); box(g, 0, 120, 480, 60, "#cf2f35", 0); jack(0, 0, 210, 120); }
  g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(0, 0, 480, 300);
  return tex(c);
});

/** framed chart of an island with a volcano, no words */
export const chart = () => once("chart", () => {
  const [c, g] = canvas(600, 450); box(g, 0, 0, 600, 450, "#7a4a2c", 14); box(g, 26, 26, 548, 398, "#cfe3d8", 6);
  g.strokeStyle = "rgba(40,80,110,.35)"; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(26 + i * 91, 26); g.lineTo(26 + i * 91, 424); g.moveTo(26, 26 + i * 66); g.lineTo(574, 26 + i * 66); g.stroke(); }
  g.beginPath(); g.moveTo(574, 26); g.lineTo(574, 424); g.lineTo(470, 424); g.bezierCurveTo(500, 330, 420, 280, 450, 180); g.bezierCurveTo(460, 120, 360, 90, 330, 26); g.closePath(); g.fillStyle = "#d9b476"; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  g.beginPath(); g.moveTo(230, 160); g.bezierCurveTo(300, 130, 320, 210, 290, 270); g.bezierCurveTo(270, 340, 190, 350, 180, 290); g.bezierCurveTo(170, 230, 190, 180, 230, 160); g.fillStyle = "#8fae62"; g.fill(); g.stroke();
  g.beginPath(); g.arc(238, 180, 12, 0, 7); g.fillStyle = "#cf3438"; g.fill(); g.lineWidth = 4; g.stroke();
  return tex(c);
});
/** grey London seen through a tall window: clock tower, roofs, river mist */
export const londonView = () => once("london", () => {
  const [c, g] = canvas(600, 1000), gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, "#93a7bd"); gr.addColorStop(1, "#dfe3e2"); g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
  for (const [x, y, s] of [[120, 170, 1.1], [430, 120, 0.9], [300, 330, 0.7]] as const) for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(240,243,245,.75)"; g.beginPath(); g.ellipse(x + (i - 2) * 48 * s, y + (i % 2) * 14, 60 * s, 34 * s, 0, 0, 7); g.fill(); }
  const P = (pts: number[][], f: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = f; g.fill(); g.strokeStyle = "#2c2f44"; g.lineWidth = 7; g.stroke(); };
  P([[0, 820], [90, 820], [90, 760], [200, 760], [200, 830], [420, 830], [420, 780], [600, 780], [600, 1000], [0, 1000]], "#8c94ab");
  P([[330, 1000], [330, 420], [450, 420], [450, 1000]], "#b89f78"); P([[318, 420], [318, 290], [462, 290], [462, 420]], "#c9b088"); P([[322, 290], [350, 200], [430, 200], [458, 290]], "#5f6f74"); P([[365, 200], [390, 90], [415, 200]], "#5f6f74");
  g.beginPath(); g.arc(390, 356, 50, 0, 7); g.fillStyle = "#f7f1dc"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(390, 356); g.lineTo(390, 318); g.moveTo(390, 356); g.lineTo(418, 370); g.stroke();
  for (let i = 0; i < 7; i++) { g.fillStyle = "#6e6048"; g.fillRect(348, 450 + i * 74, 14, 50); g.fillRect(383, 450 + i * 74, 14, 50); g.fillRect(418, 450 + i * 74, 14, 50); }
  return tex(c);
});
export const radial = (stops: [number, string][]) => { const [c, g] = canvas(256, 256), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [a, col] of stops) q.addColorStop(a, col); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return tex(c); };
/** soft beam, bright at the bottom, fading upward */
export const beamTex = () => once("beam", () => { const [c, g] = canvas(64, 256), q = g.createLinearGradient(0, 256, 0, 0); q.addColorStop(0, "rgba(255,248,215,.75)"); q.addColorStop(0.5, "rgba(255,248,215,.3)"); q.addColorStop(1, "rgba(255,248,215,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 256); return tex(c); });
