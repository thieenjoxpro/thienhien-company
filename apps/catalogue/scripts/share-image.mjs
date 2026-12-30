// Ảnh hiện ra khi dán link trang khách vào Zalo, Facebook (src/lib/share.ts): nền ink đặc có hoa văn, logo, tên xưởng,
// bốn nhóm hàng. Chữ to vì khung chat thu ảnh còn khoảng 300px ngang.
//
//   pnpm share:image      vẽ lại public/brand/chia-se.png; chạy khi đổi logo, màu hoặc chữ rồi commit file ảnh
import { readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path, encoding = "utf8") => readFileSync(join(root, path), encoding);
const { color: palette } = JSON.parse(read("design/tokens.json"));
const color = (name) => {
  const { value } = palette.tokens.find((token) => token.name === name);
  return typeof value === "object" ? value[palette.themes[0].id] : value;
};
const [ink, onInk, accent] = [color("ink"), color("on-ink"), color("accent")];

// Logo trong icon.svg là bản nền sáng: đổi chỗ hai màu mặt khối và chữ cho nền tối, như LogoMark tone="dark"
const logo = read("src/app/icon.svg").replace(/#1C2127|#FFFFFF/gi, (hex) => (hex.toUpperCase() === "#FFFFFF" ? ink : onInk));
const pattern = Buffer.from(read("public/brand/hoa-van.svg")).toString("base64");
const face = (subset, range) =>
  `@font-face{font-family:Display;font-weight:700;src:url(data:font/woff2;base64,${read(`src/fonts/barlow-condensed-${subset}-700-normal.woff2`, "base64")});unicode-range:${range}}`;

const html = `<!doctype html><html lang="vi"><style>
${face("latin", "U+0-FF")}
${face("vietnamese", "U+102-103,U+110-111,U+128-129,U+168-169,U+1A0-1A1,U+1AF-1B0,U+300-301,U+303-304,U+308-309,U+323,U+329,U+1EA0-1EF9")}
* { box-sizing: border-box; margin: 0 }
body { width: 1200px; height: 630px; padding: 0 72px; display: flex; flex-direction: column; justify-content: center;
  background: ${ink} url(data:image/svg+xml;base64,${pattern}) 0 -60px / 150px; color: ${onInk}; font: 700 88px/1.12 Display; text-transform: uppercase }
.name { display: flex; align-items: center; gap: 32px; font-size: 200px; line-height: 1; white-space: nowrap }
svg { width: 250px; height: 250px; margin-left: -30px; flex: none }
.bar { width: 168px; height: 12px; margin: 26px 0 28px; background: ${accent} }
</style><div class="name">${logo}<span>Thiện Hiền</span></div><div class="bar"></div><p>Pano, bản lề, tôn,<br>mâm cầu thang giá sỉ</p></html>`;

const out = join(root, "public/brand/chia-se.png");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await browser.close();
console.log(`share-image: ${Math.round(statSync(out).size / 1024)} KB`);
