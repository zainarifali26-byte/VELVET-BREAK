// The opponents. They look for pots with the ghost-ball method, test the best ideas in the real physics,
// then miss by a human amount that depends on their skill.
import { World } from "./physics.js";
const TAU = Math.PI * 2, gauss = (r) => Math.sqrt(-2 * Math.log(1 - r() * 0.999999)) * Math.cos(TAU * r());

/** skill 0..1 -> aiming error (radians), power error, how many ideas are tested, how far it plans */
export function profile(skill) { const s = Math.min(1, Math.max(0, skill)); return { aim: 0.034 * Math.pow(1 - s, 1.7) + 0.0009, pow: 0.16 * (1 - s) + 0.015, tries: Math.round(3 + s * 13), plan: s > 0.35, spin: s > 0.5, safe: s > 0.6 }; }

const blocked = (w, x1, z1, x2, z2, skip, pad = 0) => { const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, D = 2 * w.R + pad;
  for (const b of w.balls) { if (!b.in || skip.includes(b.id)) continue; const px = b.x - x1, pz = b.z - z1, k = px * ux + pz * uz; if (k <= 0 || k >= L + w.R * 0.2) continue; if (Math.abs(px * uz - pz * ux) < D) return true; } return false; };
const aimPoint = (p) => [p.x * (p.corner ? 0.985 : 1), p.z * (p.corner ? 0.97 : 0.95)];

/** Every direct pot from (cx,cz): sorted easiest first. */
export function pots(w, cx, cz, legal) {
  const out = [], R2 = 2 * w.R;
  for (const id of legal) { const b = w.get(id); if (!b?.in) continue;
    for (const p of w.T.pockets) { const [px, pz] = aimPoint(p), dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d; if (!p.corner) { if (Math.abs(uz) < 0.52) continue; } else if (Math.min(Math.abs(ux), Math.abs(uz)) < 0.06 && Math.max(w.T.hx - Math.abs(b.x), w.T.hz - Math.abs(b.z)) > 0.4 && Math.min(w.T.hx - Math.abs(b.x), w.T.hz - Math.abs(b.z)) > w.R * 1.6) continue;
      const gx = b.x - ux * R2, gz = b.z - uz * R2, ax = gx - cx, az = gz - cz, a = Math.hypot(ax, az); if (a < 0.002) continue; const cut = (ax * ux + az * uz) / a; if (cut < 0.24) continue;
      if (Math.abs(gx) > w.T.hx - w.R * 0.98 || Math.abs(gz) > w.T.hz - w.R * 0.98) continue; if (blocked(w, b.x, b.z, px, pz, [0, id]) || blocked(w, cx, cz, gx, gz, [0, id])) continue;
      const open = p.corner ? 1 : 0.35 + 0.65 * Math.abs(uz); out.push({ id, pocket: p.i, angle: Math.atan2(az, ax), cut, d, a, ease: (cut * cut * open) / ((0.35 + d) * (0.45 + a)) }); } }
  return out.sort((x, y) => y.ease - x.ease);
}
const run = (w, s, max = 9) => { const c = w.clone(); c.strike(0, s.angle, s.speed, s.side ?? 0, s.top ?? 0); c.settle(max); return c; };

/** Generator: yields between simulations so the picture never freezes. Returns the shot to play. */
export function* think(world, legal, skill, { rnd = Math.random, breaking = false, nextLegal = null, foulLoses = false } = {}) {
  const P = profile(skill), cue = world.get(0), wob = (s, k = 1) => ({ ...s, angle: s.angle + gauss(rnd) * P.aim * k, speed: s.speed * (1 + gauss(rnd) * P.pow) });
  if (breaking) { const t = world.get(legal[0]) && legal.length === 1 ? world.get(legal[0]) : world.balls.filter((b) => b.id && b.in).reduce((m, b) => (b.x < m.x ? b : m)); return wob({ angle: Math.atan2(t.z - cue.z, t.x - cue.x), speed: 7.2 + skill * 2.4, top: 0.1, kind: "break" }, 0.35); }
  const list = pots(world, cue.x, cue.z, legal).slice(0, P.tries); let best = null, n = 0;
  for (const c of list) { const need = 0.9 + c.d * 0.85 + c.a * 0.4, opts = [[1.15, 0]]; if (P.plan) opts.push([1.6, 0]); if (P.spin) opts.push([1.25, 0.7], [1.45, -0.75]);
    for (const [k, top] of opts) { const s = { angle: c.angle, speed: Math.min(7, (need * k) / Math.max(0.45, c.cut)), top, side: 0, kind: "pot", id: c.id, pocket: c.pocket }; const r = run(world, s); if (++n % 2 === 0) yield;
      // cut throw moves the ball slightly: correct the aim by testing small changes
      let made = !r.get(c.id).in, w2 = r; if (!made) for (const da of [0.004, -0.004, 0.009, -0.009, 0.016, -0.016]) { const q = run(world, { ...s, angle: c.angle + da }); if (!q.get(c.id).in) { s.angle += da; made = true; w2 = q; break; } }
      if (!made) continue; const cb = w2.get(0); let v = 1 + Math.min(1.2, c.ease); if (!cb.in) v -= 3; if (legal.indexOf(8) < 0 && !w2.get(8)?.in && world.get(8)?.in) v -= 6;
      if (cb.in && P.plan) { const left = (nextLegal ? nextLegal(w2, c.id) : legal).filter((i) => w2.get(i)?.in); const nx = left.length ? pots(w2, cb.x, cb.z, left)[0] : { ease: 2 }; v += Math.min(1.1, nx?.ease ?? -0.25) * (0.5 + skill * 0.6); }
      if (!best || v > best.v) best = { ...s, v }; } if (best && best.v > 2.6 && n > 6) break; }
  if (best && best.v > -0.5) return wob(best);
  // no clear pot: find any shot that hits a legal ball and leaves the table hard for the other player
  let safe = null; const goal = new Set(legal), N = P.safe ? 56 : 30;
  for (let i = 0; i < N; i++) { const t = world.get(legal[i % legal.length]), direct = t && i < legal.length * 3; const a = direct ? Math.atan2(t.z - cue.z, t.x - cue.x) + (rnd() - 0.5) * 0.12 : (i / N) * TAU + rnd() * 0.05, s = { angle: a, speed: 1 + rnd() * 2.6, top: 0, side: 0, kind: "safe" }; const r = run(world, s, 7); if (i % 3 === 0) yield;
    const f = r.events.find((e) => e.type === "ball" && (e.a === 0 || e.b === 0)), h = f ? (f.a === 0 ? f.b : f.a) : null; let v = 0; if (h === null) v -= 4; else if (!goal.has(h)) v -= 3; else v += 2; if (!r.get(0).in) v -= 4; if (!goal.has(8) && world.get(8)?.in && !r.get(8)?.in) v -= 6; if (h !== null && !r.events.slice(r.events.indexOf(f)).some((e) => e.type === "rail" || (e.type === "pot" && e.a))) v -= 1.5; if (r.events.some((e) => e.type === "pot" && goal.has(e.a))) v += 1.2;
    if (P.safe && r.get(0).in) { const opp = r.balls.filter((b) => b.in && b.id && !goal.has(b.id)).map((b) => b.id); v -= Math.min(1.2, pots(r, r.get(0).x, r.get(0).z, opp)[0]?.ease ?? 0); } if (!safe || v > safe.v) safe = { ...s, v }; if (safe.v > 3) break; }
  return wob(safe, 0.7);
}
/** Where to put the cue ball with ball in hand. */
export function bestPlace(world, legal, kitchen, skill, placeable, rnd = Math.random) { const T = world.T; let best = null; const N = 24 + skill * 90; for (let i = 0; i < N; i++) { const x = kitchen ? T.head - rnd() * (T.hx + T.head - T.R * 2) : (rnd() * 2 - 1) * (T.hx - T.R * 2), z = (rnd() * 2 - 1) * (T.hz - T.R * 2); if (!placeable(world, x, z, kitchen)) continue; const e = pots(world, x, z, legal)[0]?.ease ?? 0; if (!best || e > best.e) best = { x, z, e }; } return best ?? { x: T.head, z: 0, e: 0 }; }
