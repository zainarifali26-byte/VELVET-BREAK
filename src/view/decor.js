// What makes each club its own: hanging lights, garlands and wall pieces. Everything glows a little and costs few draw calls.
import * as THREE from "three";
import { canvas, tex, seeded } from "./paint.js";
const V3 = THREE.Vector3, hot = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) });
const lathe = (p, n = 16) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

/** Glass painted with the light shining through it. */
function glass(kind, colors, seed) {
  const c = canvas(256, 256), g = c.getContext("2d"), r = seeded(seed);
  if (kind === "mosaic") { g.fillStyle = "#1c0f08"; g.fillRect(0, 0, 256, 256); const n = 12, u = 256 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = colors[(x + y * 2 + ((r() * 2) | 0)) % colors.length]; g.globalAlpha = 0.65 + r() * 0.35; g.beginPath(); const X = x * u + u / 2, Y = y * u + u / 2, q = u * 0.43; if ((x + y) % 2) { g.moveTo(X, Y - q); g.lineTo(X + q, Y); g.lineTo(X, Y + q); g.lineTo(X - q, Y); } else g.arc(X, Y, q * 0.8, 0, 7); g.fill(); } }
  else if (kind === "pierced") { g.fillStyle = "#1d1208"; g.fillRect(0, 0, 256, 256); g.fillStyle = colors[0]; const u = 32; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * u + (y % 2) * u * 0.5 + u / 2, Y = y * u + u / 2; g.save(); g.translate(X % 256, Y); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 4); g.fillRect(-u * 0.06, -u * 0.38, u * 0.12, u * 0.76); } g.restore(); } }
  else { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, colors[1] ?? colors[0]); q.addColorStop(0.5, colors[0]); q.addColorStop(1, colors[1] ?? colors[0]); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(60,14,4,.42)"; for (let y = 0; y < 256; y += 21) g.fillRect(0, y, 256, 4); }
  return new THREE.MeshBasicMaterial({ map: tex(c), color: new THREE.Color("#fff").multiplyScalar(kind === "mosaic" ? 1.7 : 2.2) });
}
const SHAPES = {
  pierced: { body: [[0.05, -0.16], [0.1, -0.1], [0.12, 0], [0.1, 0.1], [0.05, 0.15]], cap: [[0.055, 0.15], [0.07, 0.17], [0.03, 0.22], [0.008, 0.26]], foot: [[0.0, -0.21], [0.02, -0.19], [0.055, -0.16]], n: 8 },
  mosaic: { body: [[0.03, -0.12], [0.09, -0.1], [0.125, -0.03], [0.12, 0.04], [0.07, 0.1], [0.04, 0.12]], cap: [[0.045, 0.12], [0.05, 0.14], [0.02, 0.18], [0.008, 0.24]], foot: [[0, -0.18], [0.014, -0.15], [0.034, -0.12]], n: 22 },
  paper: { body: [[0.07, -0.17], [0.13, -0.14], [0.165, -0.05], [0.165, 0.05], [0.13, 0.14], [0.07, 0.17]], cap: [[0.075, 0.17], [0.075, 0.2], [0.0, 0.2]], foot: [[0, -0.2], [0.075, -0.2], [0.075, -0.17]], n: 24 },
  globe: { body: [[0.0, -0.1], [0.06, -0.082], [0.096, -0.03], [0.096, 0.03], [0.06, 0.082], [0.03, 0.095]], cap: [[0.034, 0.09], [0.034, 0.13], [0.01, 0.15]], foot: [[0, -0.101], [0.001, -0.1]], n: 24 },
  edison: { body: [[0.0, -0.09], [0.03, -0.082], [0.05, -0.045], [0.044, 0.0], [0.024, 0.04], [0.02, 0.06]], cap: [[0.024, 0.05], [0.026, 0.12], [0.012, 0.14]], foot: [[0, -0.091], [0.001, -0.09]], n: 18 },
};
/** list: [x, y, z, scale]; all lamps of a room share three instanced meshes. */
function pendants(G, kind, list, mat, metal, ceil) {
  const S = SHAPES[kind], M = new THREE.Matrix4(), parts = [[lathe(S.body, S.n), mat], [lathe(S.cap, S.n), metal], [lathe(S.foot, S.n), metal]];
  for (const [g, m] of parts) { m.side = THREE.DoubleSide; const im = new THREE.InstancedMesh(g, m, list.length); list.forEach(([x, y, z, s], i) => im.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, y, z))); im.frustumCulled = false; G.add(im); }
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 6), metal, list.length); list.forEach(([x, y, z, s], i) => { const y0 = y + 0.14 * s; cord.setMatrixAt(i, M.makeScale(1, ceil - y0, 1).setPosition(x, (ceil + y0) / 2, z)); }); cord.frustumCulled = false; G.add(cord);
}
/** A string of bulbs or flowers that sags between points. */
function garland(G, points, n, geo, mats, sag, cordM) {
  const all = []; for (let i = 0; i < points.length - 1; i++) { const a = new V3(...points[i]), b = new V3(...points[i + 1]); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; all.push(p); } const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag * 2; G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.004, 5), cordM)); }
  const M = new THREE.Matrix4(); mats.forEach((m, q) => { const mine = all.filter((_, i) => i % mats.length === q), im = new THREE.InstancedMesh(geo, m, mine.length); mine.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(p.x, p.y - 0.02, p.z))); im.frustumCulled = false; G.add(im); });
}
const tube = (pts, m, r = 0.012) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, "catmullrom", 0.02), pts.length * 14, r, 8), m);

/** W, D: room size; F: floor height; C: ceiling height. The table and the camera path stay clear. */
export function buildDecor(city, { W, D, F, C }) {
  const G = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: city.metal, metalness: 0.9, roughness: 0.32, envMapIntensity: 1.1 }), dark = new THREE.MeshStandardMaterial({ color: "#17120f", roughness: 0.7 }), x1 = W / 2 - 0.75, z1 = D / 2 - 0.65;
  // lights gather in the window corners, where the player looks along the table
  const cluster = [[x1, C - 0.62, -z1, 1.15], [x1 - 0.55, C - 0.95, -z1 - 0.12, 0.95], [x1 + 0.12, C - 1.02, -z1 + 0.62, 0.85], [x1, C - 0.62, z1, 1.15], [x1 - 0.5, C - 0.98, z1 + 0.14, 0.9], [x1 + 0.14, C - 1.05, z1 - 0.62, 0.95], [-x1 + 0.9, C - 0.66, -z1 - 0.08, 0.9], [-x1 + 0.9, C - 0.66, z1 + 0.08, 0.9]];
  const P = (kind, colors, seed = 3) => pendants(G, kind, cluster, glass(kind, colors, seed), metal, C);
  const walls = [[-W / 2 + 0.12, C - 0.2, -D / 2 + 0.12], [-W / 6, C - 0.2, -D / 2 + 0.12], [W / 6, C - 0.2, -D / 2 + 0.12], [W / 2 - 0.12, C - 0.2, -D / 2 + 0.12], [W / 2 - 0.12, C - 0.2, 0], [W / 2 - 0.12, C - 0.2, D / 2 - 0.12], [W / 6, C - 0.2, D / 2 - 0.12], [-W / 6, C - 0.2, D / 2 - 0.12], [-W / 2 + 0.12, C - 0.2, D / 2 - 0.12]], bulb = new THREE.SphereGeometry(0.02, 10, 8);
  const T = {
    lahore: () => { P("pierced", ["#ffb547"]); garland(G, walls, 26, new THREE.IcosahedronGeometry(0.03, 1), [new THREE.MeshStandardMaterial({ color: "#f08a12", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#f6c21c", roughness: 0.9 })], 0.2, dark); },
    istanbul: () => P("mosaic", ["#ffb03a", "#2fb6d6", "#e2483d", "#f7e7b8", "#3f7de0"]),
    london: () => P("globe", ["#ffdca6", "#ffbf73"]),
    paris: () => { P("globe", ["#ffe6c4", "#ffcf9a"]); garland(G, walls, 15, bulb, [hot("#ffd9a0", 3)], 0.16, dark); },
    dubai: () => { P("pierced", ["#ffdf9a"]); const strip = hot("#ffcf80", 1.5); for (const s of [-1, 1]) G.add(tube([[-W / 2 + 0.1, C - 0.1, s * (D / 2 - 0.1)], [W / 2 - 0.1, C - 0.1, s * (D / 2 - 0.1)]], strip, 0.007)); },
    mumbai: () => { P("globe", ["#ffb765", "#ff8f4a"]); garland(G, walls, 30, new THREE.IcosahedronGeometry(0.032, 1), [new THREE.MeshStandardMaterial({ color: "#ff8a14", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#ffc61e", roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: "#e8472c", roughness: 0.9 })], 0.24, dark); },
    singapore: () => { P("globe", ["#eafff0", "#bff2cf"]); leaves(G, W, D, F, C); },
    seoul: () => { P("edison", ["#ff9adf", "#ff5fc8"]); const a = hot("#ff4fc4", 2.6), b = hot("#3fd4ff", 2.6), z = -D / 2 + 0.07; G.add(tube([[-W / 2 + 0.2, C - 0.28, z], [W / 2 - 0.2, C - 0.28, z]], a, 0.013), tube([[-W / 2 + 0.2, C - 0.36, z], [W / 2 - 0.2, C - 0.36, z]], b, 0.013), tube([[W / 2 - 0.07, C - 0.28, -D / 2 + 0.2], [W / 2 - 0.07, C - 0.28, D / 2 - 0.2]], b, 0.013), tube([[-W / 2 + 0.2, C - 0.28, D / 2 - 0.07], [W / 2 - 0.2, C - 0.28, D / 2 - 0.07]], a, 0.013)); },
    tokyo: () => P("paper", ["#ffe2b0", "#f0592e"]),
    rio: () => { P("globe", ["#ffe2a0", "#ffb35a"]); garland(G, walls, 13, bulb, [hot("#ffcf4a", 3), hot("#ff6a4a", 2.6), hot("#4affb4", 2.2), hot("#5ab4ff", 2.6)], 0.2, dark); leaves(G, W, D, F, C, 0.5); },
    newyork: () => { P("edison", ["#ffc478", "#ff9a3c"]); const pipe = new THREE.MeshStandardMaterial({ color: "#6a625b", metalness: 0.8, roughness: 0.45 }); for (const z of [-D / 2 + 0.24, D / 2 - 0.24]) G.add(tube([[-W / 2, C - 0.16, z], [W / 2, C - 0.16, z]], pipe, 0.055)); G.add(tube([[-W / 2 + 0.2, F, -D / 2 + 0.12], [-W / 2 + 0.2, C, -D / 2 + 0.12]], new THREE.MeshStandardMaterial({ color: "#8a3a26", metalness: 0.6, roughness: 0.5 }), 0.035)); },
    lasvegas: () => { P("globe", ["#ffd98a", "#ff9a4a"]); garland(G, walls, 22, bulb, [hot("#ffcf5a", 3.4), hot("#ff4f9a", 2.8)], 0.05, dark); },
  };
  T[city.id]?.(); return G;
}
/** Climbing plants along the top of the window wall. */
function leaves(G, W, D, F, C, k = 1) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.05, 0.05, 0, 0.13); s.quadraticCurveTo(-0.05, 0.05, 0, 0); const g = new THREE.ShapeGeometry(s, 5), r = seeded(77), n = Math.round(520 * k), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#fff", side: THREE.DoubleSide, roughness: 0.65 }), n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const wall = r(), long = Math.pow(r(), 1.8) * (Math.sin(i * 0.7) > 0.4 ? 1.1 : 0.4); if (wall < 0.6) o.position.set((r() - 0.5) * (W - 0.3), C - 0.06 - long, -D / 2 + 0.05 + r() * 0.1); else o.position.set(W / 2 - 0.05 - r() * 0.1, C - 0.06 - long, (r() - 0.5) * (D - 0.3)); o.rotation.set(2.2 + r() * 1.5, r() * 6.3, r() * 0.8); o.scale.setScalar(0.7 + r() * 0.8); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set("#2f7d43").offsetHSL((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.12)); }
  im.frustumCulled = false; G.add(im);
}
