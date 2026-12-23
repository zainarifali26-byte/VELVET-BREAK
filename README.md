# Velvet Break

A 3D pool game that runs in the browser, works offline and has nothing to buy with real money.

Play: https://velvet-break.vercel.app

## What is in it

- **Real 8-ball and 9-ball.** A full rules referee, ball in hand, three-foul rule, spin (follow, draw, side) and cushions that react to it.
- **World Tour:** 12 cities, 120 opponents and a club boss in each city, with shot clocks, short aim lines and longer races.
- **240 trick shots** in 8 chapters. Every one is checked by playing its solution through the same physics as the game.
- **Cups, Quick Match, Beat the Clock, Practice** and a two player mode on one phone.
- **Shot of the day,** three small jobs a day, a daily gift and 64 trophies.
- **A shop with earned coins only:** 50 cues, cloths, table frames and ball sets. No ads, no real-money purchases.
- **Replays.** The physics is deterministic, so any shot can be watched again.
- Touch, mouse and keyboard. Portrait and landscape. Reduced motion, left-handed mode and three graphics levels.
- Installable PWA. The save stays on the device.
- A creator room for the developer, behind a code. Only a salted PBKDF2 hash is in the source.

## How it is made

- `src/sim/`: table shape, ball physics, rules and the computer player. No drawing code, so it can be tested in Node.
- `src/view/`: three.js stage. Tables, rooms, cues and every texture are drawn in code; there are no image or model files.
- `src/ui/`, `src/match.js`, `src/store.js`: screens, the match itself and the save file.
- `src/data/`: cities, opponents, shop, trophies and the trick shots.

## Develop

```bash
npm install
npm run dev
npm test             # physics and match checks
npm run build        # dist/ with the offline service worker
npm run build:itch   # dist-itch/ with relative paths for itch.io
```

Made by Zain Ali Arif · https://zainaliarif.com
