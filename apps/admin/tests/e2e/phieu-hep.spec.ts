import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("phiếu trên điện thoại rộng 360px: đủ cột Thành tiền, không trượt ngang, số tiền trọn một dòng; bản in vẫn sáu cột", { tag: "@chu-lon" }, async ({ page }, info) => {
  // một chữ dài viết liền không dấu cách: phải gãy trong cột tên, không đẩy cột tiền ra ngoài
  const name = `Cửa CONGDAPPANOBONCANHSONTINHDIEN ${info.project.name}`;
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/ban-hang");
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await page.getByLabel("Tìm hàng").fill(name);
  await page.getByRole("button", { name: `Thêm hàng mới “${name}”` }).click();
  const form = page.getByRole("form", { name: "Hàng mới" });
  await form.getByLabel("Đơn giá").fill("12500000");
  await form.getByText("bộ", { exact: true }).click();
  await form.getByRole("button", { name: "Lưu và thêm vào đơn" }).click();
  await page.getByRole("list", { name: "Hàng trong đơn" }).getByRole("listitem").getByLabel("Số lượng").fill("12");
  await page.getByRole("button", { name: "Trả đủ" }).click();
  await page.getByRole("button", { name: "Chuyển khoản" }).click();
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();

  const receipt = page.locator("[data-receipt]");
  const price = receipt.getByRole("columnheader", { name: "Đơn giá" });
  const small = receipt.getByText("12 bộ × 12.500.000", { exact: true });
  await expect(small).toBeVisible();
  await expect(price).toBeHidden();
  // mọi ô số tiền nằm trong lề của tờ phiếu, mỗi số đúng một dòng
  const money = await receipt.evaluate((el) => {
    const paper = el.getBoundingClientRect();
    const edge = paper.right - parseFloat(getComputedStyle(el).paddingRight);
    return [...el.querySelectorAll("td:last-child, dd")]
      .filter((cell) => /\d{3}/.test(cell.textContent ?? "") && cell.getClientRects().length)
      .map((cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
        return { text: cell.textContent, fits: range.getBoundingClientRect().right <= edge + 1, lines: lines.size };
      });
  });
  expect(money.map((m) => m.text)).toContain("150.000.000");
  expect(money.filter((m) => !m.fits || m.lines !== 1)).toEqual([]);
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/phieu-360-${info.project.name}.png`, fullPage: true });

  // ảnh gửi Zalo chụp ở khung 560px, bản in không theo bề rộng màn hình: cả hai giữ đủ sáu cột
  await page.setViewportSize({ width: 560, height: 800 });
  await expect(price).toBeVisible();
  await expect(small).toBeHidden();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ media: "print" });
  await expect(price).toBeVisible();
  await expect(small).toBeHidden();
});
