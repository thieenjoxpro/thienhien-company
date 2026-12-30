import { expect, test, type Page } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

const sizes = (page: Page) =>
  page.evaluate(() => {
    const px = (selector: string, key: "fontSize" | "height") => {
      const el = document.querySelector(selector);
      return el ? Math.round(parseFloat(getComputedStyle(el)[key])) : 0;
    };
    return { title: px("h1", "fontSize"), section: px("h2", "fontSize"), field: px("form input[name=name]", "fontSize"), height: px("form input[name=name]", "height") };
  });

/** Bật chữ lớn cho máy này, đúng cookie mà nút đổi cỡ chữ đặt. */
const useLargeType = (page: Page, baseURL?: string) => page.context().addCookies([{ name: "th_co_chu", value: "lon", url: baseURL ?? "" }]);

test("cỡ chữ: mặc định theo design gốc, đổi sang chữ lớn thì cả trang đổi và máy nhớ lại", async ({ page }, info) => {
  const phone = info.project.name === "mobile";
  await page.goto("/khach-hang/moi");
  await page.screenshot({ path: `test-results/review/khach-moi-${info.project.name}.png` });
  expect(await sizes(page)).toEqual({ title: 22, section: 19, field: phone ? 16 : 15, height: phone ? 48 : 44 });
  if (phone) {
    await page.getByRole("button", { name: "Mở menu" }).click();
    await page.getByRole("group", { name: "Cỡ chữ" }).getByRole("button", { name: "Lớn" }).click();
  } else {
    await page.getByRole("button", { name: "Phóng to chữ" }).click();
  }
  await expect.poll(() => sizes(page)).toEqual({ title: 26, section: 22, field: 18, height: 56 });
  await page.reload();
  expect((await sizes(page)).title).toBe(26);
  if (!phone) {
    await page.getByRole("button", { name: "Thu nhỏ chữ" }).click();
    await expect.poll(async () => (await sizes(page)).title).toBe(22);
  }
});

test("chữ lớn: trang chủ là các ô việc hay làm, menu gọn, trang nào cũng vừa màn hình", async ({ page, baseURL }, info) => {
  test.slow(); // 17 trang, trang nào cũng quét axe: máy bận là quá 30 giây
  await useLargeType(page, baseURL);
  await page.goto("/");
  const tasks = page.getByRole("navigation", { name: "Việc hay làm" }).getByRole("link");
  await expect(tasks).toHaveCount(6);
  await page.screenshot({ path: `test-results/review/chu-lon-${info.project.name}.png`, fullPage: true });
  if (info.project.name === "mobile") await page.getByRole("button", { name: "Mở menu" }).click();
  const nav = page.getByRole("navigation", { name: "Khu quản trị" });
  await expect(nav.getByRole("link", { name: "Bán hàng" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Hoá đơn" })).toBeHidden();
  await nav.getByText("Mục khác").click();
  await expectPageBasics(page);
  await nav.getByRole("link", { name: "Hoá đơn" }).click();
  await expect(page).toHaveURL(/\/hoa-don$/);
  for (const path of ["/", "/cong-no", "/khach-hang", "/khach-hang/moi", "/khach-hang/nhap", "/kho", "/kho/dau-ky", "/kho/nhap", "/don-hang", "/san-pham/TH-BL03", "/tong-ket", "/so-tien", "/tim?q=ban", "/xuong", "/trung-bay", "/trung-bay/moi"]) {
    await page.goto(path);
    await expectPageBasics(page);
  }
});

test("chưa đăng nhập vẫn đổi được cỡ chữ ở trang đăng nhập, và không vì thế mà vào được bên trong", async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] }, baseURL });
  const page = await context.newPage();
  await page.goto("/dang-nhap");
  await page.getByRole("group", { name: "Cỡ chữ" }).getByRole("button", { name: "Lớn" }).click();
  await expect.poll(async () => (await sizes(page)).title).toBe(26);
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/dang-nhap-chu-lon-${info.project.name}.png` });
  await page.goto("/khach-hang");
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await context.close();
});

test("phiếu in giữ nguyên cỡ chữ ở cả hai chế độ", async ({ page, baseURL }) => {
  await page.goto("/ban-hang");
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await page.getByRole("list", { name: "Mặt hàng hay bán" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Trả đủ" }).click();
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();
  const order = new URL(page.url()).pathname;
  const measure = async (path: string) => {
    await page.goto(path);
    return page.locator("[data-receipt]").evaluate((el) => [el, ...el.querySelectorAll("*")].map((node) => `${node.tagName} ${getComputedStyle(node).fontSize}/${getComputedStyle(node).lineHeight}`));
  };
  const print = order.replace("don-hang", "phieu");
  const normal = [await measure(order), await measure(print)];
  await useLargeType(page, baseURL);
  expect([await measure(order), await measure(print)]).toEqual(normal);
});
