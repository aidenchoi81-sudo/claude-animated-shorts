// Canvas-drawn pictures: flags, portraits, gauges, wake, floor signs. No real photographs or likenesses.
import * as THREE from "three";
import { tex } from "../postmaster/paint";
import land from "./land.json";

const INK = "#17111f";
type G = CanvasRenderingContext2D;
const cache = new Map<string, THREE.Texture>();
const make = (k: string, w: number, h: number, f: (g: G) => void) => { let t = cache.get(k); if (!t) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!); cache.set(k, (t = tex(c))); } return t; };
const R = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const E = (g: G, x: number, y: number, a: number, b: number, c: string | null, lw = 5) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (c) { g.fillStyle = c; g.fill(); } if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); } };
const P = (g: G, p: number[][], c: string, lw = 5) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = "round"; g.stroke(); } };
const jack = (g: G, x: number, y: number, w: number, h: number) => {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); R(g, x, y, w, h, "#1f3a7a"); const L = (a: number, b: number, c: number, d: number, lw: number, col: string) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x + a * w, y + b * h); g.lineTo(x + c * w, y + d * h); g.stroke(); };
  for (const [lw, c] of [[0.2, "#f7f3ea"], [0.075, "#cf2f35"]] as const) { L(0, 0, 1, 1, lw * h, c); L(1, 0, 0, 1, lw * h, c); } for (const [lw, c] of [[0.34, "#f7f3ea"], [0.2, "#cf2f35"]] as const) { L(0.5, 0, 0.5, 1, lw * h, c); L(0, 0.5, 1, 0.5, lw * h, c); } g.restore();
};
const star = (g: G, x: number, y: number, r: number, n = 5) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - 1.57, q = i % 2 ? r * 0.45 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); g.fillStyle = "#f7f3ea"; g.fill(); };

export const art = {
  flag: (kind: "dutch" | "japan" | "british" | "american" | "australian") => make("flag" + kind, 480, 300, (g) => {
    if (kind === "dutch") { R(g, 0, 0, 480, 100, "#c8323a"); R(g, 0, 100, 480, 100, "#f7f3ea"); R(g, 0, 200, 480, 100, "#25489a"); }
    if (kind === "japan") { R(g, 0, 0, 480, 300, "#f7f3ea"); E(g, 240, 150, 88, 88, "#d0282e", 0); }
    if (kind === "british") { R(g, 0, 0, 480, 300, "#f7f3ea"); R(g, 210, 0, 60, 300, "#cf2f35"); R(g, 0, 120, 480, 60, "#cf2f35"); jack(g, 0, 0, 210, 120); }
    if (kind === "american") { for (let i = 0; i < 13; i++) R(g, 0, i * 23.1, 480, 23.2, i % 2 ? "#f7f3ea" : "#c8323a"); R(g, 0, 0, 205, 162, "#25386f"); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) star(g, 24 + j * 39, 24 + i * 38, 13); }
    if (kind === "australian") { R(g, 0, 0, 480, 300, "#1f3a7a"); jack(g, 0, 0, 240, 150); star(g, 120, 222, 42, 7); for (const [x, y, r] of [[360, 250, 22], [360, 60, 22], [300, 140, 20], [420, 120, 20], [385, 170, 11]] as const) star(g, x, y, r, 7); }
    g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(0, 0, 480, 300);
  }),
  wake: () => make("wake", 512, 256, (g) => { // bow at the right edge, foam running left
    for (const s of [-1, 1]) { const q = g.createLinearGradient(500, 0, 0, 0); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(0.55, "rgba(255,255,255,.5)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(505, 128); for (let i = 0; i <= 40; i++) g.lineTo(505 - i * 12.6, 128 + s * (i * 2.6 + 4 + 3 * Math.sin(i * 1.7))); for (let i = 40; i >= 0; i--) g.lineTo(505 - i * 12.6, 128 + s * (i * 2.05 + (i < 12 ? 0 : 2 * Math.sin(i * 2.3)))); g.fill(); }
    const q = g.createLinearGradient(250, 0, 0, 0); q.addColorStop(0, "rgba(255,255,255,.75)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(260, 110); for (let i = 0; i <= 26; i++) g.lineTo(260 - i * 10, 112 - 6 * Math.sin(i * 1.9) - i * 0.5); for (let i = 26; i >= 0; i--) g.lineTo(260 - i * 10, 144 + 6 * Math.sin(i * 2.3) + i * 0.5); g.fill();
  }),
  /** wall chart from Java to Australia */
  wallmap: () => make("wallmap", 1000, 600, (g) => { R(g, 0, 0, 1000, 600, "#cfe3d8"); g.strokeStyle = "rgba(40,80,110,.3)"; g.lineWidth = 3; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * 100, 0); g.lineTo(i * 100, 600); g.moveTo(0, i * 75); g.lineTo(1000, i * 75); g.stroke(); } for (const l of land as { n: string; p: number[] }[]) { const q: number[][] = []; for (let i = 0; i < l.p.length; i += 2) q.push([(l.p[i] - 95) * 21.7, (7 - l.p[i + 1]) * 21.7]); P(g, q, l.n === "java" ? "#e07a4a" : l.n === "australia" ? "#d9b476" : "#8fae62", 4); } g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(0, 0, 1000, 600); }),
  gauge: () => make("gauge", 128, 128, (g) => { R(g, 0, 0, 128, 128, "#f7f3ea"); for (let i = 0; i < 9; i++) { const a = 2.4 + i * 0.56; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(64 + 44 * Math.cos(a), 64 + 44 * Math.sin(a)); g.lineTo(64 + 56 * Math.cos(a), 64 + 56 * Math.sin(a)); g.stroke(); } g.strokeStyle = "#c8323a"; g.lineWidth = 8; g.beginPath(); g.moveTo(64, 64); g.lineTo(94, 34); g.stroke(); E(g, 64, 64, 8, 8, INK, 0); }),
  /** the pictures in the wardroom: simple cartoon figures, not likenesses */
  portrait: (kind: "queen" | "king" | "star") => make("por" + kind, 400, 520, (g) => {
    const bg = { queen: "#7f3a4a", king: "#3a5a6b", star: "#e8b0b8" }[kind], q = g.createRadialGradient(200, 200, 30, 200, 260, 330); q.addColorStop(0, "#ffffff66"); q.addColorStop(1, "#00000033"); R(g, 0, 0, 400, 520, bg); g.fillStyle = q; g.fillRect(0, 0, 400, 520);
    const eyes = (y: number, d: number) => { for (const s of [-1, 1]) E(g, 200 + s * d, y, 8, 11, INK, 0); };
    if (kind === "queen") { P(g, [[70, 520], [100, 380], [200, 340], [300, 380], [330, 520]], "#f0e9da", 8); P(g, [[180, 345], [220, 345], [330, 480], [290, 520]], "#e88f3a", 6); E(g, 200, 190, 110, 105, "#cfcac4", 8); E(g, 200, 225, 82, 98, "#ffdcc0", 8); for (const x of [-52, 0, 52]) P(g, [[200 + x - 22, 118], [200 + x, 58 + Math.abs(x) * 0.3], [200 + x + 22, 118]], "#f2c94a", 5); R(g, 128, 112, 144, 14, "#f2c94a"); eyes(222, 30); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(200, 255, 20, 0.5, 2.64); g.stroke(); for (let i = -4; i <= 4; i++) E(g, 200 + i * 20, 348 + 14 * Math.cos(i * 0.5), 9, 9, "#ffffff", 4); }
    if (kind === "king") { P(g, [[60, 520], [90, 380], [200, 330], [310, 380], [340, 520]], "#25386f", 8); for (let i = 0; i < 4; i++) E(g, 200, 390 + i * 34, 8, 8, "#f2c94a", 4); for (const s of [-1, 1]) P(g, [[200 + s * 80, 375], [200 + s * 135, 385], [200 + s * 140, 412], [200 + s * 78, 396]], "#f2c94a", 5); P(g, [[110, 400], [140, 390], [150, 430], [118, 440]], "#c8323a", 4); E(g, 200, 215, 88, 108, "#f7d2ae", 8); P(g, [[108, 190], [122, 112], [200, 92], [280, 112], [292, 190], [262, 148], [150, 146]], "#6b4a30", 7); eyes(220, 32); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(178, 270); g.lineTo(222, 270); g.stroke(); }
    if (kind === "star") { E(g, 200, 250, 150, 185, "#b8482a", 8); E(g, 100, 330, 52, 120, "#c8552f", 6); E(g, 300, 330, 52, 120, "#c8552f", 6); P(g, [[120, 520], [135, 420], [200, 385], [265, 420], [280, 520]], "#2f8a78", 8); E(g, 200, 235, 84, 104, "#ffdcc0", 8); P(g, [[112, 215], [130, 110], [215, 85], [285, 130], [292, 215], [250, 145], [190, 142]], "#c8552f", 6); for (const s of [-1, 1]) { E(g, 200 + s * 33, 232, 9, 12, INK, 0); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(200 + s * 40, 224); g.lineTo(200 + s * 56, 214); g.stroke(); } P(g, [[176, 280], [200, 272], [224, 280], [200, 304]], "#d0282e", 5); E(g, 236, 268, 4, 4, INK, 0); }
    g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(0, 0, 400, 520);
  }),
};
