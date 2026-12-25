import { expect, test } from "@playwright/test";
import ExcelJS from "exceljs";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

const money = (text: string) => Number(text.replace(/\D/g, ""));

test("sổ tiền: thu nợ chuyển khoản không vào két, đếm két báo khớp, thiếu, thừa; Excel cộng đúng", async ({ page }, info) => {
  const customer = `Chú Tám sổ tiền ${info.project.name}`;
  const card = (label: string) => page.locator("main ul > li").filter({ hasText: label }).first();
  const amount = async (label: string) => money((await card(label).innerText()).split("\n").find((line) => line.includes("đ") && /\d/.test(line)) ?? "");

  await page.goto("/so-tien");
  const [cash, transfer] = [await amount("Thu tiền mặt"), await amount("Thu chuyển khoản")];

  await page.goto("/khach-hang/moi");
  await page.getByLabel("Tên khách").fill(customer);
  await page.getByLabel("Số tiền nợ cũ").fill("900000");
  await page.getByRole("button", { name: "Lưu khách" }).click();
  await expect(page.getByText("Đã lưu khách.")).toBeVisible();
  for (const [text, method] of [["200000", "Chuyển khoản"], ["50000", "Tiền mặt"]] as const) {
    await page.getByLabel("Khách trả nợ").fill(text);
    await page.getByRole("radio", { name: method }).check();
    await page.getByRole("button", { name: "Lưu khoản trả" }).click();
    await expect(page.getByLabel("Khách trả nợ")).toHaveValue("");
  }
  await expect(page.getByText("Trả nợ, chuyển khoản")).toBeVisible();
  await expect(page.getByText("Đang nợ 650.000 đ")).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: /Thu hôm nay/ }).click();
  await expect(page.getByRole("heading", { name: /^Sổ tiền ngày/ })).toBeVisible();
  expect(await amount("Thu tiền mặt")).toBe(cash + 50_000);
  expect(await amount("Thu chuyển khoản")).toBe(transfer + 200_000);
  await expect(page.getByRole("link", { name: new RegExp(customer) })).toHaveCount(2);

  // két phải có = đầu ngày + thu tiền mặt - chi tiền mặt
  await page.getByLabel("Tiền có sẵn đầu ngày").fill("1000000");
  await page.getByLabel("Đã chi bằng tiền mặt").fill("100000");
  const expected = 1_000_000 + cash + 50_000 - 100_000;
  const counted = page.getByLabel("Đếm được trong két");
  await counted.fill(String(expected));
  await expect(page.getByText("Khớp.")).toBeVisible();
  await counted.fill(String(expected - 20_000));
  await expect(page.getByText("Thiếu 20.000 đ.")).toBeVisible();
  await counted.fill(String(expected + 5_000));
  await expect(page.getByText("Thừa 5.000 đ.")).toBeVisible();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/so-tien-${info.project.name}.png`, fullPage: true });

  await page.getByRole("link", { name: "Xem hôm trước" }).click();
  await expect(page.getByRole("link", { name: "Xem hôm sau" })).toBeVisible();
  await expect(page.getByText(customer)).toHaveCount(0);

  await page.goto("/tong-ket");
  await expect(page.getByRole("list").getByRole("link", { name: /^\d\d\/\d\d\/\d{4}/ }).first()).toBeVisible();
  const file = await page.request.get("/api/export/tong-ket.xlsx");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await file.body()) as unknown as ArrayBuffer);
  const sheet = book.getWorksheet("Tổng kết");
  const last = sheet?.lastRow;
  expect(last?.getCell(1).value).toBe("Cả tháng");
  // cột "Thu tiền mặt": dòng cuối bằng tổng các ngày
  let sum = 0;
  sheet?.eachRow((row, i) => {
    if (i > 1 && row !== last) sum += Number(row.getCell(4).value);
  });
  expect(last?.getCell(4).value).toBe(sum);
  expect(sum).toBeGreaterThanOrEqual(cash + 50_000);
});
