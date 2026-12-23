// Deterministic pool physics. Balls slide, roll and spin with real friction, throw each other with spin,
// and bounce off cushions with side spin. Collisions are solved at their exact time inside every step.
const G = 9.81, MU_S = 0.2, MU_R = 0.0092, MU_SP = 0.044, E_BB = 0.955, E_CU = 0.83, MU_BB = 0.055, MU_CU = 0.17, DT = 1 / 400, EPS = 1e-9;

export class World {
  constructor(table) { this.T = table; this.R = table.R; this.balls = []; this.t = 0; this.events = []; this.onEvent = null; }
  add(id, x, z) { const b = { id, x, z, y: 0, vx: 0, vz: 0, wx: 0, wy: 0, wz: 0, in: true, moving: false, drop: 0, pocket: -1 }; this.balls.push(b); return b; }
  get(id) { return this.balls.find((b) => b.id === id); }
  clone() { const w = new World(this.T); w.balls = this.balls.map((b) => ({ ...b })); w.t = this.t; return w; }
  /** Strike: angle in radians on the cloth, speed m/s, tip offsets -1..1 (side: + is right english, top: + is follow). */
  strike(id, angle, speed, side = 0, top = 0) {
    const b = this.get(id), dx = Math.cos(angle), dz = Math.sin(angle), k = 2.5 * speed / this.R, m = 0.5; // 0.5 R is the miscue limit
    b.vx = dx * speed; b.vz = dz * speed; // angular velocity from hitting the ball off centre
    b.wx = dz * top * m * k; b.wz = -dx * top * m * k; b.wy = -side * m * k * 0.8; b.moving = true;
  }
  moving() { return this.balls.some((b) => b.moving); }
  emit(type, a, b, v, extra) { const e = { t: this.t, type, a: a?.id ?? null, b: b?.id ?? b ?? null, v, ...extra }; this.events.push(e); this.onEvent?.(e); }
  /** Advances one fixed step of 1/400 s. */
  step() {
    let left = DT, guard = 0; const B = this.balls, R2 = 4 * this.R * this.R;
    for (const b of B) if (b.moving && b.in) this.friction(b, DT);
    while (left > EPS && guard++ < 24) {
      let best = left, hit = null;
      for (let i = 0; i < B.length; i++) { const a = B[i]; if (!a.in) continue;
        for (let j = i + 1; j < B.length; j++) { const c = B[j]; if (!c.in || (!a.moving && !c.moving)) continue;
          const dx = c.x - a.x, dz = c.z - a.z, dvx = c.vx - a.vx, dvz = c.vz - a.vz, bq = dx * dvx + dz * dvz; if (bq >= 0) continue;
          const cc = dx * dx + dz * dz - R2; if (cc > 0.02 && cc > 4 * -bq * best) continue;
          const aa = dvx * dvx + dvz * dvz, disc = bq * bq - aa * cc; if (disc < 0) continue;
          const t = cc <= 0 ? 0 : (-bq - Math.sqrt(disc)) / aa; if (t < best) { best = Math.max(0, t); hit = [a, c]; } }
        if (a.moving) { const w = this.wall(a, best); if (w) { best = w.t; hit = [a, null, w]; } } }
      for (const b of B) if (b.in && b.moving) { b.x += b.vx * best; b.z += b.vz * best; }
      left -= best; if (!hit) break;
      if (hit[1]) this.collide(hit[0], hit[1]); else this.bounce(hit[0], hit[2]);
    }
    for (const b of B) if (b.in && b.moving) this.pocket(b);
    this.t += DT;
  }
  friction(b, dt) {
    const R = this.R; let ux = b.vx + b.wz * R, uz = b.vz - b.wx * R; const u = Math.hypot(ux, uz);
    if (u > 0.004) { // sliding: the contact point drags on the cloth
      ux /= u; uz /= u; const t = Math.min(dt, (2 * u) / (7 * MU_S * G)), dv = MU_S * G * t, dw = (2.5 * MU_S * G * t) / R;
      b.vx -= ux * dv; b.vz -= uz * dv; b.wz -= ux * dw; b.wx += uz * dw;
    } else {
      const v = Math.hypot(b.vx, b.vz), nv = v - MU_R * G * dt;
      if (nv <= 0.0015) { b.vx = b.vz = b.wx = b.wz = 0; } else { b.vx *= nv / v; b.vz *= nv / v; b.wz = -b.vx / R; b.wx = b.vz / R; }
    }
    const dec = ((5 * MU_SP * G) / (2 * R)) * dt * 0.25; b.wy = Math.abs(b.wy) <= dec ? 0 : b.wy - Math.sign(b.wy) * dec;
    if (!b.vx && !b.vz && !b.wx && !b.wz && Math.abs(b.wy) < 0.5) { b.wy = 0; b.moving = false; }
  }
  wall(b, max) { // first cushion or jaw point the ball touches within max seconds
    const { hx, hz } = this.T, R = this.R; if (Math.abs(b.x) < hx - R - Math.abs(b.vx) * max - 1e-6 && Math.abs(b.z) < hz - R - Math.abs(b.vz) * max - 1e-6) return null;
    let best = max, out = null;
    for (const s of this.T.segs) { const vn = b.vx * s.nx + b.vz * s.nz; if (vn >= -1e-9) continue; const d = (b.x - s.x1) * s.nx + (b.z - s.z1) * s.nz - R; if (d < -R * 1.2) continue;
      const t = d <= 0 ? 0 : d / -vn; if (t >= best) continue; const k = (b.x + b.vx * t - s.x1) * s.tx + (b.z + b.vz * t - s.z1) * s.tz; if (k < 0 || k > s.len) continue; best = t; out = { t, nx: s.nx, nz: s.nz, jaw: s.jaw }; }
    for (const p of this.T.points) { const dx = b.x - p.x, dz = b.z - p.z, bq = dx * b.vx + dz * b.vz; if (bq >= 0) continue; const cc = dx * dx + dz * dz - R * R, aa = b.vx * b.vx + b.vz * b.vz, disc = bq * bq - aa * cc; if (disc < 0) continue;
      const t = cc <= 0 ? 0 : (-bq - Math.sqrt(disc)) / aa; if (t >= best) continue; const qx = dx + b.vx * t, qz = dz + b.vz * t, l = Math.hypot(qx, qz) || 1; best = t; out = { t, nx: qx / l, nz: qz / l, jaw: true }; }
    return out;
  }
  /** Balls frozen together (a rack or a cluster): real balls squash for ~0.3 ms, so the force spreads through all of them at once. */
  cluster(a, c, vn) {
    const R = this.R, set = new Set([a, c]), near = 2 * R + 0.0008, q = [a, c];
    while (q.length) { const x = q.pop(); for (const b of this.balls) if (b.in && !set.has(b) && Math.hypot(b.x - x.x, b.z - x.z) < near) { set.add(b); q.push(b); } }
    if (set.size < 3) return false;
    const B = [...set], n = B.length, K = 1.1e8, C = 0.018, h = 3e-6, near2 = (2 * R + 0.02) ** 2, prs = []; // acceleration per overlap^1.5
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if ((B[i].x - B[j].x) ** 2 + (B[i].z - B[j].z) ** 2 < near2) prs.push([B[i], B[j]]);
    let quiet = 0; for (let k = 0; k < 1600 && quiet < 60; k++) { let any = false;
      for (const [p, r] of prs) { const dx = r.x - p.x, dz = r.z - p.z, d2 = dx * dx + dz * dz; if (d2 >= 4 * R * R) continue; const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, o = 2 * R - d, rv = (p.vx - r.vx) * nx + (p.vz - r.vz) * nz, F = Math.max(0, K * o * Math.sqrt(o) * (1 + C * rv)) * h; if (F > 0) any = true; p.vx -= F * nx; p.vz -= F * nz; r.vx += F * nx; r.vz += F * nz; }
      for (const b of B) { b.x += b.vx * h; b.z += b.vz * h; } quiet = any ? 0 : quiet + 1; }
    for (const b of B) if (Math.hypot(b.vx, b.vz) > 1e-4) b.moving = true;
    this.emit("ball", a, c, vn, { rack: n }); for (const b of B) if (b !== a && b !== c && b.moving) this.emit("ball", c, b, Math.hypot(b.vx, b.vz), { quiet: true });
    return true;
  }
  collide(a, c) {
    const R = this.R; { const d = Math.hypot(c.x - a.x, c.z - a.z) || 1, v0 = ((a.vx - c.vx) * (c.x - a.x) + (a.vz - c.vz) * (c.z - a.z)) / d; if (v0 > 0.25 && this.cluster(a, c, v0)) return; } let nx = c.x - a.x, nz = c.z - a.z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const tx = -nz, tz = nx;
    if (l < 2 * R) { const p = (2 * R - l) / 2 + 1e-7; a.x -= nx * p; a.z -= nz * p; c.x += nx * p; c.z += nz * p; }
    const vn = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz; if (vn <= 0) return; const j = ((1 + E_BB) / 2) * vn;
    // spin and cut angle rub the surfaces together: the object ball is thrown a little off the line
    const st = (a.vx - c.vx) * tx + (a.vz - c.vz) * tz - (a.wy + c.wy) * R, sy = (a.wx + c.wx) * (nz * R) - (a.wz + c.wz) * (nx * R), s = Math.hypot(st, sy) || 1;
    const mu = MU_BB * (0.45 + Math.exp(-s * 0.9)), f = Math.min(mu * j, s / 7), ft = (f * st) / s;
    a.vx -= j * nx + ft * tx; a.vz -= j * nz + ft * tz; c.vx += j * nx + ft * tx; c.vz += j * nz + ft * tz;
    const dw = (2.5 * ft) / R; a.wy += dw; c.wy += dw; a.moving = c.moving = true; this.emit("ball", a, c, vn);
  }
  bounce(b, w) {
    const R = this.R, { nx, nz } = w, tx = -nz, tz = nx, vn = b.vx * nx + b.vz * nz; if (vn >= 0) return; const e = w.jaw ? 0.62 : E_CU - Math.min(0.16, Math.max(0, -vn - 1.5) * 0.035), j = -(1 + e) * vn;
    const st = b.vx * tx + b.vz * tz + b.wy * R, f = Math.min(MU_CU * j, (Math.abs(st) * 2) / 7) * Math.sign(st);
    b.vx += j * nx - f * tx; b.vz += j * nz - f * tz; b.wy -= (2.5 * f) / R; b.wx *= 0.55; b.wz *= 0.55;
    this.emit("rail", b, null, -vn, { jaw: w.jaw });
  }
  pocket(b) {
    const { hx, hz } = this.T; if (Math.abs(b.x) < hx - 0.1 && Math.abs(b.z) < hz - 0.02) return;
    for (const p of this.T.pockets) { const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (d < p.r * 0.93 || (d < p.r * 1.5 && (Math.abs(b.x) > hx + this.R * 0.6 || Math.abs(b.z) > hz + this.R * 1.5))) { b.in = false; b.pocket = p.i; b.dropT = this.t; b.dvx = b.vx; b.dvz = b.vz; b.moving = false; this.emit("pot", b, p.i, Math.hypot(b.vx, b.vz)); b.vx = b.vz = b.wx = b.wz = b.wy = 0; return; } }
    if (Math.abs(b.x) > hx + 0.13 || Math.abs(b.z) > hz + 0.13) { b.in = false; b.pocket = 9; b.dropT = this.t; b.dvx = b.vx; b.dvz = b.vz; b.moving = false; this.emit("off", b, null, 1); }
  }
  /** Runs until everything stops. */
  settle(maxT = 25) { const end = this.t + maxT; while (this.moving() && this.t < end) this.step(); for (const b of this.balls) if (b.moving) { b.moving = false; b.vx = b.vz = b.wx = b.wy = b.wz = 0; } return this.events; }
}
export const STEP = DT;
