// node tools/icon.mjs   Draws the app icon as SVG and saves every PNG size with the installed Chrome.
// Needs puppeteer-core: set PUPPETEER_FROM to a package.json that has it.
import { createRequire } from "node:module"; import fs from "node:fs";
const pp = createRequire(process.env.PUPPETEER_FROM ?? import.meta.url)("puppeteer-core");
const art = (r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="c" cx=".42" cy=".3" r=".95"><stop offset="0" stop-color="#3f97ef"/><stop offset=".5" stop-color="#1f6fc4"/><stop offset="1" stop-color="#0c3568"/></radialGradient>
<radialGradient id="b" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="#5a606b"/><stop offset=".28" stop-color="#20232a"/><stop offset=".75" stop-color="#090a0d"/><stop offset="1" stop-color="#1b2836"/></radialGradient>
<radialGradient id="w" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f3ecdb"/><stop offset="1" stop-color="#d8cdb4"/></radialGradient>
<radialGradient id="s"><stop offset="0" stop-color="#04142b" stop-opacity=".75"/><stop offset=".7" stop-color="#04142b" stop-opacity=".4"/><stop offset="1" stop-color="#04142b" stop-opacity="0"/></radialGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="q" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfb4"/><stop offset=".5" stop-color="#d9b277"/><stop offset="1" stop-color="#8e6231"/></linearGradient></defs>
<rect width="512" height="512" rx="${r}" fill="url(#c)"/>
<g transform="rotate(45 418 94)"><rect x="399" y="-150" width="38" height="196" fill="url(#q)"/><rect x="399" y="46" width="38" height="30" fill="#fbf5e6"/><path d="M399 76h38v8a19 12 0 0 1-38 0z" fill="#8fc4ff"/></g>
<ellipse cx="262" cy="400" rx="186" ry="60" fill="url(#s)"/>
<circle cx="238" cy="266" r="162" fill="url(#b)"/><circle cx="222" cy="252" r="82" fill="url(#w)"/>
<text x="222" y="294" text-anchor="middle" font-family="Federo" font-size="122" fill="#0b0c0f">8</text>
<ellipse cx="188" cy="146" rx="70" ry="28" transform="rotate(-24 188 146)" fill="url(#g)"/></svg>`;
const font = fs.readdirSync("node_modules/@fontsource/federo/files").find((f) => f.includes("latin-400") && f.endsWith(".woff2") && !f.includes("ext")), css = `@font-face{font-family:Federo;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/federo/files/${font}`).toString("base64")})}`;
const b = await pp.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--disable-gpu"] }), p = await b.newPage();
const save = async (n, size, svg, bg) => { await p.setViewport({ width: size, height: size }); await p.setContent(`<style>${css}body{margin:0;background:${bg ?? "transparent"}}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`); await p.evaluate(() => document.fonts.ready.then(() => document.fonts.load("40px Federo"))); await p.screenshot({ path: `public/${n}.png`, omitBackground: !bg }); };
await save("icon-512", 512, art(112)); await save("icon-192", 192, art(112)); await save("icon-180", 180, art(0), "#1f6fc4");
await save("icon-maskable", 512, art(0).replace('viewBox="0 0 512 512"', 'viewBox="-64 -64 640 640"').replace('<rect width="512" height="512" rx="0"', '<rect x="-64" y="-64" width="640" height="640"'), "#1f6fc4");
// The SVG favicon carries the number as a path-free fallback font, so it needs no download.
fs.writeFileSync("public/icon.svg", art(112).replace('font-family="Federo"', 'font-family="Georgia,serif" font-weight="700"'));
await b.close(); console.log(fs.readdirSync("public").join(" "));
