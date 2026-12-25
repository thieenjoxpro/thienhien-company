import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("dán tin Zalo thành đơn, dòng không nhận ra thì nêu tên, copy báo giá", async ({ page, context }, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/ban-hang");
  await page.getByRole("button", { name: "Dán tin Zalo" }).click();
  const box = page.getByLabel("Dán tin khách nhắn vào đây");
  await expect(box).toBeFocused();
  await box.fill("cho em hỏi giá");
  await page.getByRole("button", { name: "Thêm vào đơn" }).click();
  await expect(page.getByText(/^Chưa nhận ra mặt hàng nào/)).toBeVisible();
  await box.fill(["Chào xưởng Thiện Hiền, em cần báo giá sỉ:", "1. TH-BL03 · Bản lề cối 16 ly · Ø16 × 100 mm · SL: 50 cái", "5 pano trống đồng", "3 bộ khoá cửa", "Ghi chú: giao Bình Chánh"].join("\n"));
  await page.getByRole("button", { name: "Thêm vào đơn" }).click();
  await expect(page.getByText("Đã thêm 2 món. Còn dòng chưa nhận ra, tìm rồi thêm tay:")).toBeVisible();
  await expect(page.getByText("3 bộ khoá cửa")).toBeVisible();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/dan-zalo-${info.project.name}.png` });
  await page.getByRole("button", { name: "Đóng lại" }).click();

  // 50 × 18.000 + 5 × 120.000
  await expect(page.getByTestId("tong-tien")).toHaveText("1.500.000 đ");
  await expect(page.getByLabel("Ghi chú")).toHaveValue("giao Bình Chánh");
  await page.getByRole("button", { name: "Copy báo giá" }).click();
  await expect(page.getByText("Đã copy báo giá. Mở Zalo của khách rồi dán vào.")).toBeVisible();
  const quote = await page.evaluate(() => navigator.clipboard.readText());
  expect(quote).toContain("(TH-BL03): 50 cái x 18.000 đ = 900.000 đ");
  expect(quote).toContain("Tổng cộng: 1.500.000 đ");
});

test("tìm nhanh từ Tổng quan: ra khách, mặt hàng, số phiếu; không có thì nói rõ", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Tìm khách, số phiếu hoặc mặt hàng" }).fill("ban le coi");
  await page.getByRole("button", { name: "Tìm ngay" }).click();
  await expect(page).toHaveURL(/\/tim\?q=/);
  await expect(page.getByRole("link", { name: /Bản lề cối 16 ly/ })).toBeVisible();
  await page.getByRole("searchbox", { name: "Tìm khách, số phiếu hoặc mặt hàng" }).fill("khach le");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: /^Khách hàng/ }).getByRole("link", { name: /Khách lẻ/ })).toBeVisible();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/tim-${info.project.name}.png`, fullPage: true });
  await page.goto("/tim?q=khong-co-gi-ca");
  await expect(page.getByText(/^Không thấy gì khớp/)).toBeVisible();
});
