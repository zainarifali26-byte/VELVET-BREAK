// The player's save: coins, level, what is owned, career progress, records and settings.
import { CITIES, CLOTHS, FRAMES, CUES, BALLS } from "./data/looks.js";
const KEY = "velvet-break.v1";
const FRESH = () => ({ v: 1, name: "Player", coins: 250, xp: 0, own: { cue: ["cue0"], cloth: ["house"], frame: ["house"], balls: ["classic"] }, use: { cue: "cue0", cloth: "house", frame: "house", balls: "auto" }, career: {}, puzzles: {}, trophies: {}, best: { clear: {}, streak: 0, break: 0 }, stats: { matches: 0, wins: 0, shots: 0, pots: 0, fouls: 0, streak: 0, breakPots: 0, runouts: 0, banks: 0, combos: 0, minutes: 0, cups: 0, aces: 0 }, daily: { last: "", streak: 0, shot: "", tasks: null }, seen: {}, creator: false, set: { sound: true, music: true, haptic: true, quality: "auto", guide: true, lefty: false, sens: 1, power: "slider", motion: !matchMedia("(prefers-reduced-motion: reduce)").matches } });
const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") merge(a[k], b[k]); else a[k] = b[k]; } return a; };
let D; try { D = merge(FRESH(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { D = FRESH(); }
export const save = D; const subs = new Set();
export const onSave = (f) => subs.add(f);
let tm; export function commit() { clearTimeout(tm); tm = setTimeout(write, 60); subs.forEach((f) => f()); }
function write() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* private mode: the game still runs */ } }
addEventListener("pagehide", write);
export function reset() { const keep = { ...D.set }; for (const k in D) delete D[k]; Object.assign(D, FRESH(), { set: keep }); write(); subs.forEach((f) => f()); }
// ---------- level: each one asks for a little more
export const need = (l) => 120 + (l - 1) * 45;
export function level(xp = D.xp) { let l = 1, x = xp; while (x >= need(l)) x -= need(l++); return { l, x, n: need(l) }; }
export function earn({ coins = 0, xp = 0 }) { const a = level().l; D.coins += coins; D.xp += xp; const b = level().l; let bonus = 0; for (let i = a + 1; i <= b; i++) bonus += 50 + i * 10; D.coins += bonus; commit(); return { up: b > a ? b : 0, bonus }; }
export const unlocked = (it) => D.creator || level().l >= (it.lvl ?? 1);
export const owns = (kind, id) => D.creator || D.own[kind].includes(id);
export function buy(kind, it) { if (owns(kind, it.id) || !unlocked(it) || D.coins < it.price) return false; D.coins -= it.price; D.own[kind].push(it.id); D.use[kind] = it.id; commit(); return true; }
export const LISTS = { cue: CUES, cloth: CLOTHS, frame: FRAMES, balls: BALLS };
export const myCue = () => CUES.find((c) => c.id === D.use.cue) ?? CUES[0];
export function lookFor(city) { const c = CLOTHS.find((x) => x.id === D.use.cloth), f = FRAMES.find((x) => x.id === D.use.frame); return { cloth: c?.hex ?? city.cloth, wood: f?.wood ?? city.wood, metal: f?.metal ?? city.metal, logo: "Velvet Break" }; }
export const setFor = (city) => (D.use.balls === "auto" ? city.set : D.use.balls);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const cityOpen = (i) => D.creator || i === 0 || (D.career[CITIES[i - 1].id]?.done ?? 0) >= 7;
