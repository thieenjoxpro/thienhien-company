// Ảnh demo cho catalogue khi chưa có ảnh thật (M7): hình vẽ minh hoạ sản phẩm của design 3
// (scripts/demo-art/*.svg, lấy từ artifact design) render ra webp nền trong 1200px bằng Chromium của
// Playwright, xuất qua canvas. Ảnh xưởng không có bản demo: chưa có ảnh thật thì trang bỏ ảnh.
//
//   node scripts/demo-photos.mjs            vẽ lại toàn bộ ảnh demo vào public/products
//
// Khi có ảnh thật: xoá src/data/DEMO.md và thay ảnh; check:data --production chặn build khi DEMO.md còn.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const products = JSON.parse(readFileSync(join(root, "src/data/products.json"), "utf8"));
const categories = JSON.parse(readFileSync(join(root, "src/data/categories.json"), "utf8"));
const parentOf = new Map(categories.map((c) => [c.slug, c.parentSlug]));
const topOf = (slug) => (parentOf.get(slug) ? topOf(parentOf.get(slug)) : slug);

// Mã hàng -> hình vẽ trong scripts/demo-art (bản lề cối, bản lề lá dùng chung một hình mỗi loại)
const ART = {
  "TH-PN01": "pano-o-vuong", "TH-PN02": "pano-hoa-mai", "TH-PN03": "pano-la-cay", "TH-PN04": "pano-trong-dong",
  "TH-PN05": "pano-song-nuoc", "TH-PN06": "pano-chu-tho",
  "TH-BL01": "ban-le-coi", "TH-BL02": "ban-le-coi", "TH-BL03": "ban-le-coi", "TH-BL04": "ban-le-coi",
  "TH-BL05": "ban-le-la", "TH-BL06": "ban-le-la", "TH-BL07": "ban-le-la", "TH-BL08": "ban-le-la",
  "TH-TN01": "ton-song-vuong", "TH-TN02": "ton-phang", "TH-TN03": "ton-song-ngoi", "TH-TN04": "ton-cuon", "TH-TN05": "ton-mang-xoi",
  "TH-MC01": "mam-vuong", "TH-MC02": "mam-tron", "TH-MC03": "mam-chan-tru", "TH-MC04": "mam-inox", "TH-MC05": "mam-bat-giac",
};
const fallbackArt = { pano: "pano-o-vuong", "ban-le": "ban-le-coi", ton: "ton-song-vuong", "mam-cau-thang": "mam-tron" };
const svgJobs = products.flatMap((product) =>
  product.images.map((image) => ({
    out: join(root, "public", image.src),
    svg: readFileSync(join(root, "scripts/demo-art", `${ART[product.sku] ?? fallbackArt[topOf(product.categorySlug)] ?? "pano-o-vuong"}.svg`), "utf8"),
  })),
);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const job of svgJobs) {
  const dataUrl = await page.evaluate(async (svg) => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 1200;
    canvas.getContext("2d").drawImage(img, 0, 0, 1200, 1200);
    return canvas.toDataURL("image/webp", 0.9);
  }, job.svg);
  mkdirSync(dirname(job.out), { recursive: true });
  writeFileSync(job.out, Buffer.from(dataUrl.split(",")[1], "base64"));
}
await browser.close();
console.log(`demo-photos: ${svgJobs.length} ảnh sản phẩm`);
