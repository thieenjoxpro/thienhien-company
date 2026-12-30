import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

/** Mục trên menu, đường dẫn, nhóm phải mở ra mới thấy mục đó. */
const PAGES = [
  ["Đơn hàng", "/don-hang", ""],
  ["Công nợ", "/cong-no", ""],
  ["Kho", "/kho", ""],
  ["Hoá đơn", "/hoa-don", "Sổ sách"],
  ["Sản phẩm", "/san-pham", "Trang khách"],
  ["Danh mục", "/danh-muc", "Trang khách"],
  ["Trưng bày", "/trung-bay", "Trang khách"],
  ["Chính sách", "/chinh-sach", "Trang khách"],
  ["Thông tin xưởng", "/xuong", "Trang khách"],
] as const;

test("khung trang quản lý: menu tới đủ các mục, mục đang mở được đánh dấu, có lối sang trang khách", async ({ page }, info) => {
  await page.goto("/");
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/tong-quan-${info.project.name}.png`, fullPage: true });
  const nav = page.getByRole("navigation", { name: "Khu quản trị" });
  for (const [label, path, group] of PAGES) {
    if (info.project.name === "mobile") {
      await expect(nav).toBeHidden(); // bấm link xong menu tự đóng
      await page.getByRole("button", { name: "Mở menu" }).click();
    }
    const link = nav.getByRole("link", { name: label, exact: true });
    if (group && !(await link.isVisible())) await nav.getByText(group, { exact: true }).click();
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("nav [aria-current=page]")).toHaveText(label);
    if (info.project.name === "desktop") await expectPageBasics(page);
  }
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Mở menu" }).click();
    await expectPageBasics(page);
    await page.screenshot({ path: "test-results/review/menu-mobile.png" });
  }
  await expect(page.getByRole("link", { name: "Xem trang khách" })).toHaveAttribute("href", "http://localhost:4310/");
});

test("menu: điện thoại mở được từ giữa danh sách, Esc đóng lại đúng chỗ; máy tính vừa một màn 1280x800", async ({ page }, info) => {
  const menu = page.locator("#menu-quan-ly");
  if (info.project.name === "desktop") {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const [, path] of PAGES) {
      await page.goto(path);
      expect(await menu.evaluate((el) => el.scrollHeight - el.clientHeight), path).toBeLessThanOrEqual(0);
    }
    return;
  }
  await page.goto("/san-pham");
  await page.evaluate(() => window.scrollTo(0, 1200));
  const open = page.getByRole("button", { name: "Mở menu" });
  await expect(open).toBeInViewport();
  await open.click();
  await expect(menu.getByRole("link", { name: "Kho" })).toBeInViewport();
  const at = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(at);
});

test("bộ lọc: điện thoại giấu ô ít dùng sau nút Lọc thêm; ô Bán hôm nay mở đúng đơn hôm nay, ô ngày thấy ngay", async ({ page }, info) => {
  await page.goto("/don-hang");
  const from = page.getByLabel("Từ ngày");
  if (info.project.name === "mobile") {
    await expect(from).toBeHidden();
    await page.getByText("Lọc thêm").click();
  }
  await expect(from).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: /^Bán hôm nay/ }).click();
  await expect(page).toHaveURL(/\?from=([\d-]{10})&to=\1&status=ok$/);
  await expect(from).toBeVisible();
});

test("chữ lớn trên máy 360px: ô chọn tháng đủ chỗ, ba nút của bộ lọc chung một hàng, số liệu thẳng lề phải", async ({ page, baseURL }, info) => {
  test.skip(info.project.name === "desktop", "chỉ điện thoại xếp kiểu này");
  await page.setViewportSize({ width: 360, height: 740 });
  await page.context().addCookies([{ name: "th_co_chu", value: "lon", url: baseURL ?? "" }]);
  await page.goto("/tong-ket");
  const month = await page.getByLabel("Xem tháng khác").boundingBox();
  expect(month?.width).toBeGreaterThan(220); // "tháng 12 năm 2026" và nút lịch
  const rights = await page.locator("main li span.text-metric").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().right)));
  expect(rights.length).toBeGreaterThan(3);
  expect(new Set(rights).size).toBe(1);
  await page.goto("/don-hang?q=khong-co");
  const tops = await Promise.all(
    [page.getByRole("button", { name: "Lọc danh sách" }), page.locator("summary", { hasText: "Lọc thêm" }), page.getByRole("link", { name: "Bỏ lọc" })].map(async (el) => (await el.boundingBox())?.y),
  );
  expect(new Set(tops).size).toBe(1);
});

test("ảnh sản phẩm của trang khách hiện được trên trang quản lý; đường dẫn lạ thì 404", async ({ page }) => {
  await page.goto("/san-pham/TH-BL03");
  const photo = page.locator("#anh img").first();
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect((await page.request.get("/products/..%2F..%2Fpackage.json")).status()).toBe(404);
  expect((await page.request.get("/khong-co-trang-nay")).status()).toBe(404);
});

test("chưa đăng nhập: mọi trang quản lý đưa về trang đăng nhập", async ({ playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] }, maxRedirects: 0 });
  for (const path of ["/", "/san-pham", "/danh-muc", "/chinh-sach", "/xuong", "/san-pham/nhap", "/ban-hang", "/don-hang", "/khach-hang", "/khach-hang/moi", "/khach-hang/nhap", "/tai-khoan/moi", "/cong-no", "/kho", "/kho/dau-ky", "/kho/nhap", "/kho/phieu-nhap", "/hoa-don"]) {
    const response = await anonymous.get(path);
    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toBe("/dang-nhap");
  }
  await anonymous.dispose();
});
