import ExcelJS from "exceljs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

const VN = "Asia/Ho_Chi_Minh";
const day = (offset: number) => new Intl.DateTimeFormat("en-CA", { timeZone: VN }).format(new Date(Date.now() + offset * 86_400_000));
const shot = async (page: Page, info: TestInfo, name: string) => {
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/crm-${name}-${info.project.name}.png`, fullPage: true });
};
const names = (info: TestInfo) => ({ customer: `Cửa sắt Minh Phát ${info.project.name}`, area: `Long An ${info.project.name}` });

async function openCustomer(page: Page, name: string) {
  await page.goto(`/khach-hang?q=${encodeURIComponent(name)}`);
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

/** Chọn mặt hàng trong ô tìm của phiếu nhập rồi gõ số lượng vào dòng vừa thêm. */
async function addLine(page: Page, search: string, quantity: string) {
  await page.getByLabel("Tìm hàng").fill(search);
  await page.getByRole("list", { name: "Mặt hàng tìm được" }).getByRole("button").first().click();
  await page.getByLabel(/^Số lượng nhập/).last().fill(quantity);
}

test("kho: phiếu xưởng làm ra nhiều mặt hàng, đếm lại, đặt mức tối thiểu, Tổng quan nhắc làm thêm", async ({ page }, info) => {
  await page.goto("/kho/nhap");
  await addLine(page, "ban le coi 16", "0");
  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByText("Số lượng nhập phải lớn hơn 0.")).toBeVisible();
  await page.getByLabel(/^Số lượng nhập/).fill("500");
  await addLine(page, "ton phang 1 ly", "20");
  await expect(page.getByText("2 mặt hàng", { exact: true })).toBeVisible();
  await shot(page, info, "nhap-kho");
  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByRole("heading", { name: "Đã nhập kho" })).toBeVisible();
  await expect(page.getByText(/^Xưởng làm ra, /)).toBeVisible();
  await expect(page.getByRole("table")).not.toContainText("Giá nhập"); // hàng tự làm không có tiền hàng
  await shot(page, info, "phieu-xuong-lam-ra");

  await page.goto("/kho");
  await page.getByLabel("Tìm theo mã hoặc tên").fill("ban le coi 16");
  await page.getByRole("button", { name: "Lọc danh sách" }).click();
  await page.getByRole("link", { name: /Bản lề cối 16 ly/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bản lề cối 16 ly" })).toBeVisible();
  await page.getByLabel(/^Số đếm được/).fill("480");
  await page.getByRole("button", { name: "Lưu số đếm" }).click();
  await expect(page.getByText("Đã lưu số đếm.")).toBeVisible();
  await expect(page.getByText(/^Đang có 480/)).toBeVisible();
  await page.getByLabel(/^Luôn giữ ít nhất/).fill("600");
  await page.getByRole("button", { name: "Lưu mức này" }).click();
  await expect(page.getByText("Đã lưu mức tối thiểu.")).toBeVisible();
  await expect(page.getByLabel(/^Luôn giữ ít nhất/)).toHaveValue("600");
  // Nhập thêm: mở phiếu có sẵn mặt hàng này, chỉ còn gõ số
  await page.getByRole("link", { name: "Nhập thêm" }).click();
  await page.getByLabel(/^Số lượng nhập/).fill("10");
  await page.getByRole("button", { name: "Lưu phiếu nhập kho" }).click();
  await expect(page.getByRole("heading", { name: "Đã nhập kho" })).toBeVisible();
  await page.getByRole("link", { name: "Bản lề cối 16 ly" }).click();
  await expect(page.getByText(/^Đang có 490/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Đếm lại kho" }).first()).toBeVisible();
  await expect(page.getByText("Cần thêm 110 cái để đủ mức tối thiểu.")).toBeVisible();
  await shot(page, info, "kho-mat-hang");

  await page.goto("/kho?loc=thieu");
  await expect(page.getByRole("link", { name: /Bản lề cối 16 ly/ })).toContainText("Cần thêm 110");
  await page.goto("/kho");
  await shot(page, info, "kho");
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Làm thêm hàng/ })).toContainText("Bản lề cối 16 ly (thiếu 110");
});

test("khách: hồ sơ có nợ cũ, lỗi cạnh ô, thu nợ, ghi hẹn; công nợ và Tổng quan cập nhật theo", async ({ page }, info) => {
  const { customer, area } = names(info);
  await page.goto("/khach-hang");
  await page.getByRole("link", { name: "Thêm khách mới" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Thêm khách mới" })).toBeVisible();
  const form = page.locator("form", { has: page.getByRole("button", { name: "Lưu khách" }) });
  await form.getByLabel("Tên khách").fill(customer);
  await form.getByLabel("Số điện thoại").fill("0908 765 432");
  await form.getByLabel("Khu vực").fill(area);
  await form.getByLabel("Tên công ty").fill("Công ty TNHH Minh Phát");
  await form.getByLabel("Mã số thuế").fill("123");
  await form.getByLabel("Số tiền nợ cũ").fill("5000000");
  await form.getByLabel("Tính tới ngày").fill(day(-75));
  await form.getByRole("button", { name: "Lưu khách" }).click();
  await expect(form.getByText(/^Mã số thuế gồm 10 số/)).toBeVisible();
  await expect(form.getByLabel("Tên khách")).toHaveValue(customer);
  await expect(form.getByLabel("Số tiền nợ cũ")).toHaveValue("5.000.000");
  await expect(form.getByLabel("Mã số thuế")).toBeFocused(); // bấm lưu ở đáy màn hình thì được đưa tới ô sai
  // ô sai và lời báo lỗi không nằm dưới thanh lưu dính đáy
  const message = await form.getByText(/^Mã số thuế gồm 10 số/).boundingBox();
  const save = await form.getByText(/^Chưa lưu: sửa các ô/).boundingBox();
  expect((message?.y ?? 0) + (message?.height ?? 0)).toBeLessThan(save?.y ?? 0);
  await shot(page, info, "khach-moi");
  await form.getByLabel("Mã số thuế").fill("0312345678");
  await form.getByRole("button", { name: "Lưu khách" }).click();
  await expect(page.getByText("Đã lưu khách.")).toBeVisible();
  await expect(page.getByText("Đang nợ 5.000.000 đ")).toBeVisible();

  await page.getByLabel("Khách trả nợ").fill("1500000");
  await page.getByRole("button", { name: "Lưu khoản trả" }).click();
  await expect(page.getByText("Đã ghi khoản trả nợ.")).toBeVisible();
  await expect(page.getByText("Đang nợ 3.500.000 đ")).toBeVisible();
  await expect(page.getByLabel("Khách trả nợ")).toHaveValue(""); // không để lại số cũ, tránh ghi hai lần
  await page.getByLabel("Nội dung cần nhớ").fill("Hẹn trả nốt sau khi giao cổng");
  await page.getByLabel("Ngày hẹn (có thể bỏ trống)").fill(day(0));
  await page.getByRole("button", { name: "Lưu ghi chú" }).click();
  await expect(page.getByText("Đã lưu ghi chú.")).toBeVisible();

  // đổi loại khách rồi lưu: mở lại trang sửa, ô chọn phải giữ giá trị mới
  for (const kind of ["le", "si"]) {
    await page.getByRole("link", { name: "Sửa thông tin" }).click();
    await form.getByLabel("Loại khách").selectOption(kind);
    await form.getByRole("button", { name: "Lưu khách" }).click();
    await expect(page.getByText("Đã lưu khách.")).toBeVisible();
    await expect(page.getByText(kind === "le" ? /^Khách lẻ, / : /^Khách sỉ, /)).toBeVisible();
  }
  await page.getByRole("button", { name: "Copy tin nhắc nợ" }).click();
  await expect(page.getByText(/xin gửi công nợ tới hôm nay: 3\.500\.000 đ/)).toBeVisible();
  await shot(page, info, "khach");

  await page.goto("/cong-no?loc=60");
  const row = page.getByRole("listitem").filter({ hasText: customer });
  await expect(row).toContainText("3.500.000 đ");
  await expect(row).toContainText("Lâu nhất 75 ngày");
  await shot(page, info, "cong-no");
  await page.goto("/cong-no?loc=hen");
  await expect(page.getByRole("listitem").filter({ hasText: customer })).toBeVisible();
  // tìm một người: bốn số tổng nhường chỗ cho kết quả; mở khách rồi quay lại vẫn đúng chỗ đang tìm
  await page.getByLabel("Tên hoặc số điện thoại").fill(customer);
  await page.getByRole("button", { name: "Lọc danh sách" }).click();
  await expect(page.getByText("1 khách, đang nợ 3.500.000 đ")).toBeVisible();
  await expect(page.getByText("31 đến 60 ngày")).toHaveCount(0);
  const list = page.url();
  await page.getByRole("link", { name: `Thu nợ: ${customer}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: customer })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Công nợ", exact: true }).click();
  await expect(page.getByText("1 khách, đang nợ 3.500.000 đ")).toBeVisible();
  expect([...new URL(page.url()).searchParams].toSorted()).toEqual([...new URL(list).searchParams].toSorted());

  await page.goto("/");
  await shot(page, info, "tong-quan");
  const more = page.getByText(/^Hiện thêm \d+ lời hẹn$/);
  if (await more.isVisible()) await more.click();
  const todo = page.getByRole("listitem").filter({ hasText: customer }).filter({ has: page.getByRole("button", { name: /việc này$/ }) });
  await expect(todo.getByRole("link", { name: `Gọi ${customer}` })).toHaveAttribute("href", "tel:0908765432");
  await todo.getByRole("button", { name: "Xong việc này" }).click();
  await expect(todo).toContainText("Đã xong");
  await todo.getByRole("button", { name: "Lấy lại việc này" }).click(); // bấm nhầm: dòng vẫn đứng đó, lấy lại được ngay
  await todo.getByRole("button", { name: "Xong việc này" }).click();
  await expect(todo).toContainText("Đã xong");
  await page.reload();
  await expect(todo).toHaveCount(0);

  await page.goto(`/khach-hang?khu=${encodeURIComponent(area)}`);
  await expect(page.getByText(/^1 khách trong danh sách/)).toBeVisible();
  await shot(page, info, "danh-sach-khach");
});

test("hoá đơn: đơn chờ xuất, ghi số kèm PDF, xem lại file, bỏ hoá đơn ghi nhầm", async ({ page }, info) => {
  await openCustomer(page, names(info).customer);
  await page.getByRole("link", { name: "Bán cho khách này" }).click();
  await expect(page.getByText(/Nợ cũ: 3\.500\.000 đ/)).toBeVisible();
  await page.getByLabel("Tìm hàng").fill("ban le coi 16");
  await page.getByRole("list", { name: "Mặt hàng tìm được" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await expect(page.getByRole("heading", { name: "Đã lưu đơn" })).toBeVisible();

  await page.getByRole("button", { name: "Thêm vào chờ xuất" }).click();
  await expect(page.getByText("Đang chờ xuất hoá đơn.")).toBeVisible();
  await expect(page.getByText(/Còn thiếu địa chỉ/)).toBeVisible();
  const orderUrl = page.url().replace(/#.*/, "");
  await page.goto("/hoa-don");
  await expect(page.getByRole("region", { name: /^Chờ xuất/ })).toContainText("Công ty TNHH Minh Phát");

  await page.goto(orderUrl);
  await shot(page, info, "don-cho-hoa-don");
  const number = `1C26TTH ${info.project.name}`;
  await page.getByLabel("Số hoá đơn").fill(number);
  await page.getByLabel("File PDF hoá đơn").setInputFiles({ name: "hoa-don.pdf", mimeType: "application/pdf", buffer: Buffer.from("day khong phai pdf") });
  await page.getByRole("button", { name: "Lưu hoá đơn" }).click();
  await expect(page.getByText("File phải là PDF.")).toBeVisible();
  await expect(page.getByLabel("Số hoá đơn")).toHaveValue(number);
  // file quá nặng bị bỏ khỏi ô: bấm lưu thì nhắc, không lẳng lặng lưu hoá đơn thiếu file
  await page.getByLabel("File PDF hoá đơn").setInputFiles({ name: "nang.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(9 * 1024 * 1024) });
  await expect(page.getByText(/^File này nặng quá 8 MB\./)).toBeVisible();
  await page.getByRole("button", { name: "Lưu hoá đơn" }).click();
  await expect(page.getByText(/bấm lưu lần nữa\.$/)).toBeVisible();
  await expect(page.getByText(/^Đã xuất hoá đơn số/)).toHaveCount(0);
  await page.getByLabel("File PDF hoá đơn").setInputFiles({ name: "hoa-don.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 thu") });
  await page.getByRole("button", { name: "Lưu hoá đơn" }).click();
  await expect(page.getByText(`Đã xuất hoá đơn số ${number}`)).toBeVisible();

  const href = await page.getByRole("link", { name: "Xem PDF hoá đơn" }).getAttribute("href");
  const pdf = await page.request.get(href ?? "");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect(await pdf.text()).toBe("%PDF-1.4 thu");
  expect((await page.request.get("/api/hoa-don/999999")).status()).toBe(404);

  const month = day(0).slice(0, 7);
  await page.goto(`/hoa-don?thang=${month}`);
  await expect(page.getByRole("region", { name: /^Đã xuất/ })).toContainText(number);
  await shot(page, info, "hoa-don");
  const xlsx = await page.request.get(`/api/export/hoa-don.xlsx?thang=${month}`);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load((await xlsx.body()) as unknown as ArrayBuffer);
  expect(book.getWorksheet("Hoá đơn")?.getColumn(2).values).toContain(number);
  const debts = await page.request.get("/api/export/cong-no.xlsx");
  await book.xlsx.load((await debts.body()) as unknown as ArrayBuffer);
  expect(book.getWorksheet("Công nợ")?.getColumn(1).values).toContain(names(info).customer);

  await page.goto(orderUrl);
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Bỏ hoá đơn này" }).click();
  await expect(page.getByText("Đang chờ xuất hoá đơn.")).toBeVisible();
  await page.getByRole("button", { name: "Bỏ khỏi chờ xuất" }).click();
  await expect(page.getByText("Đơn này chưa cần hoá đơn.")).toBeVisible();
});

// Trang khách là ứng dụng khác: việc lọc hàng ẩn kiểm ở catalogue/tests/unit/catalog.test.ts
test("sản phẩm: lọc, ẩn khỏi trang khách, đưa lên lại; hàng ẩn vẫn bán được ở xưởng; mã đã bán không xoá được", async ({ page }, info) => {
  await page.goto("/san-pham?q=ban+le+coi+16");
  await expect(page.getByRole("link", { name: /Bản lề cối 16 ly/ })).toBeVisible();
  await expect(page.getByText(/^Tồn \d/)).toBeVisible();
  const row = page.getByRole("listitem").filter({ hasText: "TH-BL03" });
  await expect(row).toContainText("Đang hiện");
  await page.getByRole("button", { name: "Ẩn khỏi trang khách: Bản lề cối 16 ly" }).click();
  await expect(row).toContainText("Đang ẩn");
  await expect(page.getByRole("button", { name: "Đưa lên trang khách: Bản lề cối 16 ly" })).toBeVisible();
  await page.goto("/san-pham/TH-BL03");
  await expect(page.getByRole("link", { name: "Xem trên trang khách" })).toHaveCount(0);
  // vẫn bán được ở xưởng
  await page.goto("/ban-hang");
  await page.getByLabel("Tìm hàng").fill("ban le coi 16");
  await expect(page.getByRole("list", { name: "Mặt hàng tìm được" }).getByRole("button").first()).toContainText("Bản lề cối 16 ly");
  await page.goto("/san-pham?web=an");
  await page.getByRole("button", { name: "Đưa lên trang khách: Bản lề cối 16 ly" }).click();
  await expect(page.getByRole("button", { name: "Đưa lên trang khách: Bản lề cối 16 ly" })).toHaveCount(0);

  await page.goto("/san-pham/TH-BL03");
  await expect(page.getByLabel("Hiện trên trang khách")).toBeChecked();
  await expect(page.getByRole("link", { name: "Xem trên trang khách" })).toHaveAttribute("href", "http://localhost:4310/san-pham/ban-le-coi-16-ly");
  await expect(page.getByText(/không xoá được/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Xoá sản phẩm" })).toHaveCount(0);
  await page.goto("/san-pham?nhom=ban-le");
  await shot(page, info, "san-pham");
  await page.goto("/danh-muc");
  await shot(page, info, "danh-muc");
});
