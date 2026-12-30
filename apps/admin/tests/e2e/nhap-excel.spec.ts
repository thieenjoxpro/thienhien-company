import ExcelJS from "exceljs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const shot = async (page: Page, info: TestInfo, name: string) => {
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/crm-${name}-${info.project.name}.png`, fullPage: true });
};

/** Điền thêm dòng vào đúng file mẫu tải từ trang, như người dùng làm trong Excel. */
async function fillTemplate(page: Page, rows: (string | number | null)[][]) {
  const template = await page.request.get("/api/export/san-pham.xlsx?mau=1");
  expect(template.headers()["content-type"]).toBe(XLSX);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await template.body()) as unknown as ArrayBuffer);
  const sheet = book.getWorksheet("Hàng hoá");
  if (!sheet) throw new Error("file mẫu thiếu trang Hàng hoá");
  for (const [i, row] of rows.entries()) sheet.getRow(i + 2).values = row;
  return { name: "hang.xlsx", mimeType: XLSX, buffer: Buffer.from(await book.xlsx.writeBuffer()) };
}

test("nhập Excel: dòng sai thì chưa ghi, sửa xong nhập một lần, thêm ảnh là lên web", async ({ page }, info) => {
  const name = `Pano 455 ${info.project.name}`;
  const second = `Bản lề cối 18 ly ${info.project.name}`;
  const pano = [null, name, "Pano", "tấm", null, 455, 705, 0.8, "thep ct3", "moc", null, null, 91000];
  await page.goto("/san-pham");
  await page.getByRole("link", { name: "Nhập từ Excel" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nhập từ Excel" })).toBeVisible();

  await page.getByRole("button", { name: "Kiểm file này" }).click();
  await expect(page.getByText("Chọn file Excel trước.")).toBeVisible();
  await page.getByLabel("File Excel (.xlsx)").setInputFiles(await fillTemplate(page, [pano, [null, second, "Cửa cuốn", "thùng", 18, null, 110, null, "Thép CT3"]]));
  await page.getByRole("button", { name: "Kiểm file này" }).click();
  await expect(page.getByText(/^Có 1 dòng cần sửa, chưa ghi gì/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Dòng cần sửa" })).toContainText('Danh mục: Không có danh mục "Cửa cuốn".');
  await expect(page.getByRole("button", { name: /^Nhập \d/ })).toHaveCount(0);
  await shot(page, info, "nhap-excel-loi");

  await page.getByLabel("File Excel (.xlsx)").setInputFiles(await fillTemplate(page, [pano, [null, second, "Bản lề cối", "cái", 18, null, 110, null, "Thép CT3"]]));
  await page.getByRole("button", { name: "Kiểm file này" }).click();
  // Nút nhập chỉ có khi lần kiểm này xong; "Mẫu mới" thì còn nguyên từ lần trước, chờ nó là quét lúc máy chủ đang đọc file
  await expect(page.getByRole("button", { name: "Nhập 2 mặt hàng" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Mẫu mới" })).toContainText("455 × 705 × 0,8 mm");
  await shot(page, info, "nhap-excel");
  await page.getByRole("button", { name: "Nhập 2 mặt hàng" }).click();
  await expect(page.getByText(/^Đã nhập 2 mặt hàng từ Excel/)).toBeVisible();

  // mẫu mới chưa có ảnh thì chưa lên web
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText("Chưa hiện: thiếu ảnh");
  await row.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("link", { name: "Xem trên trang khách" })).toHaveCount(0);
  await expect(page.getByLabel("Vật liệu")).toHaveValue("Thép CT3");
  await expect(page.getByLabel("Khổ ngang (mm)")).toHaveValue("455");
  await page.getByLabel("File ảnh").setInputFiles("../catalogue/tests/fixtures/photos/TH-BL01-1.webp");
  await page.getByLabel("Mô tả ảnh").last().fill("Pano dập khổ 455 chụp tại xưởng");
  await page.getByRole("button", { name: "Tải ảnh lên" }).click();
  await expect(page.getByText("Đã lưu ảnh.")).toBeVisible();
  await shot(page, info, "sua-san-pham");
  await expect(page.getByRole("link", { name: "Xem trên trang khách" })).toHaveAttribute("href", `http://localhost:4310/san-pham/pano-455-${info.project.name}`);
  await page.goto("/san-pham");
  await expect(row).toContainText("Đang hiện");

  // tải danh sách đang có rồi nhập lại ngay: không đổi gì
  const list = await page.request.get("/api/export/san-pham.xlsx");
  await page.goto("/san-pham/nhap");
  await page.getByLabel("File Excel (.xlsx)").setInputFiles({ name: "san-pham.xlsx", mimeType: XLSX, buffer: await list.body() });
  await page.getByRole("button", { name: "Kiểm file này" }).click();
  await expect(page.getByText("Không có gì thay đổi so với danh sách đang có.")).toBeVisible();
});

test("thêm tay: để trống mã và mô tả thì máy tự điền; mã đã nhập kho không đổi được đơn vị", async ({ page }, info) => {
  const name = `Tôn thử tay ${info.project.name}`;
  await page.goto("/san-pham/moi");
  await page.getByRole("button", { name: "Lưu sản phẩm" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Chưa lưu");
  await expect(page.getByText("Chọn một danh mục.")).toBeVisible();
  await page.getByLabel("Tên", { exact: true }).fill(name);
  await page.getByLabel("Danh mục").selectOption("ton");
  await page.getByLabel("Khổ ngang (mm)").fill("1.070");
  await page.getByLabel("Dày (mm)").fill("4 zem");
  await page.getByLabel("Đơn vị tính").selectOption("mét");
  await page.getByRole("button", { name: "Lưu sản phẩm" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  await expect(page).toHaveURL(/\/san-pham\/TH-[A-Z]{2}\d+/);
  await expect(page.getByLabel("Dày (mm)")).toHaveValue("0,4");
  await expect(page.getByText(`Đang hiện: ${name}, khổ 1070 mm, dày 0,4 mm.`)).toBeVisible();

  const sku = /TH-[A-Z]{2}\d+/.exec(page.url())?.[0] ?? "";
  await page.goto(`/kho/nhap?sku=${sku}`);
  await page.getByLabel(/^Số lượng nhập/).fill("5");
  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByRole("heading", { name: "Đã nhập kho" })).toBeVisible();
  await page.goto(`/san-pham/${sku}`);
  await page.getByLabel("Đơn vị tính").selectOption("tấm");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Mặt hàng này đã bán hoặc đã nhập kho nên không đổi được.")).toBeVisible();
});
