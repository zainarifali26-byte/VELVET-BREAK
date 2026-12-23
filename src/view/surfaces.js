// Painted surfaces with real relief: every one is a colour canvas plus a height canvas that becomes a normal map.
import * as THREE from "three";
import { canvas, tex, seeded, shade } from "./paint.js";

const relief = new Map(); // relief does not depend on the city, so it is painted once
const keep = (key, make) => { if (!relief.has(key)) relief.set(key, make()); return relief.get(key); };

/** Turns a grey height canvas into a normal map that tiles. */
export function normalFrom(c, k = 2) {
  const w = c.width, h = c.height, src = c.getContext("2d").getImageData(0, 0, w, h).data, out = canvas(w, h), g = out.getContext("2d"), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w, dn = ((y + 1) % h) * w, row = y * w;
    for (let x = 0; x < w; x++) {
      const nx = ((src[(row + ((x + w - 1) % w)) * 4] - src[(row + ((x + 1) % w)) * 4]) / 255) * k, ny = ((src[(dn + x) * 4] - src[(up + x) * 4]) / 255) * k;
      const l = 1 / Math.hypot(nx, ny, 1), i = (row + x) * 4;
      d[i] = (nx * l * 0.5 + 0.5) * 255; d[i + 1] = (ny * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const t = tex(out, { srgb: false }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const grey = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
const speckle = (g, w, h, r, n, a) => { for (let i = 0; i < n; i++) { g.globalAlpha = r() * a; g.fillStyle = r() < 0.5 ? "#000" : "#fff"; const s = 0.6 + r() * 1.8; g.fillRect(r() * w, r() * h, s, s); } g.globalAlpha = 1; };
/** Soft clouds that tile; used for wear, plaster and marble. */
const clouds = (g, w, h, r, n, a, colors) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = (0.05 + r() * 0.18) * w, c = colors[(r() * colors.length) | 0]; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox < -q || x + ox > w + q || y + oy < -q || y + oy > h + q) continue; const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); gr.addColorStop(0, c); gr.addColorStop(1, `${c}00`); g.globalAlpha = a * (0.4 + r() * 0.6); g.fillStyle = gr; g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q); } } g.globalAlpha = 1; };

// ---------- walls
/** Running-bond brickwork: 8 bricks x 16 courses, 1.84 m x 1.2 m. */
export function bricks(hex, mortar, size) {
  const W = size, H = size * 0.65 | 0, nx = 8, ny = 16, bw = W / nx, bh = H / ny, gap = Math.max(2, size / 190);
  const each = (f, seed) => { const r = seeded(seed); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i * bw + (j % 2) * bw * 0.5, q = [r(), r(), r()]; for (const ox of x + bw > W ? [0, -W] : [0]) f(x + ox + gap / 2, j * bh + gap / 2, bw - gap, bh - gap, q); } };
  const c = canvas(W, H), g = c.getContext("2d"), r = seeded(14); g.fillStyle = shade(mortar, 0.16); g.fillRect(0, 0, W, H); speckle(g, W, H, r, 5000, 0.2);
  each((x, y, w, h, [a, b, k]) => { g.fillStyle = shade(hex, k < 0.12 ? -0.42 : (a - 0.55) * 0.42); g.beginPath(); g.roundRect(x, y, w, h, gap * 0.8); g.fill(); const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, "#00000000"); q.addColorStop(0.3 + a * 0.4, b < 0.5 ? "#1a0f0a40" : "#e9c3a02e"); q.addColorStop(1, "#00000022"); g.fillStyle = q; g.fill(); g.globalAlpha = 1; }, 4);
  clouds(g, W, H, r, 16, 0.22, ["#1a0f0b", "#d9b79a"]); speckle(g, W, H, r, 9000, 0.16);
  const normal = keep(`brick${size}`, () => { const n = canvas(W, H), q = n.getContext("2d"), z = seeded(31); q.fillStyle = grey(70); q.fillRect(0, 0, W, H); speckle(q, W, H, z, 6000, 0.12); each((x, y, w, h, [a]) => { q.fillStyle = grey(168 + a * 40); q.beginPath(); q.roundRect(x, y, w, h, gap); q.fill(); q.strokeStyle = grey(130); q.lineWidth = 1.4; q.stroke(); }, 4); speckle(q, W, H, z, 15000, 0.16); return normalFrom(n, 2.6); });
  return { map: tex(c), normal, size: [1.84, 1.2] };
}
/** Wallpaper with a woven gold lattice, 0.9 m square. */
export function wallpaper(hex, gold, size) {
  const S = size / 2, c = canvas(S, S), g = c.getContext("2d"), r = seeded(6); g.fillStyle = hex; g.fillRect(0, 0, S, S); clouds(g, S, S, r, 10, 0.16, [shade(hex, -0.5), shade(hex, 0.14)]);
  const motif = (q, line, fill) => { const n = 3, u = S / n; for (let y = -1; y <= n * 2; y++) for (let x = -1; x <= n; x++) { const cx = x * u + (y % 2 ? u / 2 : 0) + u / 2, cy = y * (u / 2); q.save(); q.translate(cx, cy); line(q); q.beginPath(); q.moveTo(0, -u / 2); q.bezierCurveTo(u * 0.1, -u * 0.22, u / 2, -u * 0.2, u / 2, 0); q.bezierCurveTo(u / 2, u * 0.2, u * 0.1, u * 0.22, 0, u / 2); q.stroke(); q.beginPath(); q.moveTo(0, -u / 2); q.bezierCurveTo(-u * 0.1, -u * 0.22, -u / 2, -u * 0.2, -u / 2, 0); q.bezierCurveTo(-u / 2, u * 0.2, -u * 0.1, u * 0.22, 0, u / 2); q.stroke(); fill(q); for (let k = 0; k < 8; k++) { q.rotate(Math.PI / 4); q.beginPath(); q.ellipse(0, -u * 0.13, u * 0.032, u * 0.085, 0, 0, 7); q.fill(); } q.beginPath(); q.arc(0, 0, u * 0.03, 0, 7); q.fill(); q.restore(); } };
  g.globalAlpha = 0.34; motif(g, (q) => { q.strokeStyle = gold; q.lineWidth = S / 230; }, (q) => { q.fillStyle = gold; }); g.globalAlpha = 1;
  const normal = keep(`paper${size}`, () => { const n = canvas(S, S), q = n.getContext("2d"); q.fillStyle = grey(110); q.fillRect(0, 0, S, S); motif(q, (z) => { z.strokeStyle = grey(170); z.lineWidth = S / 160; }, (z) => { z.fillStyle = grey(165); }); speckle(q, S, S, seeded(2), 9000, 0.1); return normalFrom(n, 1.3); });
  return { map: tex(c), normal, size: [0.9, 0.9] };
}
/** Three raised wood panels, 2.1 m x 0.95 m. */
export function wainscot(hex, size) {
  const W = size, H = size * 0.45 | 0, c0 = canvas(W, H), g = c0.getContext("2d"), n = 3, u = W / n;
  g.imageSmoothingQuality = "high"; g.drawImage(veneer(hex, W >> 1, H >> 1, 21, true).image, 0, 0, W, H); const map = tex(c0);
  const frames = (f) => { for (let i = 0; i < n; i++) f(i * u + u * 0.1, H * 0.13, u * 0.8, H * 0.68); };
  frames((x, y, w, h) => { const e = u * 0.045; g.globalAlpha = 0.5; g.strokeStyle = "#000"; g.lineWidth = e * 0.6; g.strokeRect(x, y, w, h); g.globalAlpha = 0.22; g.lineWidth = e * 0.9; g.strokeRect(x + e, y + e, w - 2 * e, h - 2 * e); g.globalAlpha = 1; });
  const normal = keep(`wains${size}`, () => { const c = canvas(W, H), q = c.getContext("2d"); q.fillStyle = grey(205); q.fillRect(0, 0, W, H); frames((x, y, w, h) => { const e = u * 0.075, m = 12; for (let i = 0; i <= m; i++) { const t = i / m, o = e * t; q.fillStyle = grey(t < 0.3 ? 205 - 150 * (t / 0.3) : 55 + 135 * ((t - 0.3) / 0.7)); q.fillRect(x + o, y + o, w - 2 * o, h - 2 * o); } }); return normalFrom(c, 5); });
  return { map, normal, size: [2.1, 0.95] };
}
// ---------- wood: growth rings, long fibres and open pores, worked out per pixel
const tables = new Map(), noiseTable = (seed) => { if (!tables.has(seed)) { const r = seeded(seed), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); tables.set(seed, t); } return tables.get(seed); };
const noise2 = (seed) => { const t = noiseTable(seed); return (x, y, wx = 256, wy = 256) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = xi % wx, b = (a + 1) % wx, c = (yi % wy) << 8, e = ((yi + 1) % wy) << 8, p = t[c + a], q = t[e + a]; return (p + (t[c + b] - p) * u) * (1 - v) + (q + (t[e + b] - q) * u) * v; }; };
export function veneer(hex, w = 1024, h = 256, seed = 1, upright = false) {
  const c = canvas(w, h), g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data, N = noise2(seed * 71 + 5), base = new THREE.Color(hex).convertLinearToSRGB(), L = upright ? h : w, S = upright ? w : h, nl = Math.min(6, Math.max(2, Math.round((L / 1024) * 6))), ns = Math.max(4, Math.round((S / 256) * 10));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (upright ? y : x) / L, b = (upright ? x : y) / S, warp = N(a * nl, b * ns * 0.4, nl, 256) * 1.35, ring = 0.5 + 0.5 * Math.sin((b * ns * 0.9 + warp) * 6.283), fibre = N(a * nl * 6, b * S * 0.42 + 90, nl * 6, 256), fine = N(a * nl * 22 + 7, b * S * 0.9, nl * 22, 256), pore = fine > 0.8 && fibre > 0.45 ? (fine - 0.8) * 1.7 : 0;
    const k = 0.8 + Math.pow(ring, 1.6) * 0.17 + (fibre - 0.5) * 0.3 - pore, i = (y * w + x) * 4; d[i] = base.r * 255 * k; d[i + 1] = base.g * 255 * (k * 0.98); d[i + 2] = base.b * 255 * (k * 0.94); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// ---------- floors
/** Polished marble squares, 4 x 4 tiles of 0.6 m. */
export function marbleFloor(a, b, size) {
  const c = canvas(size, size), g = c.getContext("2d"), r = seeded(19), n = 4, u = size / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const hex = (x + y) % 2 ? a : b; g.save(); g.beginPath(); g.rect(x * u, y * u, u, u); g.clip(); g.translate(x * u, y * u); g.fillStyle = shade(hex, (r() - 0.6) * 0.1); g.fillRect(0, 0, u, u); clouds(g, u, u, r, 7, 0.24, [shade(hex, -0.35), shade(hex, 0.3)]);
      for (let k = 0; k < 5; k++) { let px = r() * u, py = r() * u, an = r() * 6.28; g.strokeStyle = shade(hex, r() < 0.5 ? 0.45 : -0.45); g.globalAlpha = 0.12 + r() * 0.3; g.lineWidth = 0.6 + r() * 1.8; g.beginPath(); g.moveTo(px, py); for (let q = 0; q < 12; q++) { an += (r() - 0.5) * 1.1; px += Math.cos(an) * u * 0.1; py += Math.sin(an) * u * 0.1; g.lineTo(px, py); } g.stroke(); } g.globalAlpha = 1; g.restore(); }
  g.fillStyle = "rgba(14,10,8,.6)"; for (let i = 0; i < n; i++) { g.fillRect(i * u - 1, 0, 2.4, size); g.fillRect(0, i * u - 1, size, 2.4); }
  return { map: tex(c), size: [2.4, 2.4] };
}
/** Oiled boards, 2.4 m x 1.2 m, eight boards wide. */
export function boards(hex, size) {
  const W = size, H = size / 2, c = canvas(W, H), g = c.getContext("2d"), r = seeded(12), n = 8, u = H / n, src = [veneer(hex, 512, 128, 8), veneer(shade(hex, -0.16), 512, 128, 15), veneer(shade(hex, 0.07), 512, 128, 27)].map((t) => t.image);
  for (let j = 0; j < n; j++) { const cut = ((j * 0.37) % 1) * W; for (const [x, w] of [[cut - W, W * 0.55], [cut - W * 0.45, W * 0.45], [cut, W * 0.55], [cut + W * 0.55, W * 0.45]]) { const s = src[(r() * 3) | 0]; g.drawImage(s, r() * 100, r() * 80, 400, 40, x, j * u, w, u); g.fillStyle = "rgba(10,5,2,.7)"; g.fillRect(x, j * u, 1.6, u); } g.fillStyle = "rgba(10,5,2,.72)"; g.fillRect(0, j * u, W, 1.8); g.fillStyle = "rgba(255,235,205,.07)"; g.fillRect(0, j * u + 2, W, 1.2); }
  return { map: tex(c), size: [2.4, 1.2] };
}
// ---------- leather
export const leatherGrain = () => keep("leather", () => { const S = 256, c = canvas(S, S), g = c.getContext("2d"), N = noise2(44), im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = N(x / 4, y / 4, 64, 64), b = N(x / 9 + 3, y / 9, 256, 256), v = 90 + Math.abs(a - 0.5) * 260 + b * 30, i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return normalFrom(c, 1.1); });
/** Deep buttons in diamonds, as on an old club sofa. */
export const tufts = () => keep("tufts", () => { const W = 512, H = 192, c = canvas(W, H), g = c.getContext("2d"), im = g.createImageData(W, H), u = 64; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (x / u + y / u) % 1, q = (((x / u - y / u) % 1) + 1) % 1, a = Math.sin(p * Math.PI), b = Math.sin(q * Math.PI), v = 40 + 200 * Math.pow(a * b, 0.42), i = (y * W + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return normalFrom(c, 7); });

// ---------- light painted onto a wall or floor (warm pools, neon spill, darker corners)
/** spots: [u, v from top, radius u, radius v, colour, strength] */
export function bake(spots, w = 256, h = 128, ambient = "#1a1512") {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = ambient; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
  for (const [u, v, ru, rv, col, k] of spots) { g.save(); g.translate(u * w, v * h); g.scale(ru * w, rv * h); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 8; i++) { const t = i / 8, a = Math.pow(1 - t, 2) * (1 + t) * k; q.addColorStop(t, col + Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0")); } g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
  g.globalCompositeOperation = "multiply"; const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, "#555"); lg.addColorStop(0.09, "#fff"); lg.addColorStop(0.91, "#fff"); lg.addColorStop(1, "#555"); g.fillStyle = lg; g.fillRect(0, 0, w, h); const tg = g.createLinearGradient(0, 0, 0, h); tg.addColorStop(0, "#666"); tg.addColorStop(0.12, "#fff"); tg.addColorStop(0.86, "#fff"); tg.addColorStop(1, "#777"); g.fillStyle = tg; g.fillRect(0, 0, w, h);
  const t = tex(c); t.channel = 1; return t;
}
