import { expect, test, type Page } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

/** Lần gửi kế tiếp: máy chủ nhận và ghi xong, nhưng trả lời không về tới trình duyệt. */
async function loseNextReply(page: Page) {
  let lost = false;
  await page.route("**/*", async (route) => {
    if (lost || route.request().method() !== "POST") return route.fallback();
    lost = true;
    await route.fetch({ maxRedirects: 0 });
    await route.abort("connectionreset");
  });
}

async function newCustomer(page: Page, name: string) {
  await page.goto("/khach-hang/moi");
  await page.getByLabel("Tên khách").fill(name);
  await page.getByLabel("Số tiền nợ cũ").fill("900000");
  await page.getByRole("button", { name: "Lưu khách" }).click();
  await expect(page.getByText("Đã lưu khách.")).toBeVisible();
  return page.url().replace(/\?.*/, "");
}

test("chốt đơn mà mất trả lời của máy chủ: bấm lại vẫn chỉ có một đơn", async ({ page }, info) => {
  const name = `Chị Tư rớt mạng ${info.project.name}`;
  const profile = await newCustomer(page, name);
  await page.getByRole("link", { name: "Bán cho khách này" }).click();
  await page.getByRole("list", { name: "Mặt hàng hay bán" }).getByRole("button").first().click();
  await loseNextReply(page);
  const submit = page.getByRole("button", { name: "Xong, in phiếu" });
  await submit.click();
  await expect(page.getByText("Chưa rõ đơn đã lưu chưa.")).toBeVisible();
  await page.screenshot({ path: `test-results/review/rot-mang-ban-hang-${info.project.name}.png` });
  await submit.click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();
  await page.goto(profile);
  await expect(page.getByText(/^Đã mua 1 đơn/)).toBeVisible();
});

test("thu nợ: mất mạng thì chữ còn nguyên, bấm lại không ghi hai lần, ghi nhầm thì huỷ được", async ({ page, context }, info) => {
  await newCustomer(page, `Chú Năm thu nợ ${info.project.name}`);
  const amount = page.getByLabel("Khách trả nợ");
  const save = page.getByRole("button", { name: "Lưu khoản trả" });
  await amount.fill("9000000"); // gõ thừa một số 0
  await expect(page.getByText("Trả dư 8.100.000 đ")).toBeVisible();
  await page.getByRole("button", { name: "Trả hết" }).click();
  await expect(amount).toHaveValue("900.000");
  await expect(page.getByText("Trả xong là hết nợ.")).toBeVisible();
  await amount.fill("200000");
  await expect(page.getByText("Trả xong còn nợ 700.000 đ")).toBeVisible();
  await page.getByRole("radio", { name: "Chuyển khoản" }).check();

  await context.setOffline(true);
  await save.click();
  await expect(page.getByText(/^Chưa rõ đã lưu chưa/)).toBeVisible();
  await expect(amount).toHaveValue("200.000");
  await expect(page.getByRole("radio", { name: "Chuyển khoản" })).toBeChecked();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/rot-mang-thu-no-${info.project.name}.png`, fullPage: true });
  await context.setOffline(false);

  await loseNextReply(page);
  await save.click();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText("Đã ghi khoản trả nợ.")).toBeVisible();
  await expect(page.getByText("Đang nợ 700.000 đ")).toBeVisible();
  const paid = page.getByRole("region", { name: "Sổ nợ" }).getByRole("listitem").filter({ hasText: "Trả nợ, chuyển khoản" });
  await expect(paid).toHaveCount(1);

  page.on("dialog", (dialog) => dialog.accept());
  await paid.getByRole("button", { name: "Huỷ khoản này" }).click();
  await expect(page.getByText("Đã huỷ khoản trả, nợ của khách đã tính lại.")).toBeVisible();
  await expect(page.getByText("Đang nợ 900.000 đ")).toBeVisible();
  await expect(paid).toHaveCount(0);
  await page.goto("/nhat-ky?viec=no");
  await expect(page.getByRole("list", { name: "Các việc đã làm" })).toContainText("Huỷ khoản thu nợ");
});

test("nút không có form bao lỗi mà mất mạng: trang báo tiếng Việt, tải lại được", async ({ page, context }, info) => {
  await page.goto("/chi-tieu");
  await page.getByRole("radio", { name: "Khác" }).check();
  await page.getByLabel("Số tiền đã chi").fill("15000");
  await page.getByRole("button", { name: "Lưu khoản chi" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await context.setOffline(true);
  await page.getByRole("button", { name: "Huỷ khoản này" }).first().click();
  await expect(page.getByRole("heading", { name: "Trang này chưa mở được" })).toBeVisible();
  await page.screenshot({ path: `test-results/review/trang-hong-${info.project.name}.png`, fullPage: true });
  await context.setOffline(false);
  await page.getByRole("button", { name: "Tải lại trang" }).click();
  await expect(page.getByRole("heading", { name: "Ghi khoản chi" })).toBeVisible();
  // Có mạng lại thì huỷ được, và không để khoản này lẫn vào tổng chi của bài thử khác
  await page.getByRole("button", { name: "Huỷ khoản này" }).first().click();
  await expect(page.getByText("Đã huỷ.")).toBeVisible();
});
