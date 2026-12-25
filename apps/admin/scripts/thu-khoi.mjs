// Thử khói một bản đang chạy sau Caddy: trang khách, đăng nhập, bán một đơn, phiếu PDF, Excel.
//   SITE=https://localhost ADMIN=https://quanly.localhost ADMIN_USERNAME=admin ADMIN_PASSWORD=... pnpm --filter admin thu-khoi
// Tạo một đơn "Khách lẻ" thật trong database rồi huỷ ngay, nên chỉ chạy với bản thử hoặc bản vừa cài.
import { chromium } from "playwright-core";

const { SITE = "https://localhost", ADMIN = "https://quanly.localhost", ADMIN_USERNAME = "admin", ADMIN_PASSWORD = "", CHROMIUM_PATH } = process.env;
const steps = [];
const check = (name, ok, detail = "") => {
  steps.push(ok);
  console.log(`${ok ? "đạt" : "RỚT"}  ${name}${detail ? ` (${detail})` : ""}`);
};

const browser = await chromium.launch({ executablePath: CHROMIUM_PATH || undefined });
try {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: ADMIN });
  const page = await context.newPage();
  page.on("dialog", (dialog) => dialog.accept());
  // Tải bằng fetch trong trang: Chromium tự hiểu *.localhost, còn Node thì không
  const get = (path) =>
    page.evaluate(async (url) => {
      const response = await fetch(url);
      return { status: response.status, head: (await response.text()).slice(0, 4) };
    }, path);
  const home = await page.goto(`${SITE}/`);
  check("trang khách mở được", Boolean(home?.ok()), `HTTP ${home?.status()}`);
  await page.goto("/dang-nhap");
  const locked = await get("/api/export/khach-hang.xlsx");
  check("chưa đăng nhập thì không tải được Excel", locked.status === 401, `HTTP ${locked.status}`);

  await page.getByLabel("Tên đăng nhập").fill(ADMIN_USERNAME);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /Đăng nhập/ }).click();
  await page.getByRole("heading", { name: /Tổng quan/ }).waitFor();
  check("đăng nhập", true);

  await page.goto("/ban-hang");
  await page.getByRole("list", { name: "Khách hay mua" }).getByRole("button", { name: /Khách lẻ/ }).click();
  await page.getByRole("list", { name: "Mặt hàng hay bán" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Trả đủ" }).click();
  await page.getByRole("button", { name: "Xong, in phiếu" }).click();
  await page.getByRole("heading", { name: "Đã lưu đơn" }).waitFor();
  const id = /don-hang\/(\d+)/.exec(page.url())?.[1];
  check("lưu đơn", Boolean(id), `đơn ${id}`);
  const pdf = await get(`/api/orders/${id}/receipt.pdf`);
  check("phiếu PDF", pdf.head === "%PDF", `HTTP ${pdf.status}`);
  const xlsx = await get("/api/export/don-hang.xlsx");
  check("file Excel", xlsx.status === 200, `HTTP ${xlsx.status}`);
  await page.getByRole("button", { name: "Huỷ đơn này" }).click();
  await page.getByText("Đơn này đã huỷ, không tính vào nợ.").waitFor();
  check("huỷ đơn", true);
  for (const path of ["/", "/don-hang", "/khach-hang", "/cong-no", "/kho", "/hoa-don", "/chi-tieu", "/tong-ket", "/tai-khoan", "/nhat-ky", "/san-pham"]) {
    const response = await page.goto(path);
    check(`mở ${path}`, Boolean(response?.ok()), `HTTP ${response?.status()}`);
  }
} catch (error) {
  check("chạy hết các bước", false, String(error).split("\n")[0]);
} finally {
  await browser.close();
}
process.exitCode = steps.every(Boolean) ? 0 : 1;
