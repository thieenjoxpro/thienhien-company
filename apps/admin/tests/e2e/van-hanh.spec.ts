import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

test("chi tiêu: báo lỗi cạnh ô, ghi khoản chi, vào tổng kết tháng, huỷ thì trừ ra", async ({ page }, info) => {
  const note = `Mua sắt hộp ${info.project.name}`;
  await page.goto("/chi-tieu");
  await expectPageBasics(page);
  await page.getByRole("button", { name: "Lưu khoản chi" }).click();
  await expect(page.getByText("Chọn một nhóm chi.")).toBeVisible();
  await expect(page.getByText("Nhập số tiền đã chi, lớn hơn 0.")).toBeVisible();

  await page.getByRole("radio", { name: "Vật tư" }).check();
  await page.getByLabel("Số tiền đã chi").fill("1250000");
  await expect(page.getByText("Một triệu hai trăm năm mươi nghìn đồng")).toBeVisible();
  await page.getByLabel("Ghi chú (có thể bỏ trống)").fill(note);
  await page.getByRole("button", { name: "Lưu khoản chi" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  await expect(page.getByLabel("Số tiền đã chi")).toHaveValue(""); // lưu xong thì ô trống, bấm lưu lần nữa không ghi trùng
  await page.screenshot({ path: `test-results/review/chi-tieu-${info.project.name}.png`, fullPage: true });

  await page.goto("/tong-ket");
  await expectPageBasics(page);
  await expect(page.getByRole("link", { name: /Tiền chi/ })).toContainText("1.250.000 đ");
  await page.screenshot({ path: `test-results/review/tong-ket-${info.project.name}.png`, fullPage: true });

  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/chi-tieu");
  await page.getByRole("listitem").filter({ hasText: note }).getByRole("button", { name: "Huỷ khoản này" }).click();
  await expect(page.getByText("Đã huỷ.")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: note })).toContainText("Đã huỷ");
  await page.goto("/tong-ket");
  await expect(page.getByRole("link", { name: /Tiền chi/ })).not.toContainText("1.250.000 đ");
});

test("tài khoản: tạo, người mới đăng nhập được, tắt thì bị đăng xuất ngay, nhật ký ghi đủ", async ({ page, browser, baseURL }, info) => {
  const name = `chi.lan-${info.project.name}`;
  const password = "mat-khau-thu-cua-lan";
  await page.goto("/tai-khoan");
  await expectPageBasics(page);
  await page.getByRole("link", { name: "Thêm người dùng" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Thêm người dùng" })).toBeVisible();
  await expectPageBasics(page);
  await page.getByLabel("Tên đăng nhập mới").fill(name);
  await page.getByLabel("Mật khẩu cho người này").fill("ngan");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.getByText("Mật khẩu dài ít nhất 8 ký tự.")).toBeVisible();
  await expect(page.getByLabel("Tên đăng nhập mới")).toHaveValue(name);
  await page.getByLabel("Mật khẩu cho người này").fill(password);
  await page.getByRole("button", { name: "Hiện mật khẩu" }).click();
  await expect(page.getByLabel("Mật khẩu cho người này")).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Tạo tài khoản" }).click();
  await expect(page.getByText("Đã tạo tài khoản.")).toBeVisible();

  const other = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const phone = await other.newPage();
  await phone.goto("/dang-nhap");
  await expectPageBasics(phone);
  await phone.getByLabel("Tên đăng nhập").fill(`${password}-go-nham-o-ten`);
  await phone.getByLabel("Mật khẩu").fill(password);
  await phone.getByRole("button", { name: /Đăng nhập/ }).click();
  await expect(phone.getByText("Tên đăng nhập hoặc mật khẩu không đúng.")).toBeVisible();
  await phone.getByLabel("Tên đăng nhập").fill(name.toUpperCase());
  await phone.getByLabel("Mật khẩu").fill(password);
  await phone.getByRole("button", { name: /Đăng nhập/ }).click();
  await expect(phone.getByRole("heading", { name: /Tổng quan/ })).toBeVisible();

  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expectPageBasics(page);
  await page.getByRole("button", { name: "Tắt tài khoản này" }).click();
  await expect(page.getByText("Đã tắt tài khoản.")).toBeVisible();
  await phone.goto("/don-hang");
  await expect(phone).toHaveURL(/dang-nhap/);
  await other.close();

  await page.goto(`/nhat-ky?viec=tai-khoan`);
  await expectPageBasics(page);
  const log = page.getByRole("list", { name: "Các việc đã làm" });
  await expect(log).toContainText(`Tạo tài khoản: ${name}`);
  await expect(log).toContainText(`Tắt tài khoản: ${name}`);
  await expect(log).not.toContainText(password);
  await page.goto("/nhat-ky");
  await expect(log).not.toContainText("go-nham-o-ten");
  await page.goto(`/nhat-ky?nguoi=${name}`);
  await expect(log.getByRole("listitem")).toHaveCount(1); // chỉ có lần đăng nhập
});

test("api/health trả lời khi chưa đăng nhập", async ({ playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const response = await anonymous.get("/api/health");
  expect([response.status(), await response.text()]).toEqual([200, "ok"]);
  await anonymous.dispose();
});
