// Every texture in the game is painted in code: balls, cloth, wood, floors, walls, city skylines and neon.
import * as THREE from "three";
export const seeded = (s) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
let ANISO = 4; export const setAniso = (n) => { ANISO = n; };
const tex = (c, { repeat, srgb = true } = {}) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; };
const shade = (hex, k) => { const c = new THREE.Color(hex); if (k >= 0) c.lerp(new THREE.Color("#fff"), k); else c.lerp(new THREE.Color("#000"), -k); return `#${c.getHexString()}`; };

// ---------- balls
const COL = { 1: "#f3b512", 2: "#1746b8", 3: "#d2202b", 4: "#5a2a94", 5: "#ef6a17", 6: "#0c7a48", 7: "#8a1f24", 8: "#111214" };
export const BALL_SETS = {
  classic: { name: "Classic", base: "#f6efdd", cols: COL }, 
  arctic: { name: "Arctic", base: "#eef6fb", cols: { 1: "#ffd75e", 2: "#2f7fe0", 3: "#ff5d73", 4: "#7d6bf0", 5: "#ff9a4d", 6: "#27b49a", 7: "#a8456b", 8: "#1b2430" } },
  noir: { name: "Noir", base: "#d9d4c7", cols: { 1: "#c79a35", 2: "#27406f", 3: "#8e2430", 4: "#43305f", 5: "#a85a24", 6: "#2a5b45", 7: "#5d2a26", 8: "#0b0b0c" } },
  candy: { name: "Candy", base: "#fff4f8", cols: { 1: "#ffc93c", 2: "#38a3ff", 3: "#ff4f79", 4: "#a867ff", 5: "#ff8a3c", 6: "#2ecc8f", 7: "#e0407f", 8: "#2b1b3d" } },
  marble: { name: "Marble", base: "#efe9df", vein: true, cols: COL }, 
  gold: { name: "Gold Rush", base: "#f7e7bd", ring: "#b8862b", cols: { 1: "#e8b32a", 2: "#1d3d8f", 3: "#b3202c", 4: "#4d2380", 5: "#d95f12", 6: "#0b6a3e", 7: "#7a1a1f", 8: "#0d0d0f" } },
  neon: { name: "Neon", base: "#e8f0ff", glow: true, cols: { 1: "#ffe600", 2: "#00a2ff", 3: "#ff2255", 4: "#a020ff", 5: "#ff7a00", 6: "#00e08a", 7: "#ff2fb3", 8: "#0a0a14" } },
  jade: { name: "Jade", base: "#e4f0e4", vein: true, cols: { 1: "#d9b23c", 2: "#285a9c", 3: "#b7353f", 4: "#5b3b86", 5: "#cf7030", 6: "#18774f", 7: "#7d2d33", 8: "#10201a" } },
};
export function ballTexture(id, set = "classic", size = 512) {
  const S = BALL_SETS[set] ?? BALL_SETS.classic, W = size, H = size / 2, c = canvas(W, H), g = c.getContext("2d"), col = S.cols[id > 8 ? id - 8 : id] ?? S.base;
  g.fillStyle = id === 0 || id > 8 ? S.base : col; g.fillRect(0, 0, W, H);
  if (S.vein) { const r = seeded(id * 91 + 7); g.globalAlpha = 0.16; for (let i = 0; i < 26; i++) { g.strokeStyle = r() < 0.5 ? "#fff" : "#6b5f52"; g.lineWidth = 0.5 + r() * 2.4; g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * W * 0.2; y += (r() - 0.5) * H * 0.3; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  if (id === 0) { for (const [x, y] of [[0.0, 0.5], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5], [1, 0.5]]) { g.fillStyle = "#c62033"; g.beginPath(); g.arc(x * W, y * H, H * 0.04, 0, 7); g.fill(); } g.fillStyle = "#c62033"; g.fillRect(0, 0, W, H * 0.022); g.fillRect(0, H * 0.978, W, H * 0.022); return tex(c); }
  if (id > 8) { g.fillStyle = col; g.fillRect(0, H * 0.24, W, H * 0.52); if (S.ring) { g.fillStyle = S.ring; g.fillRect(0, H * 0.225, W, H * 0.018); g.fillRect(0, H * 0.757, W, H * 0.018); } }
  for (const u of [0.25, 0.75]) { g.fillStyle = S.base; g.beginPath(); g.arc(u * W, H / 2, H * 0.152, 0, 7); g.fill(); if (S.ring) { g.strokeStyle = S.ring; g.lineWidth = H * 0.012; g.stroke(); }
    g.fillStyle = "#15161a"; g.font = `800 ${H * (id > 9 ? 0.19 : 0.22)}px Archivo, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(id, u * W, H * 0.512); if (id === 6 || id === 9) g.fillRect(u * W - H * 0.055, H * 0.602, H * 0.11, H * 0.014); }
  return tex(c);
}
// snooker colours are plain
export function plainBall(hex) { const c = canvas(8, 4), g = c.getContext("2d"); g.fillStyle = hex; g.fillRect(0, 0, 8, 4); return tex(c); }

// ---------- cloth: fine woven wool with a soft worn centre
export function cloth(hex, logo = "", size = 1024) {
  const c = canvas(size, size / 2), g = c.getContext("2d"), r = seeded(5); g.fillStyle = hex; g.fillRect(0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 13; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0);
  g.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { g.strokeStyle = r() < 0.5 ? "#fff" : "#000"; g.lineWidth = 0.6; const x = r() * c.width, y = r() * c.height, a = r() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 5); g.stroke(); } g.globalAlpha = 1;
  g.strokeStyle = shade(hex, 0.28); g.globalAlpha = 0.45; g.lineWidth = 1.6; const X = (x) => ((x + 1.27) / 2.54) * c.width, Y = (z) => ((z + 0.635) / 1.27) * c.height; g.beginPath(); g.moveTo(X(-0.635), 0); g.lineTo(X(-0.635), c.height); g.stroke(); g.fillStyle = shade(hex, 0.5); g.beginPath(); g.arc(X(0.635), Y(0), 3.2, 0, 7); g.fill(); g.beginPath(); g.arc(X(-0.635), Y(0), 2.4, 0, 7); g.fill(); g.globalAlpha = 1;
  if (logo) { g.globalAlpha = 0.13; g.fillStyle = shade(hex, 0.75); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `italic 400 ${c.height * 0.15}px "Instrument Serif", Georgia, serif`; g.fillText(logo, c.width / 2, c.height / 2); g.globalAlpha = 1; }
  return tex(c);
}
export function weave() { const c = canvas(64, 64), g = c.getContext("2d"), im = g.createImageData(64, 64), r = seeded(3); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, a = Math.sin((x + y) * 1.57) * 10 + (r() - 0.5) * 22; im.data[i] = 128 + a; im.data[i + 1] = 128 + Math.sin((x - y) * 1.57) * 10 + (r() - 0.5) * 22; im.data[i + 2] = 245; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return tex(c, { repeat: [40, 20], srgb: false }); }

// ---------- wood with real-looking grain
export function wood(hex, { w = 1024, h = 256, dark = 0.45, seed = 1, repeat, planks = 0 } = {}) {
  const c = canvas(w, h), g = c.getContext("2d"), r = seeded(seed * 37 + 3); g.fillStyle = hex; g.fillRect(0, 0, w, h);
  const strip = (y0, y1, tone) => { g.save(); g.beginPath(); g.rect(0, y0, w, y1 - y0); g.clip(); g.fillStyle = tone; g.fillRect(0, y0, w, y1 - y0); const f1 = 0.004 + r() * 0.004, p = r() * 9, amp = 4 + r() * 9; for (let y = y0 - 20; y < y1 + 20; y += 1.5 + r() * 3.2) { g.strokeStyle = r() < 0.72 ? shade(hex, -dark * (0.4 + r() * 0.6)) : shade(hex, 0.12); g.globalAlpha = 0.1 + r() * 0.24; g.lineWidth = 0.5 + r() * 1.7; g.beginPath(); for (let x = 0; x <= w; x += 16) { const yy = y + Math.sin(x * f1 + p + y * 0.013) * amp + Math.sin(x * f1 * 2.7 + y * 0.05) * amp * 0.25; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } g.globalAlpha = 0.16; for (let i = 0; i < 260; i++) { g.fillStyle = "#1a0d05"; g.fillRect(r() * w, y0 + r() * (y1 - y0), 5 + r() * 16, 0.8); } g.globalAlpha = 1; g.restore(); };
  if (!planks) strip(0, h, hex); else for (let i = 0; i < planks; i++) { strip((i * h) / planks, ((i + 1) * h) / planks, shade(hex, (r() - 0.6) * 0.22)); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, (i * h) / planks, w, 1.6); g.fillRect(r() * w, (i * h) / planks, 2, h / planks); }
  return tex(c, { repeat });
}
export function checker(a, b, n = 8, size = 1024) { const c = canvas(size, size), g = c.getContext("2d"), r = seeded(9), s = size / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = shade((x + y) % 2 ? a : b, (r() - 0.5) * 0.06); g.fillRect(x * s, y * s, s, s); g.globalAlpha = 0.09; g.strokeStyle = "#fff"; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x * s + r() * s, y * s + r() * s); g.lineTo(x * s + r() * s, y * s + r() * s); g.stroke(); } g.globalAlpha = 1; } g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, size); g.moveTo(0, i * s); g.lineTo(size, i * s); g.stroke(); } return tex(c); }
export function brick(hex, mortar, size = 1024) { const c = canvas(size, size / 2), g = c.getContext("2d"), r = seeded(4); g.fillStyle = mortar; g.fillRect(0, 0, c.width, c.height); const bw = size / 12, bh = bw * 0.36; for (let y = 0, k = 0; y < c.height; y += bh, k++) for (let x = -bw; x < c.width; x += bw) { g.fillStyle = shade(hex, (r() - 0.55) * 0.34); g.fillRect(x + (k % 2) * bw * 0.5 + 2, y + 2, bw - 4, bh - 4); g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(x + (k % 2) * bw * 0.5 + 2, y + 2, bw - 4, 2); } return tex(c); }
export function panel(hex, gold, size = 1024) { const c = canvas(size, size / 2), g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, shade(hex, 0.04)); gr.addColorStop(1, shade(hex, -0.35)); g.fillStyle = gr; g.fillRect(0, 0, size, c.height); const n = 6, w = size / n; for (let i = 0; i < n; i++) { for (const [y, h] of [[0.06, 0.56], [0.68, 0.26]]) { g.strokeStyle = gold; g.globalAlpha = 0.5; g.lineWidth = 2; g.strokeRect(i * w + w * 0.11, y * c.height, w * 0.78, h * c.height); g.globalAlpha = 0.25; g.strokeRect(i * w + w * 0.15, y * c.height + 8, w * 0.7, h * c.height - 16); g.globalAlpha = 1; } } return tex(c); }

// ---------- a night (or dusk) skyline behind the window
export function skyline({ sky = ["#0b1230", "#28386e", "#c46a4a"], lit = "#ffd89a", tall = 0.6, seed = 2, shape = "towers", water = false }, w = 1024, h = 512) {
  const c = canvas(w, h), g = c.getContext("2d"), r = seeded(seed * 53 + 1), hor = water ? h * 0.74 : h * 0.98; const gr = g.createLinearGradient(0, 0, 0, hor); sky.forEach((s, i) => gr.addColorStop(i / (sky.length - 1), s)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; for (let i = 0; i < 130; i++) { g.globalAlpha = r() * 0.7; g.fillRect(r() * w, r() * h * 0.45, 1.3, 1.3); } g.globalAlpha = 1;
  const mx = w * (0.15 + r() * 0.7), my = h * 0.17, m = g.createRadialGradient(mx, my, 2, mx, my, 70); m.addColorStop(0, "rgba(255,250,230,.95)"); m.addColorStop(0.2, "rgba(255,245,220,.9)"); m.addColorStop(0.24, "rgba(255,240,210,.18)"); m.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = m; g.fillRect(0, 0, w, h * 0.6);
  for (let L = 0; L < 3; L++) { const k = L / 2, base = shade(sky[1], -0.45 - k * 0.38); let x = -20; while (x < w) { const bw = 26 + r() * 54, bh = h * tall * (0.3 + r() * 0.7) * (0.62 + k * 0.3) * (shape === "low" ? 0.55 : 1); g.fillStyle = base; const y = hor - bh; g.fillRect(x, y, bw, bh);
      if (shape === "domes" && r() < 0.35) { g.beginPath(); g.arc(x + bw / 2, y, bw * 0.42, Math.PI, 0); g.fill(); g.fillRect(x + bw / 2 - 1, y - bw * 0.62, 2, bw * 0.3); } else if (shape === "spires" && r() < 0.4) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + bw / 2, y - bw * 1.2); g.lineTo(x + bw, y); g.fill(); } else if (shape === "towers" && r() < 0.25) g.fillRect(x + bw / 2 - 1.5, y - 30, 3, 30); else if (shape === "pagoda" && r() < 0.4) for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x - 7 + q * 5, y - q * 13); g.lineTo(x + bw / 2, y - 12 - q * 13); g.lineTo(x + bw + 7 - q * 5, y - q * 13); g.fill(); }
      for (let wy = y + 7; wy < hor - 6; wy += 9) for (let wx = x + 5; wx < x + bw - 5; wx += 8) if (r() < 0.3 + k * 0.12) { g.fillStyle = r() < 0.84 ? lit : "#9fd4ff"; g.globalAlpha = 0.25 + r() * 0.65 * (0.4 + k * 0.6); g.fillRect(wx, wy, 3.4, 4.6); } g.globalAlpha = 1; x += bw + r() * 12 - 3; } }
  if (water) { const im = g.getImageData(0, 0, w, hor | 0); const t = canvas(w, hor | 0); t.getContext("2d").putImageData(im, 0, 0); g.save(); g.translate(0, hor * 2); g.scale(1, -1); g.globalAlpha = 0.55; g.drawImage(t, 0, hor - (h - hor), w, h - hor, 0, hor * 2 - h, w, h - hor); g.restore(); g.fillStyle = "rgba(4,8,20,.42)"; g.fillRect(0, hor, w, h - hor); for (let i = 0; i < 130; i++) { g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(r() * w, hor + r() * (h - hor), 20 + r() * 60, 1.2); } }
  return tex(c);
}
export function neon(text, color, { w = 1024, h = 256, font = 'italic 400 150px "Instrument Serif", Georgia, serif' } = {}) { const c = canvas(w, h), g = c.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle"; g.font = font; for (const [b, a] of [[60, 0.5], [28, 0.8], [10, 1]]) { g.shadowColor = color; g.shadowBlur = b; g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = 5; g.strokeText(text, w / 2, h / 2, w * 0.9); } g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeText(text, w / 2, h / 2, w * 0.9); return tex(c); }
export function glow(color = "#fff") { const c = canvas(128, 128), g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, color); r.addColorStop(0.35, `${color}66`); r.addColorStop(1, `${color}00`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c); }
export function blob() { const c = canvas(128, 128), g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, "rgba(0,0,0,.78)"); r.addColorStop(0.45, "rgba(0,0,0,.42)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c); }
export function rug(a, b, gold) { const c = canvas(1024, 512), g = c.getContext("2d"); g.fillStyle = a; g.fillRect(0, 0, 1024, 512); for (const [m, col, lw] of [[16, gold, 5], [34, b, 22], [58, gold, 3]]) { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(m, m, 1024 - 2 * m, 512 - 2 * m); } g.strokeStyle = gold; g.globalAlpha = 0.55; g.lineWidth = 2; for (let x = 90; x < 960; x += 62) for (let y = 90; y < 440; y += 62) { g.save(); g.translate(x + 31, y + 25); g.rotate(Math.PI / 4); g.strokeRect(-15, -15, 30, 30); g.fillStyle = b; g.globalAlpha = 0.6; g.fillRect(-7, -7, 14, 14); g.restore(); } const r = seeded(8); g.globalAlpha = 0.07; for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "#fff" : "#000"; g.fillRect(r() * 1024, r() * 512, 3, 1); } g.globalAlpha = 1; return tex(c); }
export { shade };
