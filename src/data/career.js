// The World Tour: ten opponents in every city. The last one runs the club.
import { CITIES } from "./looks.js";
const NAMES = {
  lahore: "Bilal, Hamza, Sana, Faraz, Mehwish, Usman, Rabia, Tariq, Noman, Ustad Karim",
  istanbul: "Emre, Defne, Kerem, Selin, Baris, Ece, Onur, Leyla, Cem, Madame Yildiz",
  london: "Alfie, Priya, Callum, Imogen, Dex, Hattie, Rufus, Nadia, Barnaby, The Governor",
  paris: "Luc, Camille, Bastien, Odile, Hugo, Manon, Remy, Colette, Gaspard, Monsieur Noir",
  dubai: "Omar, Layla, Rashid, Hessa, Zayed, Mira, Salem, Noor, Khalid, The Falcon",
  mumbai: "Arjun, Tara, Rohan, Kavya, Dev, Isha, Vikram, Anaya, Kabir, Rani of the Rail",
  singapore: "Wei Ming, Hui Min, Jun Hao, Siti, Aaron, Xin Yi, Ravi, Mei Lin, Darren, Auntie Pearl",
  seoul: "Minjun, Jisoo, Taeho, Hana, Seojun, Yuna, Dongwook, Areum, Joon, Neon Baek",
  tokyo: "Haruto, Aoi, Ren, Sakura, Daiki, Yui, Kenji, Miho, Takumi, Master Hayashi",
  rio: "Thiago, Bianca, Caio, Larissa, Davi, Marina, Enzo, Luana, Rafael, Dona Celeste",
  newyork: "Marcus, Gia, Eddie, Rosa, Dante, Quinn, Sal, Imani, Theo, Nine Lives Nora",
  lasvegas: "Chase, Ruby, Vince, Scarlett, Ace, Dolly, Maddox, Vivian, Lucky Len, The Velvet King",
};
const BOSS = {
  lahore: "Learned the game under one lamp. Never misses a straight shot.", istanbul: "Pours tea between shots and leaves you nothing.", london: "Owns the building. Plays the cushions like a map.", paris: "Speaks once a night, when the last ball drops.",
  dubai: "Sees the whole table from above.", mumbai: "Four cushions, one ball, no sweat.", singapore: "Forty years behind this counter. Do not be fooled.", seoul: "Fast hands, loud lights, perfect speed.",
  tokyo: "Waits for one mistake. It is always yours.", rio: "Makes the cue ball dance home.", newyork: "Runs racks of nine for breakfast.", lasvegas: "Nobody has beaten the King on his own table.",
};
export const skillOf = (c, i) => { const k = (c * 10 + i) / 119, s = 0.1 + 0.82 * Math.pow(k, 0.85) + (i === 9 ? 0.05 : 0); return Math.min(0.97, s); };
/** Everything about one tour match. */
export function opponent(c, i) {
  const city = CITIES[c], names = NAMES[city.id].split(", "), boss = i === 9, mode = i % 3 === 2 ? "nine" : "eight", n = c * 10 + i;
  const twist = boss ? null : i === 4 ? "clock" : i === 6 && c > 0 ? "noguide" : i === 7 ? "theybreak" : null;
  return { c, i, city, name: names[i], boss, mode, raceTo: boss ? (c > 7 ? 3 : 2) : i === 8 ? 2 : 1, skill: skillOf(c, i), twist, line: boss ? BOSS[city.id] : "", coins: 40 + n * 6 + (boss ? 200 + c * 60 : 0), xp: 40 + n * 2 + (boss ? 80 : 0), cue: Math.min(49, 2 + Math.floor(n * 0.4)) };
}
export const TWIST = { clock: "10 second shot clock", noguide: "Short aim line", theybreak: "They break first" };
export const MODE = { eight: "8-ball", nine: "9-ball" };
export const CHAPTERS = [
  { name: "Straight Talk", text: "Pot the ball. Clean and simple.", icon: "line" }, { name: "Thin Cuts", text: "Hit less of the ball than you think.", icon: "cut" }, { name: "One After Another", text: "Clear the balls. One shot for each.", icon: "chain" }, { name: "Off the Cushion", text: "The straight road is closed. Use a rail.", icon: "bank" },
  { name: "The Messenger", text: "Hit the 1. It must send the 9 in.", icon: "combo" }, { name: "Leave the Eight", text: "Clear the table, but the 8 stays up.", icon: "eight" }, { name: "In Order", text: "Lowest number first, like a pro.", icon: "order" }, { name: "Impossible Shots", text: "Everything falls. One single shot.", icon: "star" },
];
export const CUPS = [
  { id: "copper", name: "Copper Cup", city: 2, skill: [0.18, 0.28, 0.4], coins: 250, xp: 120, lvl: 1, mode: "eight" }, { id: "silver", name: "Silver Cup", city: 4, skill: [0.35, 0.48, 0.6], coins: 500, xp: 200, lvl: 6, mode: "nine" },
  { id: "gold", name: "Gold Cup", city: 8, skill: [0.55, 0.68, 0.8], coins: 1000, xp: 320, lvl: 12, mode: "eight" }, { id: "velvet", name: "Velvet Cup", city: 11, skill: [0.75, 0.86, 0.95], coins: 2200, xp: 500, lvl: 20, mode: "nine" },
];
export const RIVALS = "Ivy, Marlon, Zoya, Pike, Odessa, Beck, Farida, Colt, Junie, Rook, Tamsin, Ezra, Paloma, Knox, Saira, Hollis, Bruno, Cleo".split(", ");
export const LEVELS = [["Rookie", 0.15], ["Regular", 0.38], ["Shark", 0.6], ["Pro", 0.8], ["Legend", 0.96]];
