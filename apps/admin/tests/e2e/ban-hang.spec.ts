import { readFile, writeFile } from "node:fs/promises";
import ExcelJS from "exceljs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

/** Bấm và đếm số lần chạm của người bán. */
function tapper() {
  let count = 0;
  return {
    tap: async (target: Locator) => {
      count += 1;
      await target.click();
    },
    get count() {
      return count;
    },
  };
}

const tiles = (page: Page) => page.getByRole("list", { name: "Mặt hàng hay bán" }).getByRole("button");

test("luồng chính: khách quen, chạm 3 mặt hàng, trả đủ, in phiếu, tải PDF A5", { tag: "@chu-lon" }, async ({ page }, info) => {
  await page.goto("/ban-hang");
  await expectPageBasics(page);
  const taps = tapper();
  await taps.tap(page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }));
  await taps.tap(tiles(page).nth(0));
  await taps.tap(tiles(page).nth(1));
  await taps.tap(tiles(page).nth(2));
  await taps.tap(page.getByRole("button", { name: "Trả đủ" }));
  await expect(page.getByText("Trả đủ, không nợ thêm")).toBeVisible();
  await page.screenshot({ path: `test-results/review/ban-hang-${info.project.name}.png`, fullPage: true });
  await taps.tap(page.getByRole("button", { name: "Xong, in phiếu" }));

  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();
  const receipt = page.locator("[data-receipt]");
  await expect(receipt).toContainText("Bằng chữ:");
  await expect(receipt).toContainText("không phải hoá đơn GTGT");
  await expect(receipt).not.toContainText("Nợ cũ"); // khách lẻ không in phần nợ
  await expectPageBasics(page);
  expect(taps.count).toBeLessThanOrEqual(8);
  await writeFile(info.outputPath("so-lan-cham.txt"), `${info.project.name}: ${taps.count} lần chạm cho đơn 3 món khách quen\n`);
  await page.screenshot({ path: `test-results/review/phieu-${info.project.name}.png`, fullPage: true });

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Tải PDF" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^phieu-PH\d{6}-khach-le\.pdf$/);
  const pdf = await readFile(await download.path());
  expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  // A5 dọc: 148 x 210 mm = 419,5 x 595,3 pt (Chromium làm tròn)
  const box = /MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf.toString("latin1"));
  expect(Number(box?.[1])).toBeCloseTo(419.5, -1);
  expect(Number(box?.[2])).toBeCloseTo(595.3, -1);
  if (info.project.name === "desktop") await writeFile("test-results/review/phieu-mau.pdf", pdf);
});

test("khách sỉ còn nợ: phiếu in nợ cũ, nợ mới, tổng nợ và VietQR đúng số còn thiếu", async ({ page }, info) => {
  await page.goto("/xuong");
  // Ngân hàng không có trong danh sách thì gõ mã; quên gõ thì báo ngay ở ô đó
  const bank = page.getByLabel("Ngân hàng", { exact: true });
  await bank.selectOption("Ngân hàng khác");
  await page.getByLabel("Mã ngân hàng").fill("");
  await page.getByRole("button", { name: "Lưu thông tin xưởng" }).click();
  await expect(page.getByText(/^Mã ngân hàng gồm đúng 6 chữ số/)).toBeVisible();
  await expect(bank).toHaveValue("khac");
  await bank.selectOption("Vietcombank");
  await expect(page.getByLabel("Mã ngân hàng")).toHaveCount(0);
  await page.getByLabel("Số tài khoản nhận tiền").fill("0123456789");
  await page.getByLabel("Tên chủ tài khoản").fill("NGUYEN VAN A");
  await page.getByRole("button", { name: "Lưu thông tin xưởng" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  await expect(bank).toHaveValue("970436");

  const name = `Anh Hùng ${info.project.name}`;
  await page.goto("/ban-hang");
  await page.getByRole("button", { name: "Thêm khách mới" }).click();
  await page.getByLabel("Tên khách").fill(name);
  await page.getByRole("button", { name: "Lưu khách này" }).click();
  await expect(page.getByText("Không nợ cũ")).toBeVisible();
  await page.getByLabel("Tìm hàng").fill("ban le coi 16");
  await page.getByRole("list", { name: "Mặt hàng tìm được" }).getByRole("button").first().click();
  await page.getByLabel("Số lượng").fill("10");
  await expect(page.getByText("Còn nợ thêm: 180.000 đ")).toBeVisible(); // khách sỉ mặc định chưa trả
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();

  await page.getByRole("link", { name: "Tạo lại từ đơn này" }).click();
  await expect(page.getByText("Nợ cũ: 180.000 đ")).toBeVisible();
  await page.getByRole("button", { name: "Xoá dòng Bản lề cối 16 ly" }).click();
  await page.getByLabel("Tìm hàng").fill("ton phang 1 ly");
  await page.getByLabel("Tìm hàng").press("Enter");
  await page.getByLabel("Khách trả").fill("200");
  await page.getByRole("button", { name: "Thêm 000" }).click();
  await expect(page.getByLabel("Khách trả")).toHaveValue("200.000");
  await expect(page.getByText("Hai trăm nghìn đồng")).toBeVisible();
  await page.getByRole("button", { name: "Chuyển khoản" }).click();
  await page.getByLabel("Ghi chú").fill("Giao sáng mai");
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();

  const receipt = page.locator("[data-receipt]");
  await expect(receipt).toContainText("Khách trả (chuyển khoản)200.000 đ");
  await expect(receipt).toContainText("Ghi chú: Giao sáng mai");
  await expect(receipt).toContainText("Nợ cũ180.000 đ");
  await expect(receipt).toContainText("Nợ mới (đơn này)320.000 đ");
  await expect(receipt).toContainText("Tổng nợ500.000 đ");
  await expect(receipt.getByRole("img", { name: "Mã VietQR chuyển khoản 320.000 đ" })).toBeVisible();
  await expectPageBasics(page);

  const png = await page.request.get(page.url().replace(/\/don-hang\/(\d+).*/, "/api/orders/$1/receipt.png"));
  expect(png.status()).toBe(200);
  expect(png.headers()["content-type"]).toBe("image/png");
});

test("nháp: điền dở, tải lại trang, dữ liệu còn nguyên", async ({ page }) => {
  await page.goto("/ban-hang");
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await tiles(page).nth(3).click();
  await tiles(page).nth(3).click();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.getByText("Đang tiếp tục đơn chưa xong.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Hàng trong đơn" }).getByLabel("Số lượng")).toHaveValue("2");
  await page.getByRole("button", { name: "Bỏ đơn này" }).click();
  await page.reload();
  await expect(page.getByText("Đang tiếp tục đơn chưa xong.")).toHaveCount(0);
});

test("quầy: đơn dài vẫn thấy nút chốt và ô tìm hàng, không cuộn ngang, không thừa khoảng trống", { tag: "@chu-lon" }, async ({ page }, info) => {
  await page.goto("/ban-hang");
  const search = page.getByLabel("Tìm hàng");
  for (const word of ["ban le", "ton", "pano", "mam"]) {
    for (const i of [0, 1]) {
      await search.fill(word);
      await page.getByRole("list", { name: "Mặt hàng tìm được" }).getByRole("button").nth(i).click();
    }
  }
  const lines = page.getByRole("list", { name: "Hàng trong đơn" }).getByRole("listitem");
  await expect(lines).toHaveCount(8);
  const submit = page.getByRole("button", { name: "Xong, in phiếu" });
  if (info.project.name.endsWith("desktop")) {
    await expect(lines.first()).toBeInViewport({ ratio: 1 }); // dòng vừa thêm nằm trên cùng
    await expect(submit).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight), "cả trang vừa khít màn hình").toBeLessThanOrEqual(0);
  }
  // điện thoại cuộn cả trang, máy tính cuộn trong khung: tới dòng cuối thì ô tìm và nút chốt vẫn còn đó
  await lines.last().scrollIntoViewIfNeeded();
  await expect(search).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeInViewport({ ratio: 1 });
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/ban-hang-dai-${info.project.name}.png` });
  await page.getByRole("button", { name: "Mở menu" }).click();
  await expect(page.locator("nav [aria-current=page]")).toHaveText("Bán hàng");
  await expectPageBasics(page);
});

/** Phần giữa của nút nằm trên cùng, không bị thanh chốt đơn đè lên. */
const uncovered = (button: Locator) =>
  button.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [0.1, 0.5, 0.9].every((part) => el.contains(document.elementFromPoint(left + width / 2, top + height * part)));
  });

test("chọn nhanh số tiền: thanh chốt không che nút vừa chạm, và khách có sổ nợ thấy ngay nút Trừ vào nợ", { tag: "@chu-lon" }, async ({ page }, info) => {
  await page.goto("/ban-hang");
  await page.getByRole("button", { name: "Thêm khách mới" }).click();
  await page.getByLabel("Tên khách").fill(`Chị Lan ${info.project.name}`);
  await page.getByRole("button", { name: "Lưu khách này" }).click();
  await expect(page.getByText("Không nợ cũ")).toBeVisible();
  for (const i of [0, 1, 2]) await tiles(page).nth(i).click();
  const largest = page.getByRole("group", { name: "Chọn nhanh số tiền" }).getByRole("button").last();
  await largest.click();
  await expect(page.getByText(/^Tiền thừa trả khách/)).toBeVisible();
  expect(await uncovered(largest), "nút vừa chạm").toBe(true);
  const keep = page.getByRole("button", { name: "Trừ vào nợ" });
  expect(await uncovered(keep), "nút Trừ vào nợ").toBe(true);
  await keep.click();
  await expect(page.getByText(/^Trừ vào nợ: /)).toBeVisible();
  expect(await uncovered(keep), "nút Trừ vào nợ sau khi chạm").toBe(true);
});

test("hai đơn cùng lúc: khách sau bán trước, đơn kia còn nguyên cả khi tải lại; tiền thừa trả khách", async ({ page }) => {
  await page.goto("/ban-hang");
  await tiles(page).nth(0).click();
  await page.getByRole("button", { name: "Thêm đơn" }).click();
  await expect(page.getByRole("list", { name: "Hàng trong đơn" })).toHaveCount(0);
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await page.getByLabel("Tìm hàng").fill("ban le coi 16");
  await page.getByLabel("Tìm hàng").press("Enter");
  await page.getByRole("button", { name: "50.000", exact: true }).click();
  await expect(page.getByText("Tiền thừa trả khách: 32.000 đ")).toBeVisible();
  await expectPageBasics(page);
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.locator("[data-receipt]")).toContainText("Khách trả (tiền mặt)18.000 đ");

  await page.goto("/ban-hang");
  await expect(page.getByText("Đang tiếp tục đơn chưa xong.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Đơn \d$/ })).toHaveCount(1);
  await expect(page.getByRole("list", { name: "Hàng trong đơn" }).getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Bỏ đơn này" }).click();
  await expect(page.getByRole("button", { name: "Lấy lại đơn này" })).toBeVisible();
});

test("API: chưa đăng nhập 401, đơn không có 404, Excel đúng kiểu và số dòng", async ({ page, playwright, baseURL }) => {
  // storageState rỗng: request của test runner mặc định mang cookie đăng nhập của project
  const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  expect((await anonymous.get("/api/orders/1/receipt.pdf")).status()).toBe(401);
  expect((await anonymous.get("/api/export/khach-hang.xlsx")).status()).toBe(401);
  for (const path of ["/api/export/cong-no.xlsx", "/api/export/hoa-don.xlsx", "/api/export/san-pham.xlsx", "/api/export/san-pham.xlsx?mau=1", "/api/export/chi-tieu.xlsx", "/api/export/khach-hang.xlsx?mau=1", "/api/export/ton-dau-ky.xlsx", "/api/export/tong-ket.xlsx", "/api/hoa-don/1"]) expect((await anonymous.get(path)).status(), path).toBe(401);
  expect((await anonymous.get("/phieu/1")).status()).toBe(404); // trang phiếu không công khai
  await anonymous.dispose();

  expect((await page.request.get("/api/orders/999999/receipt.pdf")).status()).toBe(404);
  const pdf = await page.request.get("/api/orders/1/receipt.pdf");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");

  const xlsx = await page.request.get("/api/export/don-hang.xlsx?status=ok");
  expect(xlsx.headers()["content-type"]).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await xlsx.body()) as unknown as ArrayBuffer);
  await page.goto("/don-hang?status=ok");
  const shown = await page.locator("main ul > li").count();
  expect(book.getWorksheet("Đơn hàng")?.rowCount).toBe(shown + 1);
});

test("trang đơn, khách, kho không lộ dữ liệu khi chưa đăng nhập, kể cả request RSC", async ({ playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] }, maxRedirects: 0 });
  for (const path of ["/don-hang", "/don-hang/1", "/khach-hang", "/khach-hang/1", "/khach-hang/moi", "/khach-hang/nhap", "/khach-hang/2/sua", "/kho", "/kho/dau-ky", "/kho/nhap", "/kho/phieu-nhap", "/kho/phieu-nhap/1", "/kho/mat-hang/TH-BL03", "/ban-hang", "/cong-no", "/hoa-don", "/san-pham", "/san-pham/nhap", "/chi-tieu", "/so-tien", "/tim?q=khach", "/tong-ket", "/nhat-ky", "/tai-khoan", "/tai-khoan/moi", "/tai-khoan/1", "/trung-bay", "/trung-bay/moi", "/trung-bay/lam-cong-sat", "/"]) {
    for (const headers of [{}, { RSC: "1" }] as Record<string, string>[]) {
      const response = await anonymous.get(path, { headers });
      const body = await response.text();
      expect(body, `${path} ${JSON.stringify(headers)}`).not.toContain("Khách lẻ");
      expect(body).not.toContain("PH000001");
      expect(body).not.toContain("PN000001");
      expect(body).not.toMatch(/Nợ \d|Mua thiếu|Đang nợ|Anh Hùng|Tuổi nợ|Chờ xuất|Lưu phiếu nhập|Lưu khách|Cần thêm|Đang có|Bán hôm nay|Kiểm file này|Ẩn khỏi trang khách|đã chi|Thu trừ chi|Thu tiền mặt|Người làm|Tạo tài khoản|e2e-ban-hang/);
    }
  }
  await anonymous.dispose();
});

test("In phiếu: bản in của trang đơn đúng một trang A5, không có menu quản trị; đơn huỷ có dấu ĐÃ HUỶ", async ({ page }, info) => {
  await page.goto("/don-hang/1");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("navigation", { name: "Khu quản trị" })).toBeHidden();
  await expect(page.getByRole("button", { name: "In phiếu" })).toBeHidden();
  // ngoài phiếu ra không còn chữ nào trên giấy: đầu trang, lời nhắc, khối hoá đơn, khối huỷ đơn
  const receipt = page.locator("[data-receipt]");
  const printed = (text: string) => text.replace(/\s+/g, " ").trim();
  expect(printed(await page.locator("body").innerText())).toBe(printed(await receipt.innerText()));
  await page.screenshot({ path: `test-results/review/in-tu-don-${info.project.name}.png`, fullPage: true });
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  expect(Number(/MediaBox \[0 0 ([\d.]+)/.exec(pdf)?.[1])).toBeCloseTo(419.5, -1);
  await page.emulateMedia({ media: "screen" });

  if (info.project.name !== "desktop") return; // huỷ đơn một lần là đủ
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Huỷ đơn này" }).click();
  await expect(page.getByText("Đơn này đã huỷ, không tính vào nợ.")).toBeVisible();
  await expect(page.locator("[data-receipt]").getByLabel("Đơn đã huỷ")).toBeVisible();
  await page.locator("[data-receipt]").screenshot({ path: "test-results/review/phieu-da-huy.png" });
});
