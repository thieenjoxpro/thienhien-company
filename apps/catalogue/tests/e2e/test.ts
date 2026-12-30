import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test as base } from "@playwright/test";

const photos = join(dirname(fileURLToPath(import.meta.url)), "../fixtures/photos");
const PHOTO_PATH = /^\/(products|workshop)\/[^/]+\.webp$/;

/** Thay cho trang bản đồ của Google: đủ lang và title để axe quét khung nhúng không báo lỗi của trang giả. */
const MAP_PAGE = '<!doctype html><html lang="vi"><title>Bản đồ thử</title><body><p>Bản đồ thử</p></body></html>';

/**
 * test của Playwright, thêm hai việc. Mọi yêu cầu tới Google (bản đồ ở chân trang) bị chặn và trả trang giả,
 * nên cuộn tới cuối trang cũng không gọi ra ngoài. Và ảnh sản phẩm và ảnh xưởng (/products/*.webp, /workshop/*.webp,
 * qua /_next/image hoặc trực tiếp) được trả bằng ảnh xám trong tests/fixtures/photos.
 * public/ không bao giờ chứa ảnh thử.
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https:\/\/([\w-]+\.)*(google|gstatic|googleapis)\.com\//, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: MAP_PAGE }));
    await use(context);
  },
  page: async ({ page }, use) => {
    await page.route(/\/_next\/image\?|\/(products|workshop)\/[^/]+\.webp/, async (route) => {
      const url = new URL(route.request().url());
      const target = url.pathname === "/_next/image" ? (url.searchParams.get("url") ?? "") : url.pathname;
      const file = join(photos, target.split("/").pop() ?? "");
      if (!PHOTO_PATH.test(target) || !existsSync(file)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file, contentType: "image/webp" });
    });
    await use(page);
  },
});

export { expect } from "@playwright/test";
