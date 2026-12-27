// Canvas2D painted textures for the street: shopfronts, brick facades, signs. Each returns albedo + painted light.
import * as THREE from "three";

export const seeded = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return (s % 100000) / 100000; };
const INK = "#0a0a12";
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
export const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, lw = 4) => { g.fillStyle = fill; g.fillRect(x, y, w, h); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.strokeRect(x, y, w, h); } };
const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, lw = 3) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); } };

export type Shop = "noodles" | "books" | "bakery" | "flowers" | "laundry";
export const SHOP: Record<Shop, { name: string; frame: string; sign: string; ink: string; awn: [string, string] | null; glow: string; wall: [string, string] }> = {
  noodles: { name: "NOODLES", frame: "#7c2f35", sign: "#c23a35", ink: "#ffe9b0", awn: null, glow: "#ff9a45", wall: ["#ffd98c", "#e08a3e"] },
  books: { name: "OLD BOOKS", frame: "#24544f", sign: "#1f5a54", ink: "#f7e2a8", awn: ["#2f7a6f", "#e9e2cc"], glow: "#ffb860", wall: ["#ffe2a4", "#d99a55"] },
  bakery: { name: "BAKERY", frame: "#6b4a34", sign: "#8a5a38", ink: "#fff0cc", awn: ["#c8504a", "#f0e4d0"], glow: "#ffc06a", wall: ["#ffe9b8", "#edab5c"] },
  flowers: { name: "FLOWERS", frame: "#5a3f73", sign: "#6a4590", ink: "#ffe0f0", awn: ["#8a5ab8", "#efe2f2"], glow: "#ffa58c", wall: ["#ffe6c8", "#e59a86"] },
  laundry: { name: "LAUNDRY", frame: "#2c4a7c", sign: "#2b62a8", ink: "#eaffff", awn: null, glow: "#7fe0e0", wall: ["#e4fff6", "#86d2d0"] },
};

/** shopfront 7 x 3.7 m: door on one side, a big lit window with goods */
export const shopfront = (kind: Shop, seed: number) => {
  const S = SHOP[kind], r = seeded(seed * 97 + 5), w = 1400, h = 740;
  const [a, ga] = canvas(w, h), [e, ge] = canvas(w, h);
  box(ga, 0, 0, w, h, S.frame, 0);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, w, h);
  const panes: [number, number, number, number][] = [[60, 90, 880, 480], [1020, 90, 280, 610]];
  for (const [x, y, pw, ph] of panes) { ga.fillStyle = "#000"; ga.fillRect(x, y, pw, ph); }
  // kick panels under the window
  for (let i = 0; i < 4; i++) box(ga, 70 + i * 218, 610, 205, 100, S.sign, 5);
  const G = (x: number, y: number, pw: number, ph: number, fn: () => void) => {
    ge.save(); ge.beginPath(); ge.rect(x, y, pw, ph); ge.clip();
    const gr = ge.createLinearGradient(0, y, 0, y + ph); gr.addColorStop(0, S.wall[0]); gr.addColorStop(1, S.wall[1]); ge.fillStyle = gr; ge.fillRect(x, y, pw, ph);
    fn(); ge.restore();
  };
  const pick = (c: string[]) => c[Math.floor(r() * c.length) % c.length];
  G(60, 90, 880, 480, () => {
    if (kind === "books") for (let row = 0; row < 4; row++) {
      const y = 100 + row * 122;
      for (let x = 66; x < 930;) { const bw = 13 + r() * 17, bh = 70 + r() * 34; box(ge, x, y + 108 - bh, bw, bh, pick(["#b8433c", "#2f6d8a", "#d99a3a", "#4c7a4a", "#75508a", "#e4d3a4", "#a85a3a"]), 2.5); x += bw + (r() < 0.08 ? 26 : 1); }
      box(ge, 55, y + 108, 900, 14, "#8a5630", 3);
    }
    if (kind === "bakery") for (let row = 0; row < 3; row++) {
      const y = 200 + row * 150;
      for (let x = 100; x < 920; x += 82 + r() * 16) { const t = r(); if (t < 0.4) { blob(ge, x, y - 22, 36, 23, "#c9813c"); for (let k = -1; k < 2; k++) { ge.beginPath(); ge.moveTo(x + k * 16 - 5, y - 34); ge.lineTo(x + k * 16 + 5, y - 16); ge.strokeStyle = "#f3d194"; ge.lineWidth = 5; ge.stroke(); } } else if (t < 0.7) { blob(ge, x, y - 26, 27, 27, "#d99a52"); blob(ge, x, y - 26, 9, 9, S.wall[1]); } else { box(ge, x - 26, y - 38, 52, 38, "#f6dcd8", 3); blob(ge, x, y - 46, 9, 9, "#d8433c", 3); } }
      box(ge, 55, y, 900, 15, "#9a6236", 3);
    }
    if (kind === "flowers") for (let row = 0; row < 3; row++) {
      const y = 230 + row * 150;
      for (let x = 90; x < 930; x += 74) { const c = pick(["#e2477a", "#f2b33a", "#8a5ad0", "#f07a4a", "#fff2ee"]); for (let k = 0; k < 6; k++) blob(ge, x + (r() - 0.5) * 58, y - 74 + (r() - 0.5) * 38, 15, 15, k < 2 ? "#3f8a52" : c, 2.5); box(ge, x - 20, y - 48, 40, 48, pick(["#b5653f", "#5a7a9a", "#c98a5a"]), 3); }
      box(ge, 55, y, 900, 13, "#8a5a48", 3);
    }
    if (kind === "laundry") for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = 72 + i * 146, y = 210 + j * 178; box(ge, x, y, 136, 170, "#f4fbfb", 4); box(ge, x, y, 136, 32, "#bfe0e4", 3); blob(ge, x + 68, y + 100, 50, 50, "#9fb7c4", 4); blob(ge, x + 68, y + 100, 36, 36, pick(["#4a8ac0", "#7a5ab0", "#d0607a", "#3a9a90"]), 3); }
    if (kind === "noodles") {
      for (let i = 0; i < 5; i++) { const x = 140 + i * 178; ge.fillStyle = INK; ge.fillRect(x - 2, 90, 4, 40); blob(ge, x, 170, 45, 54, "#e8432f", 4); box(ge, x - 20, 112, 40, 10, "#3a2024", 2); box(ge, x - 20, 220, 40, 10, "#3a2024", 2); blob(ge, x, 170, 14, 50, "rgba(255,190,90,.65)", 0); }
      for (let i = 0; i < 4; i++) { const x = 180 + i * 205; blob(ge, x, 455, 62, 90, pick(["#39406a", "#5a3a52", "#2f5a5a"]), 5); blob(ge, x, 345, 48, 45, pick(["#ffe2c2", "#e9b98a", "#c99067"]), 5); blob(ge, x, 326, 49, 31, "#3a2a28", 4); }
      box(ge, 55, 470, 900, 110, "#8a4a2c", 5); for (let i = 0; i < 6; i++) blob(ge, 130 + i * 145, 464, 34, 14, "#f5efe0", 3);
    }
  });
  G(1020, 90, 280, 610, () => { box(ge, 1040, 420, 240, 14, "#7a4a2c", 3); blob(ge, 1160, 300, 54, 54, "rgba(255,255,255,.35)", 0); });
  // window bars and door over both layers
  for (const g of [ga, ge]) {
    const f = g === ga ? S.frame : "#000";
    g.fillStyle = f; g.fillRect(346, 90, 16, 480); g.fillRect(640, 90, 16, 480); g.fillRect(60, 176, 880, 12); g.fillRect(1020, 176, 280, 14); g.fillRect(1020, 560, 280, 140); g.fillRect(1020, 190, 22, 510); g.fillRect(1278, 190, 22, 510);
  }
  ga.strokeStyle = INK; ga.lineWidth = 6;
  for (const [x, y, pw, ph] of panes) { ga.strokeRect(x, y, pw, ph); ge.strokeStyle = "#000"; ge.lineWidth = 6; ge.strokeRect(x, y, pw, ph); }
  box(ga, 1050, 590, 220, 90, S.sign, 5); ga.fillStyle = "#e8c45a"; ga.fillRect(1046, 440, 10, 70); ge.fillStyle = "#6a5520"; ge.fillRect(1046, 440, 10, 70);
  // glass sheen
  ge.globalCompositeOperation = "lighter"; ge.fillStyle = "rgba(120,150,255,.10)";
  for (const x of [190, 720]) { ge.beginPath(); ge.moveTo(x, 90); ge.lineTo(x + 90, 90); ge.lineTo(x - 70, 570); ge.lineTo(x - 160, 570); ge.fill(); }
  return { map: tex(a), emap: tex(e) };
};

export const BRICKS = ["#8a4a44", "#6d5a6e", "#94664a", "#4f6076", "#7c4c5c"];
/** upper floors, 7 m wide, `floors` x 3.2 m high; window centres are shared with the 3D sills in street.ts */
export const WIN_X = [1.35, 3.5, 5.65];
export const facade = (col: string, floors: number, seed: number) => {
  const r = seeded(seed * 131 + 7), k = 110, w = 7 * k, fh = 3.2 * k, h = Math.round(floors * fh);
  const [a, ga] = canvas(w, h), [e, ge] = canvas(w, h);
  ga.fillStyle = col; ga.fillRect(0, 0, w, h); ge.fillStyle = "#000"; ge.fillRect(0, 0, w, h);
  for (let y = 0, i = 0; y < h; y += 14, i++) for (let x = -(i % 2) * 17; x < w; x += 34) { const t = r(); ga.fillStyle = t < 0.18 ? "rgba(0,0,0,.16)" : t < 0.3 ? "rgba(255,255,255,.09)" : "rgba(0,0,0,.02)"; ga.fillRect(x + 1, y + 1, 32, 12); }
  ga.strokeStyle = "rgba(15,10,25,.28)"; ga.lineWidth = 1.5;
  for (let y = 0; y < h; y += 14) { ga.beginPath(); ga.moveTo(0, y); ga.lineTo(w, y); ga.stroke(); }
  for (let j = 0; j < floors; j++) for (const wx of WIN_X) {
    const x = wx * k - 58, y = j * fh + 82, ww = 116, wh = 190, on = r() < 0.42;
    box(ga, x - 13, y - 26, ww + 26, 24, "#b9b0ae", 4); box(ga, x, y, ww, wh, on ? "#000000" : "#26335e", 5);
    if (on) {
      const c = r() < 0.75 ? ["#ffd27a", "#f0913f"] : ["#bfe6ff", "#6ea6e0"], gr = ge.createLinearGradient(0, y, 0, y + wh); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      ge.fillStyle = gr; ge.fillRect(x, y, ww, wh);
      ge.fillStyle = "rgba(150,60,40,.55)"; const cw = 18 + r() * 24; ge.fillRect(x, y, cw, wh); ge.fillRect(x + ww - cw, y, cw, wh);
      if (r() < 0.4) { ge.fillStyle = "#3a2430"; ge.beginPath(); ge.ellipse(x + 58, y + 122, 20, 20, 0, 0, 7); ge.fill(); ge.fillRect(x + 34, y + 144, 48, wh - 144); }
    } else { ga.fillStyle = "rgba(130,160,255,.28)"; ga.beginPath(); ga.moveTo(x + 20, y); ga.lineTo(x + 56, y); ga.lineTo(x + 20, y + 120); ga.lineTo(x, y + 120); ga.lineTo(x, y + 60); ga.fill(); }
    for (const g of [ga, ge]) { g.fillStyle = g === ga ? "#d8d2cc" : "#000"; g.fillRect(x, y + wh / 2 - 5, ww, 10); g.fillRect(x + ww / 2 - 4, y, 8, wh); }
    ga.strokeStyle = INK; ga.lineWidth = 5; ga.strokeRect(x, y, ww, wh);
  }
  return { map: tex(a), emap: tex(e) };
};

/** distant tower with a grid of small lit windows */
export const tower = (seed: number) => {
  const r = seeded(seed * 17 + 3), [a, ga] = canvas(256, 768), [e, ge] = canvas(256, 768);
  ga.fillStyle = ["#3a4678", "#4a4478", "#34507c"][seed % 3]; ga.fillRect(0, 0, 256, 768); ge.fillStyle = "#000"; ge.fillRect(0, 0, 256, 768);
  for (let y = 16; y < 750; y += 30) for (let x = 14; x < 236; x += 29) { ga.fillStyle = "#232c58"; ga.fillRect(x, y, 17, 18); if (r() < 0.4) { ge.fillStyle = r() < 0.7 ? "#ffc873" : "#a8dcff"; ge.fillRect(x, y, 17, 18); } }
  return { map: tex(a), emap: tex(e) };
};

export const signTex = (kind: Shop) => {
  const S = SHOP[kind], [a, ga] = canvas(1200, 170), [e, ge] = canvas(1200, 170);
  box(ga, 0, 0, 1200, 170, S.sign, 0); ga.strokeStyle = S.ink; ga.lineWidth = 6; ga.strokeRect(16, 16, 1168, 138);
  ge.fillStyle = "#000"; ge.fillRect(0, 0, 1200, 170);
  for (const [g, c] of [[ga, S.ink], [ge, S.ink]] as const) { g.font = "900 112px 'Liberation Serif', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c; try { (g as unknown as { letterSpacing: string }).letterSpacing = "18px"; } catch { /* optional */ } g.fillText(S.name, 608, 92); }
  return { map: tex(a), emap: tex(e) };
};

export const radial = (stops: [number, string][]) => {
  const [c, g] = canvas(256, 256), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, s] of stops) gr.addColorStop(o, s);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return tex(c);
};
