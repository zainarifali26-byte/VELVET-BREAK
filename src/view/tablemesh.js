// The 3D table: cloth with real pocket holes, shaped cushions, a bevelled wooden frame, leather pockets, pearl sights and turned legs.
import * as THREE from "three";
import * as P from "./paint.js";
const V = THREE.Vector2;

/** Outline of the opening in the frame: the cloth rectangle joined with six pocket circles (star-shaped, so one distance per angle). */
function opening(T, edge, grow, n = 1400) {
  const X = T.hx + edge, Z = T.hz + edge, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let r = Math.min(Math.abs(X / (c || 1e-9)), Math.abs(Z / (s || 1e-9)));
    for (const p of T.pockets) { const R = p.r + grow, b = p.x * c + p.z * s, q = p.x * p.x + p.z * p.z - R * R, d = b * b - q; if (d > 0 && b > 0) r = Math.max(r, b + Math.sqrt(d)); } pts.push(new V(c * r, s * r)); }
  return pts;
}
const flat = (shape, seg = 24) => new THREE.ShapeGeometry(shape, seg).rotateX(Math.PI / 2); // shape y -> world z, facing down; flipped by material side
const rounded = (X, Z, r) => { const s = new THREE.Shape(); s.moveTo(-X + r, -Z); s.lineTo(X - r, -Z); s.absarc(X - r, -Z + r, r, -Math.PI / 2, 0); s.lineTo(X, Z - r); s.absarc(X - r, Z - r, r, 0, Math.PI / 2); s.lineTo(-X + r, Z); s.absarc(-X + r, Z - r, r, Math.PI / 2, Math.PI); s.lineTo(-X, -Z + r); s.absarc(-X + r, -Z + r, r, Math.PI, Math.PI * 1.5); return s; };

export function buildTableMesh(T, look, quality) {
  const G = new THREE.Group(), edge = 0.05, railW = 0.125, top = 0.041, { hx, hz } = T;
  const clothTex = P.cloth(look.cloth, look.logo, quality.tex >= 1 ? 2048 : 1024), bump = P.weave();
  const clothMat = new THREE.MeshStandardMaterial({ map: clothTex, color: "#c4c4c4", normalMap: bump, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.94, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.25 });
  const cushMat = new THREE.MeshStandardMaterial({ color: P.shade(look.cloth, -0.22), roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.3 });
  // cloth
  { const s = new THREE.Shape([new V(-hx - edge, -hz - edge), new V(hx + edge, -hz - edge), new V(hx + edge, hz + edge), new V(-hx - edge, hz + edge)]);
    // holes that cross the border are cut by building the cloth from the outline instead
    const inner = []; const n = 1600; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), si = Math.sin(a); let r = Math.min(Math.abs((hx + edge) / (c || 1e-9)), Math.abs((hz + edge) / (si || 1e-9))); for (const p of T.pockets) { const b = p.x * c + p.z * si, d = b * b - (p.x * p.x + p.z * p.z - p.r * p.r); if (d > 0 && b > 0) r = Math.min(r, b - Math.sqrt(d)); } inner.push(new V(c * r, si * r)); } void s;
    const g = flat(new THREE.Shape(inner)), pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + hx) / (2 * hx), 1 - (pos.getZ(i) + hz) / (2 * hz)); for (let i = 0; i < pos.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
    const idx = g.index; for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 1)); idx.setX(i + 1, a); } clothMat.side = THREE.FrontSide; bump.repeat.set(70, 35); const m = new THREE.Mesh(g, clothMat); m.receiveShadow = true; G.add(m); G.userData.cloth = m; }
  // cushions: nose, slope and back edge for every straight rail piece
  { const v = [], idx = []; const quad = (a, b, c, d) => { const i = v.length / 3; v.push(...a, ...b, ...c, ...d); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    for (const s of T.segs) { if (s.jaw) continue; const B = edge + 0.004, ox = -s.nx * B, oz = -s.nz * B; const cut = (x, z) => { const nearSide = Math.abs(x) < T.sg + 0.01 && Math.abs(s.nz) > 0.5, k = nearSide ? -0.3 / 1 : 1 / 1.18; const dir = Math.sign((x - (s.x1 + s.x2) / 2) * s.tx + (z - (s.z1 + s.z2) / 2) * s.tz); return [x + ox + s.tx * dir * B * k * (nearSide ? -1 : 1), z + oz + s.tz * dir * B * k * (nearSide ? -1 : 1)]; };
      const n1 = [s.x1, s.z1], n2 = [s.x2, s.z2], b1 = cut(...n1), b2 = cut(...n2), yN = 0.0355, yL = 0.026, r = 0.014, under = (p, q) => [p[0] + (q[0] - p[0]) * 0.3, p[1] + (q[1] - p[1]) * 0.3], u1 = under(n1, b1), u2 = under(n2, b2);
      quad([n1[0], yN, n1[1]], [n2[0], yN, n2[1]], [b2[0], top, b2[1]], [b1[0], top, b1[1]]); quad([n1[0], yL, n1[1]], [n2[0], yL, n2[1]], [n2[0], yN, n2[1]], [n1[0], yN, n1[1]]); quad([u1[0], 0, u1[1]], [u2[0], 0, u2[1]], [n2[0], yL, n2[1]], [n1[0], yL, n1[1]]);
      for (const [n0, b0, u0] of [[n1, b1, u1], [n2, b2, u2]]) { quad([n0[0], yN, n0[1]], [b0[0], top, b0[1]], [b0[0], 0, b0[1]], [n0[0], yL, n0[1]]); quad([n0[0], yL, n0[1]], [b0[0], 0, b0[1]], [u0[0], 0, u0[1]], [u0[0], 0, u0[1]]); } void r; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); const m = new THREE.Mesh(f, cushMat); m.castShadow = m.receiveShadow = true; G.add(m); }
  // wooden frame
  const woodTex = P.wood(look.wood, { seed: 3, dark: 0.5 }); woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  const woodMat = new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: 0.34, clearcoat: quality.phys ? 0.7 : 0, clearcoatRoughness: 0.16, envMapIntensity: 0.9 });
  const mapWood = (g) => { const h = g.index ? g.toNonIndexed() : g, p = h.attributes.position, uv = h.attributes.uv; for (let i = 0; i < p.count; i += 3) { const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, swap = Math.abs(cx) - hx > Math.abs(cz) - hz; for (let k = i; k < i + 3; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); if (swap) uv.setXY(k, z * 0.7, (x + y) * 2.6); else uv.setXY(k, x * 0.7, (z + y) * 2.6); } } return h; };
  { const s = rounded(hx + edge + railW, hz + edge + railW, 0.085); s.holes.push(new THREE.Path(opening(T, edge, 0.004).reverse())); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 3, curveSegments: 16 }); g.rotateX(Math.PI / 2); g.translate(0, top - 0.006, 0); const m = new THREE.Mesh(mapWood(g), woodMat); m.castShadow = m.receiveShadow = true; G.add(m);
    const body = rounded(hx + 0.12, hz + 0.12, 0.06); for (const p of T.pockets) body.holes.push(new THREE.Path().absarc(p.x, p.z, p.r + 0.002, 0, Math.PI * 2, true)); const a = new THREE.Mesh(mapWood(new THREE.ExtrudeGeometry(body, { depth: 0.17, bevelEnabled: false, curveSegments: 10 }).rotateX(Math.PI / 2).translate(0, -0.03, 0)), woodMat); a.castShadow = true; G.add(a);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2 * hx + 0.26, 0.012, 2 * hz + 0.26), new THREE.MeshStandardMaterial({ color: look.metal, metalness: 0.9, roughness: 0.28 })); trim.position.y = -0.19; G.add(trim); }
  // pockets
  const leather = new THREE.MeshStandardMaterial({ color: look.leather ?? "#171210", roughness: 0.62, side: THREE.DoubleSide }), dark = new THREE.MeshBasicMaterial({ color: "#040303", side: THREE.DoubleSide }), metal = new THREE.MeshStandardMaterial({ color: look.metal, metalness: 0.95, roughness: 0.24 });
  for (const p of T.pockets) { const well = new THREE.Mesh(new THREE.CylinderGeometry(p.r + 0.003, p.r * 0.86, 0.13, 32, 1, true), leather); well.position.set(p.x, -0.065, p.z); G.add(well); const bot = new THREE.Mesh(new THREE.CircleGeometry(p.r, 28).rotateX(-Math.PI / 2), dark); bot.position.set(p.x, -0.125, p.z); G.add(bot);
    const out = Math.atan2(p.z, p.x || 0), span = p.corner ? Math.PI * 1.28 : Math.PI * 1.02, rim = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.005, 0.0085, 10, 40, span), leather); rim.rotation.set(Math.PI / 2, 0, (p.corner ? Math.atan2(p.z, p.x * (hz / hx) * (p.x ? 1 : 1)) : out) - span / 2); rim.position.set(p.x, top + 0.003, p.z); rim.castShadow = true; G.add(rim);
    const cap = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.017, 0.0042, 8, 40, span * 0.94), metal); cap.rotation.set(Math.PI / 2, 0, rim.rotation.z + span * 0.03); cap.position.set(p.x, top + 0.005, p.z); G.add(cap); }
  // pearl sights
  { const g = new THREE.CylinderGeometry(0.0072, 0.0072, 0.003, 4).rotateY(Math.PI / 4), m = new THREE.MeshPhysicalMaterial({ color: "#f3efe4", roughness: 0.15, clearcoat: 1, iridescence: 0.6 }), list = []; for (let i = 1; i < 8; i++) if (i !== 4) for (const s of [-1, 1]) list.push([-hx + (i * 2 * hx) / 8, s * (hz + edge + railW * 0.5)]); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) list.push([s * (hx + edge + railW * 0.5), -hz + (i * 2 * hz) / 4]);
    const im = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(); list.forEach(([x, z], i) => im.setMatrixAt(i, M.makeTranslation(x, top + 0.0035, z))); G.add(im); }
  // legs
  { const prof = [[0.075, 0], [0.085, 0.03], [0.05, 0.06], [0.046, 0.12], [0.072, 0.2], [0.09, 0.32], [0.078, 0.46], [0.055, 0.54], [0.09, 0.58], [0.1, 0.62]].map(([x, y]) => new V(x, y)), g = new THREE.LatheGeometry(prof, 24); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const m = new THREE.Mesh(g, woodMat); m.position.set(sx * (hx - 0.12), -0.81, sz * (hz - 0.08)); m.castShadow = true; G.add(m); } }
  G.userData.mats = { clothMat, cushMat, woodMat, metal, leather }; return G;
}
/** Changes only colours and textures, so a new cloth or frame in the shop shows at once. */
export function reskin(G, look, quality) { const { clothMat, cushMat, woodMat, metal } = G.userData.mats; clothMat.map?.dispose(); clothMat.map = P.cloth(look.cloth, look.logo, quality.tex >= 1 ? 2048 : 1024); cushMat.color.set(P.shade(look.cloth, -0.22)); woodMat.map?.dispose(); woodMat.map = P.wood(look.wood, { seed: 3, dark: 0.5 }); woodMat.map.wrapS = woodMat.map.wrapT = THREE.RepeatWrapping; metal.color.set(look.metal); }
