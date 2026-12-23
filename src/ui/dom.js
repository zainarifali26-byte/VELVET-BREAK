// Small helpers for the screens: safe text, icons, balls, pop-ups that keep the keyboard focus, and messages.
import { BALL_SETS } from "../view/paint.js";
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const num = (n) => Math.round(n).toLocaleString("en-US");
const P = { back: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", menu: "M5 7h14M5 12h14M5 17h14", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z", top: "M4 6h16v12H4zM12 6v12", cue: "M4 20L20 4M14 6l4 4", cup: "M7 4h10v5a5 5 0 01-10 0zM7 5H4v2a3 3 0 003 3M17 5h3v2a3 3 0 01-3 3M12 14v4M8 20h8", chart: "M5 20V11M12 20V5M19 20v-6", gear: "M12 9a3 3 0 100 6 3 3 0 000-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1", undo: "M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-2", replay: "M4 12a8 8 0 108-8 8 8 0 00-6 3L4 9M4 4v5h5", lock: "M6 11h12v9H6zM9 11V8a3 3 0 016 0v3" };
export const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
export const coin = `<i class="coin" aria-hidden="true"></i>`;
export const ballColor = (id, set = "classic") => (BALL_SETS[set] ?? BALL_SETS.classic).cols[id > 8 ? id - 8 : id] ?? "#f7f0de";
export const ball = (id, off, set) => (id ? `<i class="ball ${id > 8 ? "stripe" : ""} ${off ? "off" : ""}" style="--c:${ballColor(id, set)}" data-ball="${id}">${id}</i>` : `<i class="ball plain"></i>`);
const FACE = ["#1f6fc4", "#b3202c", "#17663f", "#6a3a9a", "#c2641c", "#0d6c7a", "#8c2a5a", "#5b4632"];
export const face = (name, img) => { const h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), w = name.replace(/^(The|Master|Madame|Monsieur|Ustad|Auntie|Dona) /, ""); return `<span class="face" style="--c:${FACE[h % FACE.length]}" aria-hidden="true">${img ? `<img src="${img}" alt="" />` : esc(w[0] ?? "?")}</span>`; };
export const stars = (n, of = 3) => `<span class="st" aria-label="${n} of ${of} stars">${"★".repeat(n)}${"☆".repeat(of - n)}</span>`;
let tm; export function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(tm); tm = setTimeout(() => e.classList.remove("on"), 2600); }
/** pop(html, {button: fn}) opens a dialog. Escape runs `esc`. Focus goes in and comes back. */
let openPop = null; export function closePop() { if (!openPop) return; const o = openPop; openPop = null; o.el.remove(); removeEventListener("keydown", o.key, true); if (o.back?.isConnected) o.back.focus({ preventScroll: true }); }
export function pop(html, acts = {}, { label = "Message", esc: onEsc, ready } = {}) {
  closePop(); const el = document.createElement("div"); el.className = "pop"; el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`; const back = document.activeElement; $("#pop").append(el);
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (!b || b.getAttribute("aria-disabled") === "true") { if (e.target === el && onEsc) onEsc(); return; } acts[b.dataset.do]?.(b); });
  const key = (e) => { if (e.key === "Escape" && onEsc) { e.stopPropagation(); e.preventDefault(); onEsc(); } if (e.key !== "Tab") return; const f = [...el.querySelectorAll("button,input")].filter((x) => x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } };
  addEventListener("keydown", key, true); openPop = { el, back, key }; (el.querySelector("[data-first]") ?? el.querySelector(".btn"))?.focus({ preventScroll: true }); ready?.(el); return el;
}
export const popOpen = () => !!openPop;
