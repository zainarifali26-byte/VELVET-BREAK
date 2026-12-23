// Rules for every match type. The referee reads the events of one shot and says what happens next.
// Players are 0 and 1. Solids 1-7, stripes 9-15, the eight is 8, the cue ball is 0.
const other = (p) => 1 - p;
export const groupOf = (id) => (id === 8 ? "eight" : id < 8 ? "solid" : "stripe");

export function rackPositions(T, mode, rnd = Math.random) {
  const R = T.R, d = R * 2.0012, row = d * Math.sqrt(3) / 2, x0 = T.foot, out = [], j = () => (rnd() - 0.5) * R * 0.0012;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  if (mode === "nine") { // diamond, 1 in front, 9 in the middle
    const rest = shuffle([2, 3, 4, 5, 6, 7, 8]); let k = 0;
    [1, 2, 3, 2, 1].forEach((n, r) => { for (let c = 0; c < n; c++) { const id = r === 0 ? 1 : r === 2 && c === 1 ? 9 : rest[k++]; out.push([id, x0 + r * row + j(), (c - (n - 1) / 2) * d + j()]); } });
    return out;
  }
  const sol = shuffle([1, 2, 3, 4, 5, 6, 7]), str = shuffle([9, 10, 11, 12, 13, 14, 15]), flip = rnd() < 0.5, slots = Array(15).fill(null);
  slots[4] = 8; slots[10] = flip ? sol.pop() : str.pop(); slots[14] = flip ? str.pop() : sol.pop(); const rest = shuffle([...sol, ...str]); for (let i = 0; i < 15; i++) if (slots[i] === null) slots[i] = rest.pop();
  let i = 0; for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++, i++) out.push([slots[i], x0 + r * row + j(), (c - r / 2) * d + j()]);
  return out;
}

export class EightBall {
  constructor() { this.turn = 0; this.group = [null, null]; this.breaking = true; this.winner = null; this.hand = "kitchen"; this.call = false; }
  left(world, p) { const g = this.group[p]; return g ? world.balls.filter((b) => b.in && b.id && groupOf(b.id) === g).length : 7; }
  /** Balls the player may hit first. */
  legal(world, p = this.turn) { const on = world.balls.filter((b) => b.in && b.id), g = this.group[p]; if (this.breaking) return on.map((b) => b.id); if (!g) return on.filter((b) => b.id !== 8).map((b) => b.id); const mine = on.filter((b) => groupOf(b.id) === g).map((b) => b.id); return mine.length ? mine : [8]; }
  judge(world, events, legalBefore) {
    const p = this.turn, first = events.find((e) => e.type === "ball" && (e.a === 0 || e.b === 0)), hit = first ? (first.a === 0 ? first.b : first.a) : null, pots = events.filter((e) => e.type === "pot").map((e) => e.a), off = events.filter((e) => e.type === "off").map((e) => e.a);
    const scratch = pots.includes(0) || off.includes(0), sunk = pots.filter((i) => i), after = first ? events.indexOf(first) : 0, rail = events.slice(after).some((e) => e.type === "rail") || sunk.length > 0;
    const R = { pots: sunk, foul: null, again: false, win: null, notes: [] }; const wasBreak = this.breaking; this.breaking = false;
    if (scratch) R.foul = "Cue ball potted"; else if (off.length) R.foul = "Ball off the table"; else if (hit === null) R.foul = "No ball hit"; else if (!legalBefore.includes(hit)) R.foul = hit === 8 ? "Hit the 8 first" : "Wrong ball first"; else if (!wasBreak && !rail) R.foul = "No cushion after contact";
    if (sunk.includes(8) || off.includes(8)) {
      if (wasBreak) { R.respot8 = true; R.notes.push("The 8 goes back on its spot"); if (!R.foul) R.again = true; }
      else { const fair = !R.foul && legalBefore.length === 1 && legalBefore[0] === 8; R.win = fair ? p : other(p); this.winner = R.win; R.notes.push(fair ? "The 8 is down!" : R.foul ? "Foul on the 8" : "The 8 went down too early"); return R; }
    }
    const nums = sunk.filter((i) => i !== 8);
    if (!wasBreak && !this.group[p] && !R.foul && nums.length) { const g = groupOf(hit === 8 ? nums[0] : nums.find((i) => groupOf(i) === groupOf(hit)) ?? nums[0]); this.group[p] = g; this.group[other(p)] = g === "solid" ? "stripe" : "solid"; R.assigned = g; }
    if (!R.foul && nums.length) R.again = wasBreak || nums.some((i) => groupOf(i) === this.group[p]);
    if (!R.again || R.foul) { this.turn = other(p); R.again = false; } this.hand = R.foul ? "any" : null; R.hand = this.hand; R.turn = this.turn; return R;
  }
}

export class NineBall {
  constructor() { this.turn = 0; this.breaking = true; this.winner = null; this.hand = "kitchen"; this.fouls = [0, 0]; }
  legal(world) { const on = world.balls.filter((b) => b.in && b.id).map((b) => b.id); return on.length ? [Math.min(...on)] : []; }
  judge(world, events, legalBefore) {
    const p = this.turn, first = events.find((e) => e.type === "ball" && (e.a === 0 || e.b === 0)), hit = first ? (first.a === 0 ? first.b : first.a) : null, pots = events.filter((e) => e.type === "pot").map((e) => e.a), off = events.filter((e) => e.type === "off").map((e) => e.a), sunk = pots.filter((i) => i);
    const rail = events.slice(first ? events.indexOf(first) : 0).some((e) => e.type === "rail") || sunk.length > 0, R = { pots: sunk, foul: null, again: false, win: null, notes: [] }; this.breaking = false;
    if (pots.includes(0) || off.includes(0)) R.foul = "Cue ball potted"; else if (off.length) R.foul = "Ball off the table"; else if (hit === null) R.foul = "No ball hit"; else if (hit !== legalBefore[0]) R.foul = `Hit the ${legalBefore[0]} first`; else if (!rail) R.foul = "No cushion after contact";
    if (sunk.includes(9) || off.includes(9)) { if (R.foul) { R.respot9 = true; R.notes.push("The 9 goes back on its spot"); } else { R.win = p; this.winner = p; R.notes.push("The 9 is down!"); return R; } }
    if (R.foul) { if (++this.fouls[p] >= 3) { R.win = other(p); this.winner = R.win; R.notes.push("Three fouls in a row"); return R; } } else this.fouls[p] = 0;
    R.again = !R.foul && sunk.length > 0; if (!R.again) this.turn = other(p); this.hand = R.foul ? "any" : null; R.hand = this.hand; R.turn = this.turn; return R;
  }
}

/** Finds a free place for a ball near a spot (used for the cue ball and for respotting). */
export function freeSpot(world, x, z, dir = 1) { const { R, hx, hz } = world.T, ok = (px, pz) => Math.abs(px) < hx - R * 1.02 && Math.abs(pz) < hz - R * 1.02 && world.balls.every((b) => !b.in || Math.hypot(b.x - px, b.z - pz) > 2 * R * 1.003);
  for (let r = 0; r < 60; r++) for (let k = 0; k < (r ? 12 : 1); k++) { const a = (k / 12) * Math.PI * 2, px = x + dir * r * R * 0.5 * Math.cos(a), pz = z + r * R * 0.5 * Math.sin(a); if (ok(px, pz)) return [px, pz]; } return [x, z]; }
export const placeable = (world, x, z, kitchen) => { const { R, hx, hz, head } = world.T; return Math.abs(x) <= hx - R && Math.abs(z) <= hz - R && (!kitchen || x <= head) && world.balls.every((b) => !b.in || b.id === 0 || Math.hypot(b.x - x, b.z - z) > 2 * R * 1.002) && world.T.pockets.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + R * 0.3); };
