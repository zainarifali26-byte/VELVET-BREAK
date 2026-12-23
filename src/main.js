// Velvet Break: starts everything and connects the screens, the table and the save file.
import { Stage, pickQuality } from "./view/stage.js";
import { Audio } from "./audio.js";
import { Table, T } from "./match.js";
import { Hud } from "./ui/hud.js";
import { Screens } from "./ui/screens.js";
import { $, popOpen } from "./ui/dom.js";
import { CITIES } from "./data/looks.js";
import { save, commit, myCue, lookFor, setFor, today } from "./store.js";

const canvas = $("#stage"), stage = new Stage(canvas, pickQuality(save.set.quality)), audio = new Audio(save.set); audio.haptic = save.set.haptic;
const app = { save, stage, audio, city: -1 };
const hud = new Hud(stage, audio, { pause: () => app.ui.pause(), result: (o) => app.ui.result(o), rackEnd: (o) => app.ui.rackEnd(o), pot: (id, t) => app.ui.pot(id, t), puzzleDone: (g) => app.ui.puzzleDone(g), puzzleFail: (w, g) => app.ui.puzzleFail(w, g), sprintEnd: (g) => app.ui.sprintEnd(g) });
const table = new Table(stage, audio, hud); hud.bind(table, save); Object.assign(app, { hud, table });
/** Moves the camera, table and room to another city. */
app.goto = (i, force) => { if (app.city === i && !force) return; app.city = i; stage.setCity(CITIES[i], T, lookFor(CITIES[i])); if (!table.game) app.showpiece(); };
app.relook = () => { stage.setLook(lookFor(CITIES[app.city])); if (!table.game) app.showpiece(); };
app.showpiece = () => { table.fill("eight"); stage.setBalls(table.world, setFor(CITIES[app.city])); };
app.useCue = (c = myCue()) => { stage.setCue(c); table.cue = c; };
app.settings = () => { const s = save.set; table.sens = s.sens; table.guide = s.guide; audio.setSfx(s.sound); audio.setMusic(s.music); audio.haptic = s.haptic; stage.fx.on = s.motion; document.documentElement.classList.toggle("still", !s.motion); };
app.settings(); table.view = save.seen.view ?? (innerHeight > innerWidth ? "top" : "cue");

const fit = () => stage.resize(innerWidth, innerHeight); addEventListener("resize", fit); fit();
const resting = []; for (let i = 0; i < CITIES.length; i++) resting.push(i);
app.goto(save.seen.city ?? 0); app.useCue(); app.ui = new Screens(app); hud.listen(canvas);
addEventListener("pointerdown", () => audio.unlock(), { capture: true }); addEventListener("keydown", () => audio.unlock(), { capture: true });
document.addEventListener("visibilitychange", () => { audio.pause(document.hidden); last = 0; if (document.hidden && table.game && !popOpen() && !table.rp) app.ui.pause(); });

let last = 0, ticked = 0; const step = (dt) => { hud.tickHold(); table.update(dt); };
function frame(now) { requestAnimationFrame(frame); const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; const raw = last ? (now - last) / 1000 : 0.016; last = now; step(dt); stage.render(dt); stage.watch(raw); if ((ticked += dt) > 30) { ticked = 0; save.stats.minutes += 0.5; commit(); } }
app.ui.home(); app.ui.newDay(today()); requestAnimationFrame((t) => { frame(t); $("#veil").classList.add("off"); });
// Test hook for the automatic checks (only when the page is opened with #test).
if (location.hash === "#test") window.VB = { app, table, stage, save, step };
if (import.meta.env.MODE === "production" && "serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
