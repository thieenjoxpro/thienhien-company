import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("phiếu mua về: chọn hàng, nhập số lẻ và giá, lưu cộng tồn, lịch sử, huỷ phiếu trừ lại", async ({ page }, info) => {
  await page.goto("/kho/nhap");
  await expect(page.getByRole("heading", { name: "Nhập kho", level: 1 })).toBeVisible();

  // chưa chọn hàng mà bấm lưu: báo ngay, không gửi
  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByText("Chọn ít nhất một mặt hàng để nhập.")).toBeInViewport();
  await expect(page.getByText(/^Chưa lưu: sửa các ô báo đỏ/)).toBeVisible();

  const tile = page.getByRole("list", { name: "Mặt hàng hay bán" }).getByRole("button").first();
  const name = (await tile.locator("span").first().textContent()) ?? "";
  await tile.click();
  await tile.click(); // chạm lại cộng 1
  const quantity = page.getByLabel(/^Số lượng nhập/);
  await expect(quantity).toHaveValue("2");
  await quantity.fill("12,5");
  // hàng xưởng làm ra không hỏi giá, nơi nhập; chọn Mua về mới có
  await expect(page.getByRole("button", { name: "Xưởng làm ra" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Giá nhập mỗi đơn vị")).toHaveCount(0);
  await expect(page.getByLabel("Nhập từ đâu")).toHaveCount(0);
  await page.getByRole("button", { name: "Mua về" }).click();
  await page.getByLabel("Giá nhập mỗi đơn vị").fill("100000");
  await expect(page.getByLabel("Giá nhập mỗi đơn vị")).toHaveValue("100.000");
  await page.getByLabel("Nhập từ đâu").fill("Đại lý thép thử");
  await expect(page.getByText("Tiền hàng: 1.250.000 đ")).toBeVisible();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/nhap-kho-${info.project.name}.png`, fullPage: true });

  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByRole("heading", { name: "Đã nhập kho" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText(/Đã lưu phiếu PN\d{6}/);
  await expect(page.getByRole("table")).toContainText("12,5");
  await expect(page.getByRole("table")).toContainText("1.250.000 đ");
  await expect(page.getByText(/Mua về từ Đại lý thép thử/)).toBeVisible();
  await expectPageBasics(page);
  const receiptUrl = page.url().replace(/\?.*$/, "");

  // lịch sử của mặt hàng có dòng nhập vừa ghi
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  const entry = page.getByRole("listitem").filter({ hasText: "Đại lý thép thử" }).first();
  await expect(entry).toContainText(/Mua về PN\d{6}/);
  await expect(entry).toContainText("+12,5");
  await expect(entry.getByRole("link")).toHaveAttribute("href", new URL(receiptUrl).pathname);
  await expectPageBasics(page);

  // nhập nhầm: huỷ phiếu, tồn trừ lại và lịch sử có dòng huỷ
  await page.goto(receiptUrl);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Huỷ phiếu nhập này" }).click();
  await expect(page.getByText(/Phiếu này đã huỷ/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Huỷ phiếu nhập này" })).toHaveCount(0);

  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Huỷ phiếu nhập" }).first()).toContainText("-12,5");

  await page.goto("/kho");
  await page.getByRole("link", { name: "Xem phiếu nhập" }).click();
  await expect(page.getByRole("heading", { name: "Phiếu nhập kho", level: 1 })).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem").first()).toContainText("Đã huỷ");
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/phieu-nhap-${info.project.name}.png`, fullPage: true });
});
