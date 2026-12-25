import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("khung trang quản lý: menu tới đủ các mục, mục đang mở được đánh dấu, có lối sang trang khách", async ({ page }, info) => {
  await page.goto("/");
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/tong-quan-${info.project.name}.png`, fullPage: true });
  const nav = page.getByRole("navigation", { name: "Khu quản trị" });
  for (const [label, path] of [["Đơn hàng", "/don-hang"], ["Công nợ", "/cong-no"], ["Kho", "/kho"], ["Hoá đơn", "/hoa-don"], ["Sản phẩm", "/san-pham"], ["Danh mục", "/danh-muc"], ["Trưng bày", "/trung-bay"], ["Chính sách", "/chinh-sach"], ["Thông tin xưởng", "/xuong"]] as const) {
    if (info.project.name === "mobile") {
      await expect(nav).toBeHidden(); // bấm link xong menu tự đóng
      await page.getByRole("button", { name: "Mở menu" }).click();
    }
    await nav.getByRole("link", { name: label, exact: true }).click();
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
