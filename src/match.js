// The table in play: aiming, shooting, the referee's decisions, the opponents and replays.
// It knows nothing about menus. Everything the player should read goes out through `hud`.
import { buildTable } from "./sim/table.js";
import { World, STEP } from "./sim/physics.js";
import { EightBall, NineBall, rackPositions, freeSpot, placeable } from "./sim/rules.js";
import { think, bestPlace } from "./sim/ai.js";

export const T = buildTable("pool");
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
const turn = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;
const VISIT = () => ({ pots: 0 });

/** What the cue ball will touch first, and where both balls go from there. */
export function predict(w, angle, len, legal) {
  const c = w.get(0), dx = Math.cos(angle), dz = Math.sin(angle), D = 2 * w.R; let t = Infinity, hit = null;
  for (const b of w.balls) { if (!b.in || !b.id) continue; const px = b.x - c.x, pz = b.z - c.z, k = px * dx + pz * dz; if (k <= 0) continue; const s2 = px * px + pz * pz - k * k; if (s2 >= D * D) continue; const q = k - Math.sqrt(D * D - s2); if (q < t) { t = q; hit = b; } }
  const lx = dx > 0 ? (T.hx - w.R - c.x) / dx : dx < 0 ? (-T.hx + w.R - c.x) / dx : Infinity, lz = dz > 0 ? (T.hz - w.R - c.z) / dz : dz < 0 ? (-T.hz + w.R - c.z) / dz : Infinity, wall = Math.min(lx, lz);
  if (wall < t) { t = wall; hit = null; } t = Math.max(0, t);
  const o = { x: c.x + dx * w.R, z: c.z + dz * w.R, hx: c.x + dx * t, hz: c.z + dz * t, id: hit?.id ?? null, bad: false };
  if (hit) { const nx = (hit.x - o.hx) / D, nz = (hit.z - o.hz) / D, cut = nx * dx + nz * dz, tx = dx - nx * cut, tz = dz - nz * cut; o.bad = !!legal && !legal.includes(hit.id); o.ob = { x: hit.x + nx * w.R, z: hit.z + nz * w.R, x2: hit.x + nx * (w.R + len * cut), z2: hit.z + nz * (w.R + len * cut) }; if (Math.hypot(tx, tz) > 0.05) o.cb = { x2: o.hx + tx * len * 0.7, z2: o.hz + tz * len * 0.7 }; }
  else { const sx = lx < lz ? -1 : 1, sz = lx < lz ? 1 : -1; o.cb = { x2: o.hx + dx * sx * len * 0.8, z2: o.hz + dz * sz * len * 0.8 }; }
  return o;
}

export class Table {
  constructor(stage, audio, hud) { Object.assign(this, { stage, audio, hud, world: new World(T), state: "idle", angle: 0, power: 0, side: 0, top: 0, legal: null, view: "cue", cue: { power: 2, aim: 2, spin: 2, focus: 2 }, acc: 0, t: 0, set: "classic", slow: 1, guide: true, cheat: {} }); }
  // ---------- setting up
  /** game: { kind: "match"|"puzzle"|"sprint"|"practice", ... } */
  start(game, set) {
    this.stop(); this.set = set; this.game = game; this.log = null; this.clock = null; this.side = this.top = this.power = 0; this.visit = VISIT(); this.fouls = 0;
    if (game.kind === "match") { game.score = [0, 0]; game.rack = 0; this.newRack(); }
    else if (game.kind === "puzzle") this.setPuzzle();
    else if (game.kind === "sprint") { game.time = 90; game.points = 0; game.chain = 0; game.live = false; this.firstShot = true; this.fill("eight"); this.toPlace("kitchen"); }
    else { this.fill(game.mode ?? "eight"); this.toPlace("any"); }
    this.stage.view.pitch = 0.34; this.stage.camera(this.camView(), this.world.get(0), 0, true);
  }
  stop() { this.state = "idle"; this.gen = null; this.game = null; this.rp = null; this.stage.showAim(null); this.stage.showMark(null); this.stage.highlight([], 0); this.stage.hideCue(); }
  fresh() { this.world = new World(T); this.world.onEvent = (e) => this.sound(e); return this.world; }
  fill(mode) { const w = this.fresh(); w.add(0, T.head, 0); for (const [id, x, z] of rackPositions(T, mode)) w.add(id, x, z); this.stage.setBalls(w, this.set); this.audio.rack?.(); }
  newRack() { const g = this.game; g.rack++; this.fill(g.mode); this.ref = g.mode === "nine" ? new NineBall() : new EightBall(); const first = g.breaker ?? 0; this.ref.turn = g.rack % 2 ? first : 1 - first; this.visit = VISIT(); this.changes = 0; this.rackFouls = 0; this.next({ hand: "kitchen", first: true }); }
  setPuzzle() { const L = this.game.level, w = this.fresh(); w.add(0, ...L.cue); for (const [id, x, z] of L.balls) w.add(id, x, z); this.stage.setBalls(w, this.set); this.game.left = L.shots; this.side = this.top = 0; const t = L.balls[0]; this.aimAtLow(); this.angle = Math.atan2(t[2] - L.cue[1], t[1] - L.cue[0]); this.hud.puzzle(this.game); this.toAim(); }
  retry() { this.game.tries = (this.game.tries ?? 0) + 1; this.setPuzzle(); }
  // ---------- whose turn, and from where
  me() { return this.game?.kind !== "match" || this.game.players[this.ref.turn].human; }
  next({ hand, first } = {}) {
    const g = this.game; this.side = this.top = 0; this.power = 0; this.legal = this.ref.legal(this.world); this.hud.turn(this, first);
    if (g.clock && this.me()) this.clock = g.clock + this.cue.focus * 0.5; else this.clock = null;
    if (this.me()) { this.aimAtBest(); hand ? this.toPlace(hand) : this.toAim(); } else this.toThink(hand);
  }
  aimAtBest() { const c = this.world.get(0), list = (this.legal ?? this.world.balls.filter((b) => b.in && b.id).map((b) => b.id)).map((i) => this.world.get(i)).filter((b) => b?.in); if (!c.in || !list.length) return; const b = list.reduce((m, x) => (Math.hypot(x.x - c.x, x.z - c.z) < Math.hypot(m.x - c.x, m.z - c.z) ? x : m)); this.angle = Math.atan2(b.z - c.z, b.x - c.x); }
  revive(kitchen) { const c = this.world.get(0); if (!c.in || !placeable(this.world, c.x, c.z, kitchen)) { const [x, z] = freeSpot(this.world, T.head, 0, -1); Object.assign(c, { x, z, y: 0, in: true, pocket: -1, vx: 0, vz: 0, wx: 0, wy: 0, wz: 0, moving: false }); this.stage.sync(this.world, 0); } }
  toPlace(hand) { this.hand = hand; this.revive(hand === "kitchen"); this.state = "place"; this.placed = false; this.wasView ??= this.view; this.aimAtBest(); this.hud.place(hand); }
  donePlace() { if (this.state === "place") { this.wasView = null; this.aimAtBest(); this.toAim(); } }
  toAim() { this.hand = null; this.state = "aim"; this.power = 0; this.hud.aim(this); }
  // ---------- the player's hands
  drag(dx, dy, x, z) { if (this.state !== "aim" || !this.me()) return; const s = this.sens ?? 1, slow = clamp(Math.abs(dx) / 9, 0.22, 1); if (this.stage.view.mode === "top" && x !== undefined) { const c = this.world.get(0), a = Math.atan2(z - c.z, x - c.x); if (this.lastA != null) this.angle += turn(this.lastA, a) * 0.85; this.lastA = a; } else { this.angle += dx * 0.0042 * s * slow; this.stage.view.pitch = clamp(this.stage.view.pitch + dy * 0.004, 0.13, 1.25); } }
  fine(d) { if (this.state === "aim" && this.me()) this.angle += d; }
  point(x, z) { if (this.state !== "aim" || !this.me()) return; const c = this.world.get(0); if (Math.hypot(x - c.x, z - c.z) > T.R * 2) this.want = Math.atan2(z - c.z, x - c.x); }
  move(x, z) { if (this.state !== "place") return; const c = this.world.get(0), k = this.hand === "kitchen", nx = clamp(x, -T.hx + T.R * 1.05, k ? T.head : T.hx - T.R * 1.05), nz = clamp(z, -T.hz + T.R * 1.05, T.hz - T.R * 1.05); if (placeable(this.world, nx, nz, k)) { c.x = nx; c.z = nz; this.placed = true; } }
  spin(side, top) { const m = 0.55 + 0.045 * this.cue.spin, r = Math.hypot(side, top); if (r > 1) { side /= r; top /= r; } this.side = side * m; this.top = top * m; }
  speed(p = this.power) { const max = 5.2 + this.cue.power * 0.34, k = this.ref?.breaking ? 1.24 : 1; return (0.28 + Math.pow(p, 1.55) * max) * k; }
  shoot() { if (this.state === "place") this.donePlace(); if (this.state !== "aim" || !this.me() || this.power < 0.03) return false; this.play({ angle: this.angle, speed: this.speed(), side: this.side, top: this.top, power: this.power }); return true; }
  /** The cue comes through, then the balls take over. */
  play(s) { this.want = null; this.angle = s.angle; this.shot = s; this.pull = s.power ?? clamp(s.speed / 8, 0.12, 1); this.state = "strike"; this.t = 0; this.clock = null; this.stage.showAim(null); this.stage.highlight([], 0); this.hud.shot(this); }
  strike() { const w = this.world, s = this.shot; if (!this.rp) this.log = { world: w.clone(), shot: { ...s }, set: this.set }; w.events = []; this.audio.cue(clamp(s.speed / 9, 0, 1)); this.audio.buzz(12 + s.speed * 3); { const c = w.get(0); this.stage.fx.chalk(c.x - Math.cos(s.angle) * T.R, T.R, c.z - Math.sin(s.angle) * T.R, s.angle, clamp(s.speed / 8, 0, 1)); } w.strike(0, s.angle, s.speed, s.side, s.top); this.state = "roll"; this.t = 0; this.acc = 0; this.still = 0; if (s.speed > 6.5 && this.stage.fx.on) this.stage.shake = 0.012; }
  sound(e) { if (this.mute) return; if (e.type === "ball") this.audio.ball(e.v); else if (e.type === "rail") this.audio.rail(e.v); else if (e.type === "pot") { this.audio.pot(e.v); this.audio.buzz(18); this.stage.potFx(e.a, this.world.get(e.a).pocket, this.set); if (!this.rp) this.hud.potted?.(e.a, this); } }
  // ---------- opponents
  toThink(hand) { this.state = "think"; this.t = 0; const p = this.game.players[this.ref.turn], w = this.world; if (hand) { this.revive(hand === "kitchen"); const at = bestPlace(w, this.legal, hand === "kitchen", p.skill, placeable), c = w.get(0); this.to = { x: at.x, z: at.z, fx: c.x, fz: c.z }; } else this.to = null; this.gen = null; this.plan = null; this.aimAtBest(); }
  thinkOn(dt) {
    this.t += dt; if (this.to) { const k = ease(clamp(this.t / 0.6, 0, 1)), c = this.world.get(0); c.x = this.to.fx + (this.to.x - this.to.fx) * k; c.z = this.to.fz + (this.to.z - this.to.fz) * k; if (k < 1) return; this.to = null; this.aimAtBest(); }
    const p = this.game.players[this.ref.turn]; this.gen ??= think(this.world, this.legal, p.skill, { breaking: this.ref.breaking, nextLegal: this.game.mode === "nine" ? (w) => this.ref.legal(w) : (w, id) => { const r = this.ref; if (r.group[r.turn]) return r.legal(w); const g = id < 8; return w.balls.filter((b) => b.in && b.id && b.id !== 8 && b.id < 8 === g).map((b) => b.id); } });
    if (!this.plan) { const end = performance.now() + 7; while (performance.now() < end) { const r = this.gen.next(); if (r.done) { this.plan = r.value; this.a0 = this.angle; this.t2 = 0; break; } } if (!this.plan) return; }
    if (this.t < 0.8) return; this.t2 += dt; const swing = ease(clamp(this.t2 / 0.75, 0, 1)); this.angle = this.a0 + turn(this.a0, this.plan.angle) * swing; const pw = clamp(this.plan.speed / 9, 0.12, 1); this.power = this.t2 < 0.85 ? 0 : pw * ease(clamp((this.t2 - 0.85) / 0.55, 0, 1)); if (this.t2 > 1.55) { const s = this.plan; this.gen = this.plan = null; this.play({ ...s, side: s.side ?? 0, top: s.top ?? 0, power: pw }); }
  }
  // ---------- after the balls stop
  finish() {
    const w = this.world, ev = w.events, g = this.game; if (this.rp) return this.endReplay();
    const pots = ev.filter((e) => e.type === "pot" && e.a).map((e) => e.a), first = ev.find((e) => e.type === "ball" && (e.a === 0 || e.b === 0)), hit = first ? first.a || first.b : null;
    const fancy = pots.map((id) => { const p = ev.findIndex((e) => e.type === "pot" && e.a === id), pre = ev.slice(0, p); return { id, bank: pre.some((e) => e.type === "rail" && e.a === id && !e.jaw), combo: hit !== null && hit !== id }; });
    if (g.kind === "match") this.afterMatch(ev, pots, fancy); else if (g.kind === "puzzle") this.afterPuzzle(ev, pots); else if (g.kind === "sprint") this.afterSprint(ev, pots, fancy); else this.afterPractice(pots);
  }
  respot(id) { const b = this.world.get(id), [x, z] = freeSpot(this.world, T.foot, 0, 1); Object.assign(b, { x, z, in: true, pocket: -1, vx: 0, vz: 0, wx: 0, wy: 0, wz: 0, moving: false }); this.stage.sync(this.world, 0); }
  afterMatch(ev, pots, fancy) {
    const g = this.game, p = this.ref.turn, wasBreak = this.ref.breaking, R = this.ref.judge(this.world, ev, this.legal), human = g.players[p].human;
    if (R.respot8) this.respot(8); if (R.respot9) this.respot(9); if (R.foul) { this.audio.foul(); if (human) { this.fouls++; this.rackFouls++; } }
    this.visit.pots += R.foul ? 0 : pots.length; this.hud.result({ R, p, human, pots, fancy: R.foul || wasBreak ? [] : fancy, wasBreak, visit: this.visit.pots, table: this });
    if (R.win !== null) { g.score[R.win]++; const over = g.score[R.win] >= g.raceTo; const runout = R.win === p && !R.foul && !this.changes; this.state = "wait"; this.after(1.1, () => { this.hud.rackEnd({ winner: R.win, over, runout, ace: g.mode === "nine" && wasBreak && R.win === p, table: this }); }); return; }
    if (!R.again) { this.visit = VISIT(); this.changes++; }
    this.state = "wait"; this.after(R.foul ? 1.15 : 0.35, () => this.next({ hand: R.hand === "any" ? "any" : null }));
  }
  afterPuzzle(ev, pots) {
    const g = this.game, L = g.level, w = this.world, on = (i) => w.get(i).in, cue = on(0), bad = (L.avoid ?? []).some((i) => !on(i)); g.left--; const need = L.target ? [L.target] : L.balls.map((b) => b[0]).filter((i) => !(L.avoid ?? []).includes(i)), done = need.every((i) => !on(i)), first = ev.find((e) => e.type === "ball" && (e.a === 0 || e.b === 0)), hit = first ? first.a || first.b : null;
    let why = null; if (!cue) why = "The cue ball went down"; else if (bad) why = "That ball had to stay"; else if (L.first && hit !== L.first) why = `Hit the ${L.first} first`; else if (L.order && !hit) why = "No ball hit"; else if (L.order && hit !== this.low) why = `The ${this.low} was next`; else if (L.rail && done && !this.usedRail(ev, need[0])) why = "It has to touch a cushion first"; else if (!done && g.left <= 0) why = pots.length ? "Out of shots" : "So close";
    this.state = "wait"; this.after(0.45, () => { if (why) { this.audio.foul(); this.hud.puzzleFail(why, g); } else if (done) this.hud.puzzleDone(g); else { this.power = 0; this.aimAtLow(); this.hud.puzzle(g); this.toAim(); } });
  }
  usedRail(ev, id) { const p = ev.findIndex((e) => e.type === "pot" && e.a === id); return ev.slice(0, p).some((e) => e.type === "rail" && !e.jaw); }
  aimAtLow() { this.legal = null; const keep = this.game?.level?.avoid ?? [], on = this.world.balls.filter((b) => b.in && b.id && !keep.includes(b.id)).map((b) => b.id); this.low = Math.min(...on); if (this.game.level.order) this.legal = [this.low]; else this.legal = this.game.level.first ? [this.game.level.first] : on; this.aimAtBest(); }
  afterSprint(ev, pots, fancy) {
    const g = this.game, down = !this.world.get(0).in; let add = 0; this.state = "wait"; if (this.firstShot) { this.firstShot = false; fancy = []; } if (pots.length && !down) { g.chain++; add = pots.reduce((n, id) => n + 40 + (fancy.find((f) => f.id === id)?.bank ? 40 : 0) + (fancy.find((f) => f.id === id)?.combo ? 30 : 0), 0) * Math.min(5, g.chain); g.points += add; g.time = Math.min(120, g.time + pots.length * 4); } else { g.chain = 0; if (down) { g.time -= 8; this.audio.foul(); } }
    this.hud.sprint(g, { add, down, pots, fancy }); if (g.time <= 0) return; const left = this.world.balls.filter((b) => b.in && b.id).length; if (!left) { g.points += 500; g.time += 15; this.firstShot = true; this.fill("eight"); this.hud.toast("Table cleared! +500"); return this.toPlace("kitchen"); } this.power = 0; if (down) this.toPlace("any"); else { this.toAim(); this.aimAtBest(); }
  }
  afterPractice() { const w = this.world; if (!w.get(0).in) return this.toPlace("any"); if (!w.balls.some((b) => b.in && b.id)) { this.fill(this.game.mode ?? "eight"); return this.toPlace("any"); } this.toAim(); }
  /** Practice only: take the last shot back. */
  undo() { if (this.game?.kind !== "practice" || !this.log || this.state === "roll") return; const w = this.log.world.clone(); w.onEvent = (e) => this.sound(e); this.world = w; this.stage.setBalls(w, this.set); this.angle = this.log.shot.angle; this.log = null; this.toAim(); }
  after(s, f) { this.wait = { s, f }; }
  // ---------- replays: the physics is exact, so the same strike gives the same shot
  replay(log = this.log, done) { if (!log || this.state === "roll" || this.rp) return false; this.rp = { back: this.world, state: this.state, wait: this.wait, done, angle: this.angle }; this.wait = null; const w = log.world.clone(); w.onEvent = (e) => this.sound(e); this.world = w; this.stage.setBalls(w, log.set); this.stage.view.t = 0; this.hud.replay(true); this.play({ ...log.shot }); return true; }
  endReplay() { const r = this.rp; if (!r) return; this.rp = null; this.world = r.back; this.stage.setBalls(this.world, this.set); this.angle = r.angle; this.state = r.state; this.wait = r.wait; this.stage.hideCue(); this.hud.replay(false); r.done?.(); if (this.state === "aim") this.hud.aim(this); }
  // ---------- one frame
  camView() { const v = this.stage.view, s = this.state; v.dist = 1;
    if (!this.game) v.mode = "orbit"; else if (this.rp) { v.mode = this.t < 0.001 || this.state === "strike" ? "cue" : "watch"; v.yaw = this.angle + (this.state === "roll" ? 0.35 + this.t * 0.06 : 0); }
    else if (this.view === "top" || s === "place") v.mode = "top"; else if (s === "aim" || s === "strike") { v.mode = this.me() ? "cue" : "watch"; v.yaw = this.angle; } else if (s === "roll" && !this.follow) { if (v.mode !== "watch") { v.mode = "watch"; v.yaw = this.angle; } } else if (s === "think") { if (v.mode !== "watch") { v.mode = "watch"; v.yaw = this.angle; } } return v; }
  update(dt) {
    const w = this.world, st = this.stage, g = this.game; this.clockT = (this.clockT ?? 0) + dt; if (!g) { st.camera(this.camView(), { x: 0, z: 0 }, dt); return; } if (this.paused) { st.camera(st.view, w.get(0), dt); return; }
    if (this.wait) { this.wait.s -= dt; if (this.wait.s <= 0) { const f = this.wait.f; this.wait = null; f(); if (!this.game) return; } }
    if (g.kind === "sprint" && !this.rp) { if (this.state === "roll" || g.live) { g.live = true; g.time -= dt; this.hud.time(g.time); if (g.time <= 0 && this.state !== "roll" && this.state !== "strike" && !g.ended) { g.ended = true; this.state = "over"; this.hud.sprintEnd(g); } } }
    if (this.clock !== null && (this.state === "aim" || this.state === "place")) { const b = Math.ceil(this.clock); this.clock -= dt; this.hud.clock(this.clock, g.clock); if (Math.ceil(this.clock) < b && b <= 5) this.audio.tick(); if (this.clock <= 0) { this.clock = null; this.timeUp(); } }
    if (this.state === "aim") { if (this.want != null) { const d = turn(this.angle, this.want); this.angle += d * (1 - Math.exp(-14 * dt)); if (Math.abs(d) < 0.0006) this.want = null; } this.showAim(); st.poseCue(w.get(0).x, w.get(0).z, this.angle, this.power + 0.03 + 0.012 * Math.sin(this.clockT * 2.2) * (this.power < 0.02 ? 1 : 0), this.side, this.top); st.showMark(null); st.highlight(this.targets(), this.clockT); }
    else if (this.state === "place") { const c = w.get(0); st.showAim(null); st.hideCue(); st.showMark(c.x, c.z); st.highlight(this.targets(), this.clockT); }
    else if (this.state === "think") { this.thinkOn(dt); if (this.state === "think") { const c = w.get(0); st.showMark(null); if (!this.to) st.poseCue(c.x, c.z, this.angle, this.power + 0.04, 0, 0); } }
    else if (this.state === "strike") { this.t += dt; const back = this.rp ? 0.45 : 0, c = w.get(0), k = clamp((this.t - back) / 0.085, 0, 1); st.poseCue(c.x, c.z, this.angle, this.t < back ? this.pull * ease(this.t / back) : this.pull * (1 - k * k) - 0.03 * k, this.shot.side, this.shot.top); if (k >= 1) this.strike(); }
    else if (this.state === "roll") { this.t += dt; if (this.t > 0.28) st.hideCue(); const rate = this.slow * (this.rp ? 0.55 : this.fast ? 3 : this.t > 7 ? 1.8 : 1); this.acc = Math.min(this.acc + dt * rate, 0.12); let n = 0; while (this.acc >= STEP && w.moving()) { w.step(); this.acc -= STEP; n++; } st.sync(w, n * STEP); if (!w.moving()) { this.still += dt; if (this.still > 0.42) { w.settle(0.01); this.finish(); if (!this.game) return; } } }
    if (this.state !== "roll") st.sync(this.world, dt * (this.state === "strike" ? 0 : 1)); st.camera(this.camView(), this.world.get(0), dt);
  }
  targets() { if (!this.legal || !this.me() || this.legal.length > 7 || this.game.kind === "sprint" || this.game.kind === "practice") return []; return this.legal.map((i) => this.world.get(i)).filter((b) => b?.in); }
  showAim() { const len = this.guide ? (this.game.short ? 0.09 : 0.1 + this.cue.aim * 0.045) * (this.cheat.line ? 9 : 1) : 0.05; this.stage.showAim(predict(this.world, this.angle, len, this.legal)); }
  timeUp() { this.hud.toast("Time!"); this.audio.foul(); this.ref.turn = 1 - this.ref.turn; this.ref.hand = "any"; if (this.ref.breaking) this.ref.breaking = false; this.fouls++; this.changes++; this.visit = VISIT(); this.next({ hand: "any" }); }
}
