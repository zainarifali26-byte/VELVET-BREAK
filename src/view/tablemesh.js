// The 3D table: cloth with real pocket holes, shaped cushions, a bevelled wooden frame, leather pockets, pearl sights and turned legs.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as P from "./paint.js";
import { veneer, leatherGrain } from "./surfaces.js";
const V = THREE.Vector2;
const frameWood = (hex, q) => veneer(hex, q.tex >= 1 ? 1024 : 512, q.tex >= 1 ? 256 : 128, 3);
/** The cushion from under the rail, round the nose and up to the wood: [how far back 0..1, height]. */
const PROFILE = [[0.34, 0], [0.17, 0.0135], [0.06, 0.0235], [0.015, 0.0275], [0, 0.0315], [0.012, 0.0352], [0.055, 0.0374], [0.2, 0.0386], [1, 0.041]];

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
  const fine = { normalMap: bump, roughness: 0.93, metalness: 0, envMapIntensity: 0.22 }, Mat = quality.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, velvet = quality.phys ? { sheen: 0.12, sheenRoughness: 0.5, sheenColor: new THREE.Color(P.shade(look.cloth, 0.3)) } : {};
  const clothMat = new Mat({ map: clothTex, color: "#9a9a9a", normalScale: new V(0.3, 0.3), ...fine, ...velvet }), cushMat = new Mat({ color: P.shade(look.cloth, -0.2), normalScale: new V(0.22, 0.22), ...fine, ...velvet, emissive: look.cloth, emissiveIntensity: 0.075, side: THREE.DoubleSide });
  // cloth
  { const s = new THREE.Shape([new V(-hx - edge, -hz - edge), new V(hx + edge, -hz - edge), new V(hx + edge, hz + edge), new V(-hx - edge, hz + edge)]);
    // holes that cross the border are cut by building the cloth from the outline instead
    const inner = []; const n = 1600; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), si = Math.sin(a); let r = Math.min(Math.abs((hx + edge) / (c || 1e-9)), Math.abs((hz + edge) / (si || 1e-9))); for (const p of T.pockets) { const b = p.x * c + p.z * si, d = b * b - (p.x * p.x + p.z * p.z - p.r * p.r); if (d > 0 && b > 0) r = Math.min(r, b - Math.sqrt(d)); } inner.push(new V(c * r, si * r)); } void s;
    const g = flat(new THREE.Shape(inner)), pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + hx) / (2 * hx), 1 - (pos.getZ(i) + hz) / (2 * hz)); for (let i = 0; i < pos.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
    const idx = g.index; for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i); idx.setX(i, idx.getX(i + 1)); idx.setX(i + 1, a); } bump.repeat.set(70, 35); const m = new THREE.Mesh(g, clothMat); m.receiveShadow = true; G.add(m); G.userData.cloth = m; }
  // cushions: a rounded nose that runs smoothly up into the wood, closed at both ends
  { const v = [], nr = [], uv = [], idx = [], put = (p, n, u) => (v.push(...p), nr.push(...n), uv.push(...u), v.length / 3 - 1), K = PROFILE.length;
    for (const s of T.segs) { if (s.jaw) continue; const B = edge + 0.004, L = s.len;
      const back = (x, z) => { const near = Math.abs(x) < T.sg + 0.01 && Math.abs(s.nz) > 0.5, k = near ? 0.3 : 1 / 1.18, dir = Math.sign((x - (s.x1 + s.x2) / 2) * s.tx + (z - (s.z1 + s.z2) / 2) * s.tz); return [x - s.nx * B + s.tx * dir * B * k, z - s.nz * B + s.tz * dir * B * k]; };
      const ends = [[s.x1, s.z1], [s.x2, s.z2]].map((n) => [n, back(...n)]), at = ([n, b], t, y) => [n[0] + (b[0] - n[0]) * t, y, n[1] + (b[1] - n[1]) * t];
      const nrm = PROFILE.map((_, i) => { const p = PROFILE[Math.max(0, i - 1)], q = PROFILE[Math.min(K - 1, i + 1)], out = q[1] - p[1], up = (q[0] - p[0]) * B, l = Math.hypot(out, up) || 1; return [(s.nx * out) / l, up / l, (s.nz * out) / l]; });
      const row = ends.map((e, k) => PROFILE.map(([t, y], i) => put(at(e, t, y), nrm[i], [k * L * 30, i * 0.35]))); for (let i = 0; i < K - 1; i++) idx.push(row[0][i], row[1][i], row[1][i + 1], row[0][i], row[1][i + 1], row[0][i + 1]);
      ends.forEach((e, k) => { const [n, b] = e, dx = b[0] - n[0], dz = b[1] - n[1], l = Math.hypot(dx, dz); let ex = -dz / l, ez = dx / l; if ((ex * s.tx + ez * s.tz) * (k ? 1 : -1) < 0) { ex = -ex; ez = -ez; } const c = put(at(e, 1, 0), [ex, 0, ez], [0, 0]), ring = PROFILE.map(([t, y]) => put(at(e, t, y), [ex, 0, ez], [t * 1.5, y * 30])); for (let i = 0; i < K - 1; i++) idx.push(c, ring[i], ring[i + 1]); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    // every face looks away from the inside, so light falls on it correctly
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index, A = new THREE.Vector3(), Bq = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(); for (let i = 0; i < ix.count; i += 3) { const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; A.fromBufferAttribute(p, a); Bq.fromBufferAttribute(p, b).sub(A); C.fromBufferAttribute(p, c).sub(A); N.fromBufferAttribute(n, b); if (Bq.cross(C).dot(N) < 0) { ix.setX(i + 1, c); ix.setX(i + 2, b); } }
    const m = new THREE.Mesh(g, cushMat); m.castShadow = m.receiveShadow = true; G.add(m); }
  // wooden frame
  const woodTex = frameWood(look.wood, quality);
  const woodMat = new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: 0.36, clearcoat: quality.phys ? 0.85 : 0, clearcoatRoughness: 0.09, envMapIntensity: 0.5 });
  const mapWood = (g) => { const h = g.index ? g.toNonIndexed() : g, p = h.attributes.position, uv = h.attributes.uv; for (let i = 0; i < p.count; i += 3) { const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, swap = Math.abs(cx) - hx > Math.abs(cz) - hz; for (let k = i; k < i + 3; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); if (swap) uv.setXY(k, z * 0.7, (x + y) * 2.6); else uv.setXY(k, x * 0.7, (z + y) * 2.6); } } return h; };
  { const s = rounded(hx + edge + railW, hz + edge + railW, 0.085); s.holes.push(new THREE.Path(opening(T, edge, 0.022).reverse())); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 4, curveSegments: 20 }); g.rotateX(Math.PI / 2); g.translate(0, top - 0.006, 0); const m = new THREE.Mesh(mapWood(g), woodMat); m.castShadow = m.receiveShadow = true; G.add(m);
    const body = rounded(hx + 0.12, hz + 0.12, 0.06); for (const p of T.pockets) body.holes.push(new THREE.Path().absarc(p.x, p.z, p.corner ? p.r + 0.014 : Math.min(p.r + 0.014, hz + 0.117 - Math.abs(p.z)), 0, Math.PI * 2, true)) /* a hole must stay inside the outline */; const a = new THREE.Mesh(mapWood(new THREE.ExtrudeGeometry(body, { depth: 0.17, bevelEnabled: false, curveSegments: 10 }).rotateX(Math.PI / 2).translate(0, -0.03, 0)), woodMat); a.castShadow = true; G.add(a);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2 * hx + 0.26, 0.012, 2 * hz + 0.26), new THREE.MeshStandardMaterial({ color: look.metal, metalness: 0.9, roughness: 0.28 })); trim.position.y = -0.19; G.add(trim);
    for (const s of [-1, 1]) for (const [w, d, x, z] of [[2 * hx + 0.27, 0.016, 0, s * (hz + 0.127)], [0.016, 2 * hz + 0.27, s * (hx + 0.127), 0]]) { const o = new THREE.Mesh(new RoundedBoxGeometry(w, 0.022, d, 2, 0.007), woodMat); o.position.set(x, -0.062, z); G.add(o); } }
  // brass name plate on both long sides
  { const c = P.canvas(512, 96), g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 512, 96); q.addColorStop(0, P.shade(look.metal, -0.12)); q.addColorStop(0.5, P.shade(look.metal, 0.35)); q.addColorStop(1, P.shade(look.metal, -0.12)); g.fillStyle = q; g.fillRect(0, 0, 512, 96); g.strokeStyle = "rgba(20,12,4,.7)"; g.lineWidth = 3; g.strokeRect(9, 9, 494, 78); g.fillStyle = "#1c1208"; g.font = "400 50px Federo, Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Velvet Break", 256, 51); const m = new THREE.MeshStandardMaterial({ map: P.tex(c), metalness: 0.55, roughness: 0.34, envMapIntensity: 1 }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.04), m); o.position.set(0, -0.122, s * (hz + 0.1215)); o.rotation.y = s > 0 ? 0 : Math.PI; G.add(o); } }
  // pockets
  const grain = leatherGrain().clone(); grain.repeat.set(3, 1); grain.needsUpdate = true;
  const leather = new THREE.MeshStandardMaterial({ color: look.leather ?? "#2a1a12", roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.9, normalMap: quality.tex >= 1 ? grain : null }), dark = new THREE.MeshBasicMaterial({ color: "#040303", side: THREE.DoubleSide }), metal = new THREE.MeshStandardMaterial({ color: look.metal, metalness: 0.95, roughness: 0.22, envMapIntensity: 1.1 }), thread = new THREE.MeshStandardMaterial({ color: "#c9a26a", roughness: 0.8 });
  const stitch = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0055, 0.0012, 0.0014), thread, 22 * 6), O = new THREE.Object3D(); let q = 0;
  for (const p of T.pockets) {
    const out = p.corner ? Math.atan2(p.z, p.x * (hz / hx)) : Math.atan2(p.z, 0), span = p.corner ? Math.PI * 1.26 : Math.PI * 1.02;
    const wellP = [[0.7, -0.135], [0.93, -0.1], [1, -0.055], [1, -0.002]].map(([k, y]) => new V((p.r + 0.004) * k, y)), well = new THREE.Mesh(new THREE.LatheGeometry(wellP, 40), leather); well.position.set(p.x, 0, p.z); G.add(well);
    // the leather collar stands up behind the pocket and folds over onto the wood
    const cp = [[0.004, -0.004], [0.0035, top - 0.012], [0.004, top - 0.001], [0.0075, top + 0.0055], [0.0125, top + 0.0062], [0.0185, top + 0.0056], [0.0235, top + 0.0044], [0.0255, top - 0.001]].map(([d, y]) => new V(p.r + d, y)), collar = new THREE.Mesh(new THREE.LatheGeometry(cp, 44, Math.PI / 2 - out - span / 2, span), leather); collar.position.set(p.x, 0, p.z); collar.castShadow = collar.receiveShadow = true; G.add(collar);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.74, 28).rotateX(-Math.PI / 2), dark); bot.position.set(p.x, -0.13, p.z); G.add(bot);
    const cap = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.0275, 0.0034, 10, 48, span * 0.96), metal); cap.rotation.set(Math.PI / 2, 0, out - span * 0.48); cap.position.set(p.x, top + 0.0035, p.z); G.add(cap);
    for (let i = 0; i < 22; i++) { const a = out + (i / 21 - 0.5) * span * 0.92, r = p.r + 0.0165; O.position.set(p.x + Math.cos(a) * r, top + 0.0066, p.z + Math.sin(a) * r); O.rotation.set(0, -a + Math.PI / 2, 0); O.updateMatrix(); stitch.setMatrixAt(q++, O.matrix); }
    for (const e of [-1, 1]) { const a = out + (e * span) / 2, st = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 14, 10), metal); st.position.set(p.x + Math.cos(a) * (p.r + 0.0165), top + 0.0045, p.z + Math.sin(a) * (p.r + 0.0165)); G.add(st); } }
  G.add(stitch);
  // pearl sights
  { const shape = (k) => new THREE.CylinderGeometry(0.0084 * k, 0.0084 * k, 0.003, 4).scale(1, 1, 0.62), g = shape(1), ring = new THREE.MeshStandardMaterial({ color: "#1a100a", roughness: 0.4 }), m = new THREE.MeshPhysicalMaterial({ color: "#f3efe4", roughness: 0.15, clearcoat: 1, iridescence: 0.6 }), list = []; for (let i = 1; i < 8; i++) if (i !== 4) for (const s of [-1, 1]) list.push([-hx + (i * 2 * hx) / 8, s * (hz + edge + railW * 0.5)]); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) list.push([s * (hx + edge + railW * 0.5), -hz + (i * 2 * hz) / 4]);
    const im = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(); list.forEach(([x, z], i) => im.setMatrixAt(i, M.makeTranslation(x, top + 0.0035, z))); G.add(im); const rim = new THREE.InstancedMesh(shape(1.3), ring, list.length); list.forEach(([x, z], i) => rim.setMatrixAt(i, M.makeTranslation(x, top + 0.0031, z))); G.add(rim); }
  // legs
  { const prof = [[0.075, 0], [0.085, 0.03], [0.05, 0.06], [0.046, 0.12], [0.072, 0.2], [0.09, 0.32], [0.078, 0.46], [0.055, 0.54], [0.088, 0.565], [0.094, 0.58], [0.094, 0.6], [0.082, 0.61], [0.1, 0.62]].map(([x, y]) => new V(x, y)), g = new THREE.LatheGeometry(prof, 36); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const m = new THREE.Mesh(g, woodMat); m.position.set(sx * (hx - 0.12), -0.81, sz * (hz - 0.08)); m.castShadow = true; G.add(m); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.092, 0.03, 32), metal); f.position.set(m.position.x, -0.795, m.position.z); G.add(f); } }
  G.userData.mats = { clothMat, cushMat, woodMat, metal, leather }; return G;
}
/** Changes only colours and textures, so a new cloth or frame in the shop shows at once. */
export function reskin(G, look, quality) { const { clothMat, cushMat, woodMat, metal } = G.userData.mats; clothMat.map?.dispose(); clothMat.map = P.cloth(look.cloth, look.logo, quality.tex >= 1 ? 2048 : 1024); cushMat.color.set(P.shade(look.cloth, -0.2)); cushMat.emissive.set(look.cloth); for (const m of [clothMat, cushMat]) m.sheenColor?.set(P.shade(look.cloth, 0.3)); woodMat.map?.dispose(); woodMat.map = frameWood(look.wood, quality); metal.color.set(look.metal); }
