import ExcelJS from "exceljs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const shot = async (page: Page, info: TestInfo, name: string) => {
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/${name}-${info.project.name}.png`, fullPage: true });
};

/** Tải file mẫu từ link trên trang, điền như trong Excel, rồi chọn lại ở bước 2. */
async function fillAndCheck(page: Page, link: string, edit: (sheet: ExcelJS.Worksheet) => void) {
  const href = await page.getByRole("link", { name: link }).getAttribute("href");
  const template = await page.request.get(href ?? "");
  expect(template.headers()["content-type"]).toBe(XLSX);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await template.body()) as unknown as ArrayBuffer);
  edit(book.worksheets[0] as ExcelJS.Worksheet);
  await page.getByLabel("File Excel (.xlsx)").setInputFiles({ name: "a.xlsx", mimeType: XLSX, buffer: Buffer.from(await book.xlsx.writeBuffer()) });
  await page.getByRole("button", { name: "Kiểm file này" }).click();
}

test("nhập khách kèm nợ cũ: dòng sai thì chưa ghi, nhập lại cùng file không sinh bản sao", async ({ page }, info) => {
  const [ba, tu] = [`Anh Ba Excel ${info.project.name}`, `Chị Tư Excel ${info.project.name}`];
  const phone = info.project.name === "mobile" ? "0903555001" : "0903555002";
  const good = (sheet: ExcelJS.Worksheet) => {
    sheet.getRow(2).values = [ba, phone, "Sỉ", 1_250_000, null, null, "Long An"];
    sheet.getRow(3).values = [tu];
  };
  await page.goto("/khach-hang");
  await page.getByRole("link", { name: "Nhập từ Excel" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nhập khách từ Excel" })).toBeVisible();
  await fillAndCheck(page, "Tải file mẫu trống", (sheet) => {
    good(sheet);
    sheet.getRow(4).values = [tu, "0911", "Đại lý"];
  });
  await expect(page.getByText(/^Có 2 dòng cần sửa, chưa ghi gì/)).toBeVisible();
  await expect(page.getByRole("region", { name: /^Dòng cần sửa/ })).toContainText("Ghi số điện thoại cho từng dòng để phân biệt");
  await expect(page.getByRole("button", { name: /^Nhập \d/ })).toHaveCount(0);
  await shot(page, info, "nhap-khach-loi");

  await fillAndCheck(page, "Tải file mẫu trống", good);
  await expect(page.getByRole("button", { name: "Nhập 2 khách" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Khách mới (2)" })).toContainText("Nợ cũ 1.250.000 đ");
  await shot(page, info, "nhap-khach");
  await page.getByRole("button", { name: "Nhập 2 khách" }).click();
  await expect(page.getByText("Đã nhập 2 khách từ Excel.")).toBeVisible();
  await page.getByRole("link", { name: new RegExp(ba) }).click();
  await expect(page.getByText("Đang nợ 1.250.000 đ")).toBeVisible();

  await page.goto("/khach-hang/nhap");
  await fillAndCheck(page, "Tải file mẫu trống", good);
  await expect(page.getByText("Không có gì thay đổi so với danh sách đang có.")).toBeVisible();
  await expect(page.getByText("2 khách giữ nguyên.")).toBeVisible();
  await page.goto("/nhat-ky?viec=khach");
  await expect(page.getByText("Nhập khách từ Excel").first()).toBeVisible();
});

test("tồn đầu kỳ: file điền sẵn mặt hàng chưa có trong sổ kho, nhập xong thì vào tồn và không nhập lại được", async ({ page }, info) => {
  const name = `Tôn tồn đầu ${info.project.name}`;
  await page.goto("/san-pham/moi");
  await page.getByLabel("Tên", { exact: true }).fill(name);
  await page.getByLabel("Danh mục").selectOption("ton");
  await page.getByLabel("Khổ ngang (mm)").fill(info.project.name === "mobile" ? "1.071" : "1.072");
  await page.getByLabel("Đơn vị tính").selectOption("mét");
  await page.getByRole("button", { name: "Lưu sản phẩm" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();

  const count = (value: ExcelJS.CellValue) => (sheet: ExcelJS.Worksheet) =>
    sheet.eachRow((row) => {
      if (row.getCell(2).value === name) row.getCell(4).value = value;
    });
  await page.goto("/kho");
  await page.getByRole("link", { name: "Ghi số hàng đang có" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ghi số hàng đang có" })).toBeVisible();
  await fillAndCheck(page, "Tải file để điền", count("nhiều"));
  await expect(page.getByRole("region", { name: /^Dòng cần sửa/ })).toContainText('Tồn đầu kỳ: Không hiểu "nhiều"');
  await fillAndCheck(page, "Tải file để điền", count(320.5));
  await expect(page.getByRole("region", { name: /^Sẽ ghi vào sổ kho/ })).toContainText("Tồn đầu kỳ 320,5 mét");
  await shot(page, info, "ton-dau-ky");
  await page.getByRole("button", { name: "Nhập 1 mặt hàng" }).click();
  await expect(page.getByText("Đã ghi số hàng đang có cho 1 mặt hàng.")).toBeVisible();
  await shot(page, info, "kho-sau-ton-dau-ky");
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText("320,5 mét");

  // mã đã có phát sinh thì không còn trong file điền sẵn
  const template = await page.request.get("/api/export/ton-dau-ky.xlsx");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await template.body()) as unknown as ArrayBuffer);
  const names: unknown[] = [];
  book.worksheets[0]?.eachRow((line) => names.push(line.getCell(2).value));
  expect(names).not.toContain(name);
});
