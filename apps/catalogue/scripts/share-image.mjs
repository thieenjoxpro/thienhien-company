// Ảnh hiện ra khi dán link trang khách vào Zalo, Facebook (src/lib/share.ts): nền ink đặc có hoa văn, logo, tên xưởng,
// bốn nhóm hàng. Chữ to vì khung chat thu ảnh còn khoảng 300px ngang, và mọi thứ nằm trong ô vuông 630px ở giữa vì có
// chỗ cắt ảnh thành hình vuông.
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
body { width: 1200px; height: 630px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  background: ${ink} url(data:image/svg+xml;base64,${pattern}) 0 -60px / 150px; color: ${onInk}; font: 700 62px/1.15 Display; text-transform: uppercase }
.name { font-size: 148px; line-height: 1; white-space: nowrap }
svg { width: 210px; height: 210px; margin: -14px 0 6px }
.bar { width: 132px; height: 10px; margin: 30px 0 20px; background: ${accent} }
</style>${logo}<p class="name">Thiện Hiền</p><div class="bar"></div><p>Pano, bản lề, tôn,<br>mâm cầu thang giá sỉ</p></html>`;

const out = join(root, "public/brand/chia-se.png");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await browser.close();
console.log(`share-image: ${Math.round(statSync(out).size / 1024)} KB`);
