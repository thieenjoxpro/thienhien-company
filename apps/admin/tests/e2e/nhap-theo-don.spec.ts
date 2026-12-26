import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

/** Bán cho khách lẻ một món vừa thêm nhanh: kho chắc chắn chưa có. */
async function sellNew(page: Page, name: string, quantity: string) {
  await page.goto("/ban-hang");
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await page.getByLabel("Tìm hàng").fill(name);
  await page.getByLabel("Tìm hàng").press("Enter");
  const form = page.getByRole("form", { name: "Hàng mới" });
  await form.getByLabel("Đơn giá").fill("17200");
  await form.getByText("kg", { exact: true }).click();
  await form.getByRole("button", { name: "Lưu và thêm vào đơn" }).click();
  await page.getByRole("list", { name: "Hàng trong đơn" }).getByRole("listitem").getByLabel("Số lượng").fill(quantity);
  await page.getByRole("button", { name: "Trả đủ" }).click();
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();
}
const prompt = (page: Page) => page.getByRole("region", { name: "Nhập kho luôn cho đơn này?" });
const shot = async (page: Page, info: TestInfo, name: string) => {
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/${name}-${info.project.name}.png` });
};

test("bán hàng chưa có trong kho: hỏi nhập kho, chạm một lần là đủ tồn", { tag: "@chu-lon" }, async ({ page }, info) => {
  const name = `Tôn thử kho ${info.project.name}`;
  await sellNew(page, name, "152,5");
  await expect(prompt(page).getByRole("listitem")).toHaveText(new RegExp(`${name}\\s*152,5 kg`));
  await shot(page, info, "nhap-theo-don");
  await prompt(page).getByRole("button", { name: "Nhập hàng xưởng làm" }).click();
  await expect(page.getByText(/^Đã nhập kho 1 món theo đơn này, phiếu PN\d{6}\.$/)).toBeVisible();
  await expect(prompt(page)).toHaveCount(0);
  await shot(page, info, "nhap-theo-don-xong");
  await page.getByRole("link", { name: /^phiếu PN/ }).click();
  await expect(page.getByText(/^Ghi chú: Theo đơn PH\d{6}$/)).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("152,5");
});

test("không nhập thì thôi hỏi; hàng mua về thì mở phiếu điền sẵn để ghi giá", async ({ page }, info) => {
  const name = `Tôn đại lý ${info.project.name}`; // tên không chứa chữ của nút nào, vì hàng vừa nhập hiện thành nút ở form nhập kho
  await sellNew(page, name, "20");
  const order = page.url();
  await prompt(page).getByRole("link", { name: "Bỏ qua" }).click();
  await expect(prompt(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "In phiếu" })).toBeVisible();

  await page.goto(order);
  await prompt(page).getByRole("link", { name: "Nhập hàng mua về" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nhập kho" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mua về", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("textbox", { name: "Ghi chú" })).toHaveValue(/^Theo đơn PH\d{6}$/);
  await expect(page.getByLabel(/^Số lượng/)).toHaveValue("20");
  await page.getByLabel(/^Giá nhập/).fill("15500");
  await page.getByLabel("Nhập từ đâu").fill("Đại lý thép thử");
  await shot(page, info, "nhap-theo-don-mua-ve");
  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByRole("heading", { name: "Đã nhập kho" })).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(name) })).toContainText("310.000 đ");

  await page.goto(order);
  await expect(prompt(page)).toHaveCount(0);
});
