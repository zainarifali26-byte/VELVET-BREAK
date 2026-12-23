// Trophies: each one reads the save file, so progress is always honest.
import { CITIES, CUES, CLOTHS, FRAMES, BALLS } from "./looks.js";
const sum = (o, f) => Object.values(o).reduce((n, v) => n + f(v), 0);
const T = (id, name, text, goal, now, coins = 100) => ({ id, name, text, goal, now, coins });
const step = (base, names, text, goals, now, coins) => goals.map((g, i) => T(`${base}${i}`, names[i], text(g), g, now, coins * (i + 1)));
export const starsTotal = (s) => sum(s.puzzles, (v) => v);
export const TROPHIES = [
  ...step("win", ["First Win", "Warming Up", "House Regular", "Table Owner", "Hall of Fame"], (g) => (g === 1 ? "Win a match" : `Win ${g} matches`), [1, 10, 30, 75, 150], (s) => s.stats.wins, 60),
  ...step("pot", ["Ten Down", "Hundred Club", "Five Hundred", "Pocket Magnet", "Ball Collector"], (g) => `Pot ${g} balls`, [10, 100, 500, 1500, 4000], (s) => s.stats.pots, 60),
  ...step("streak", ["Back to Back", "On Fire", "Untouchable"], (g) => `Win ${g} matches in a row`, [2, 5, 10], (s) => s.best.streak, 120),
  ...step("run", ["Nice Visit", "Long Visit", "Clean Sweep"], (g) => `Pot ${g} balls in one visit`, [3, 5, 8], (s) => s.best.break, 100),
  ...step("bank", ["Off the Wall", "Rail Rider", "Bank Manager"], (g) => `Pot ${g} bank ${g > 1 ? "shots" : "shot"}`, [1, 15, 60], (s) => s.stats.banks, 90),
  ...step("combo", ["Pass It On", "Chain Reaction", "Domino"], (g) => `Pot ${g} combination ${g > 1 ? "shots" : "shot"}`, [1, 15, 60], (s) => s.stats.combos, 90),
  ...step("bpot", ["Good Break", "Break Artist", "Thunder"], (g) => `Pot ${g} ${g > 1 ? "balls" : "ball"} from the break`, [1, 20, 80], (s) => s.stats.breakPots, 80),
  ...step("runout", ["Break and Run", "Again!", "Machine"], (g) => (g === 1 ? "Win a rack without giving up the table" : `Win ${g} racks in a single visit`), [1, 5, 20], (s) => s.stats.runouts, 200),
  ...step("ace", ["Golden Break", "Twice Golden"], (g) => (g === 1 ? "Pot the 9 on the break" : "Pot the 9 on the break twice"), [1, 2], (s) => s.stats.aces, 300),
  ...step("star", ["Sharp Eye", "Shot Maker", "Trick Star", "Shot Master", "Perfect Cue"], (g) => `Earn ${g} trick shot stars`, [15, 90, 240, 480, 720], starsTotal, 120),
  ...step("cup", ["Silverware", "Cup Hunter", "Full Cabinet"], (g) => (g === 1 ? "Win a cup" : `Win ${g} cups`), [1, 5, 15], (s) => s.stats.cups, 200),
  ...step("day", ["Three in a Row", "Whole Week", "Whole Month"], (g) => `Play ${g} days in a row`, [3, 7, 30], (s) => Math.max(s.daily.streak, s.daily.bestStreak ?? 0), 120),
  ...step("sprint", ["Quick Hands", "Speed Potter", "Lightning"], (g) => `Score ${g} in Beat the Clock`, [500, 1500, 3000], (s) => s.best.sprint ?? 0, 120),
  ...step("cue", ["New Cue", "Cue Rack", "Cue Room"], (g) => `Own ${g} cues`, [2, 12, 30], (s) => s.own.cue.length, 80),
  T("cloth", "Interior Designer", "Own 6 cloths", 6, (s) => s.own.cloth.length, 150), T("frame", "Fine Carpentry", "Own 5 frames", 5, (s) => s.own.frame.length, 150), T("balls", "Full Set", "Own 4 ball sets", 4, (s) => s.own.balls.length, 200),
  ...CITIES.map((c, i) => T(`city${i}`, `${c.name} Champion`, `Beat all ten players in ${c.name}`, 10, (s) => s.career[c.id]?.done ?? 0, 150 + i * 50)),
  T("tour", "World Champion", "Finish the whole World Tour", 120, (s) => sum(s.career, (v) => v.done ?? 0), 3000), T("all", "Everything in Its Place", "Own every cue, cloth, frame and ball set", CUES.length + CLOTHS.length + FRAMES.length + BALLS.length, (s) => s.own.cue.length + s.own.cloth.length + s.own.frame.length + s.own.balls.length, 5000),
];
export function claimable(save) { return TROPHIES.filter((t) => !save.trophies[t.id] && t.now(save) >= t.goal); }
// ---------- three small jobs a day
export const TASKS = [
  { id: "pot12", text: "Pot 12 balls", key: "pots", goal: 12, coins: 60 }, { id: "win2", text: "Win 2 matches", key: "wins", goal: 2, coins: 90 }, { id: "bank1", text: "Pot a bank shot", key: "banks", goal: 1, coins: 80 }, { id: "combo1", text: "Pot a combination", key: "combos", goal: 1, coins: 80 }, { id: "star6", text: "Earn 6 trick shot stars", key: "stars", goal: 6, coins: 70 },
  { id: "brk2", text: "Pot 2 balls from the break", key: "breakPots", goal: 2, coins: 70 }, { id: "play3", text: "Finish 3 matches", key: "matches", goal: 3, coins: 60 }, { id: "pot25", text: "Pot 25 balls", key: "pots", goal: 25, coins: 100 }, { id: "clean", text: "Win a match without a foul", key: "clean", goal: 1, coins: 100 },
];
export const GIFTS = [50, 75, 100, 125, 150, 200, 400];
