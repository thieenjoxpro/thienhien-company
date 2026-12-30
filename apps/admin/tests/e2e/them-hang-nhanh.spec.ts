import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("bán món chưa có trong danh sách: thêm nhanh, vào đơn, in phiếu, không lên trang khách", { tag: "@chu-lon" }, async ({ page }, info) => {
  const typed = `keo dán ron ${info.project.name}`;
  const name = `Keo dán ron ${info.project.name}`;
  await page.goto("/ban-hang");
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await page.getByLabel("Tìm hàng").fill(typed);
  await expect(page.getByText("Không thấy mặt hàng nào như vậy.")).toBeVisible();
  await page.screenshot({ path: `test-results/review/hang-moi-tim-${info.project.name}.png` });
  await page.getByRole("button", { name: `Thêm hàng mới “${typed}”` }).click();

  const form = page.getByRole("form", { name: "Hàng mới" });
  await expect(form.getByLabel("Tên hàng")).toHaveValue(name);
  await expect(form.getByLabel("Đơn giá")).toBeFocused();
  await form.getByRole("button", { name: "Lưu và thêm vào đơn" }).click();
  await expect(form.getByText("Nhập đơn giá.")).toBeVisible();
  await form.getByLabel("Đơn giá").fill("35000");
  await expect(form.getByText("Nhập đơn giá.")).toBeHidden();
  await form.getByText("kg", { exact: true }).click();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/hang-moi-form-${info.project.name}.png` });
  await form.getByRole("button", { name: "Lưu và thêm vào đơn" }).click();

  await expect(page.getByText(new RegExp(`^Đã lưu hàng mới ${name}, mã TH-HK\\d{2}\\.$`))).toBeVisible();
  const line = page.getByRole("list", { name: "Hàng trong đơn" }).getByRole("listitem");
  await expect(line).toHaveCount(1);
  await expect(line.getByLabel("Đơn giá")).toHaveValue("35.000");
  if (info.project.name.includes("desktop")) await expect(line.getByLabel("Số lượng")).toBeFocused();
  await line.getByLabel("Số lượng").fill("1,5");
  await expect(page.getByTestId("tong-tien")).toHaveText("52.500 đ");
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/hang-moi-xong-${info.project.name}.png` });

  // Tải lại trang thì đơn dở vẫn còn và nhận ra mặt hàng vừa thêm
  await page.waitForTimeout(700); // nháp ghi sau 500ms
  await page.reload();
  await expect(line.getByText(name)).toBeVisible();
  await page.getByRole("button", { name: "Trả đủ" }).click();
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();
  await expect(page.locator("[data-receipt]")).toContainText(name);

  // Ở trang Sản phẩm: đang ẩn, muốn lên trang khách phải bổ sung quy cách
  await page.goto("/san-pham?web=thieu-quy-cach");
  await page.getByRole("link", { name: `Bổ sung thông tin: ${name}` }).click();
  await expect(page.getByText(/^Hàng thêm nhanh lúc bán, đang ẩn khỏi trang khách\./)).toBeVisible();
  await expect(page.getByLabel("Hiện trên trang khách")).not.toBeChecked();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/hang-moi-san-pham-${info.project.name}.png` });
  await page.getByLabel("Hiện trên trang khách").check();
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Hiện trên trang khách thì cần ít nhất kích thước hoặc độ dày.")).toBeVisible();
});
