import { expectPageBasics } from "./checks";
import { expect, test } from "./test";

const EXPECTED_MESSAGE = [
  "Chào xưởng Thiện Hiền, em cần báo giá sỉ:",
  "1. TH-BL03 Bản lề cối 16 ly (Ø16 × 100 mm), SL: 50 cái",
  "2. TH-PN01 Pano dập ô vuông (400 × 600 × 0,8 mm), SL: 20 tấm",
  "Ghi chú: giao Thủ Đức",
].join("\n");

test("thêm 2 mẫu từ hai trang chi tiết, sửa số lượng, gửi: clipboard đúng nội dung và mở tab zalo.me", async ({ page, context, baseURL }) => {
  const hydrationErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /hydrat/i.test(msg.text())) hydrationErrors.push(msg.text());
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  await context.route("https://zalo.me/**", (route) => route.fulfill({ contentType: "text/html", body: "<title>Zalo</title>" }));

  await page.goto("/san-pham/ban-le-coi-16-ly");
  await page.getByRole("spinbutton", { name: "Số lượng (cái)" }).fill("50");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã thêm TH-BL03 (50 cái) vào danh sách hỏi giá." })).toBeVisible();
  await expect(page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true })).toBeVisible(); // nút giữ nguyên nhãn

  await page.goto("/san-pham/pano-dap-o-vuong");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await page.getByRole("link", { name: "Xem danh sách hỏi giá" }).click();

  await expect(page).toHaveURL(/\/hoi-gia$/);
  await expect(page.locator("main li")).toHaveCount(2);
  await page.getByRole("spinbutton", { name: "Số lượng TH-PN01 (tấm)" }).fill("20");
  await page.reload();
  await expect(page.locator("main li")).toHaveCount(2); // reload không mất danh sách
  await expect(page.getByRole("spinbutton", { name: "Số lượng TH-PN01 (tấm)" })).toHaveValue("20");

  await page.getByRole("textbox", { name: "Ghi chú thêm (không bắt buộc)" }).fill("giao Thủ Đức");
  const [zalo] = await Promise.all([context.waitForEvent("page"), page.locator("main").getByRole("button", { name: "Copy danh sách, mở Zalo" }).click()]);
  await expect(page.getByText(/^Đã copy danh sách\. Trong Zalo, .*ô nhập tin nhắn/)).toBeVisible();
  expect(zalo.url()).toBe("https://zalo.me/0900000000");
  // Clipboard của Windows đổi xuống dòng thành CRLF khi đọc lại; nội dung phải giống từng chữ
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replace(/\r\n/g, "\n")).toBe(EXPECTED_MESSAGE);
  expect(hydrationErrors).toEqual([]);

  await expectPageBasics(page);
});

test("số lượng ngoài 1 đến 9999 báo lỗi dưới ô; bỏ hết mẫu thì có trạng thái rỗng", async ({ page }) => {
  await page.goto("/san-pham/ban-le-coi-16-ly");
  const qty = page.getByRole("spinbutton", { name: "Số lượng (cái)" });
  await qty.fill("10000");
  await expect(page.getByText("Số lượng từ 1 đến 9999.")).toBeVisible();
  await expect(qty).toHaveAttribute("aria-invalid", "true");
  await qty.fill("3");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();

  await page.goto("/hoi-gia");
  await page.getByRole("button", { name: "Bỏ TH-BL03 khỏi danh sách" }).click();
  await expect(page.getByText("Chưa có mẫu nào trong danh sách")).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Xem mẫu" })).toHaveAttribute("href", "/san-pham");
});

test("popup: header mở danh sách tại chỗ, nút cộng từ 100 trở lên tăng 10, Esc đóng", async ({ page }) => {
  await page.goto("/san-pham/ton-phang-1-ly");
  await page.getByRole("spinbutton", { name: "Số lượng (tấm)" }).fill("100");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await page.getByRole("banner").getByRole("link", { name: "Danh sách hỏi giá, 1 mẫu" }).click();
  const dialog = page.getByRole("dialog", { name: /Danh sách hỏi giá \(1 mẫu\)/ });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/san-pham\/ton-phang-1-ly$/); // không rời trang
  const input = dialog.getByRole("spinbutton");
  await expect(input).toHaveValue("100");
  await dialog.getByRole("button", { name: /^Tăng TH-/ }).click();
  await expect(input).toHaveValue("110");
  await dialog.getByRole("button", { name: /^Giảm TH-/ }).click();
  await expect(input).toHaveValue("100");
  await dialog.getByRole("button", { name: /^Giảm TH-/ }).click();
  await expect(input).toHaveValue("99");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

for (const path of ["/san-pham", "/trung-bay"]) {
  test(`${path}: dải cuối trang chỉ cách chọn khi danh sách trống, có mẫu rồi mới mời mở danh sách`, async ({ page }) => {
    await page.goto(path);
    const open = page.locator("main").getByRole("link", { name: "Xem danh sách hỏi giá" });
    await expect(page.getByText("Chưa có mẫu nào trong danh sách hỏi giá")).toBeVisible();
    await expect(open).toHaveCount(0);
    await page.goto("/san-pham/ton-phang-1-ly");
    await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
    await page.goto(path);
    await expect(page.getByText("Chưa có mẫu nào trong danh sách hỏi giá")).toHaveCount(0);
    await expect(open).toHaveAttribute("href", "/hoi-gia");
  });
}

test("rớt mạng đúng lúc mở popup lần đầu: trang vẫn còn, có mạng lại bấm là mở được", async ({ page, context }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const link = page.getByRole("banner").getByRole("link", { name: "Danh sách hỏi giá, 0 mẫu" });
  await context.setOffline(true);
  await link.click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Trang này chưa mở được")).toHaveCount(0); // trang lỗi cũng có h1
  await context.setOffline(false);
  await expect(async () => {
    await link.click();
    await expect(page.getByRole("dialog", { name: "Danh sách hỏi giá (0 mẫu)" })).toBeVisible({ timeout: 2000 });
  }).toPass();
});

test("popup chưa tải được dữ liệu: có nút tải lại, tải được rồi thì câu báo lỗi mất", async ({ page }) => {
  await page.goto("/lien-he");
  await page.route("**/api/hoi-gia", (route) => route.abort(), { times: 1 });
  await page.getByRole("banner").getByRole("link", { name: "Danh sách hỏi giá, 0 mẫu" }).click();
  const dialog = page.getByRole("dialog", { name: "Danh sách hỏi giá (0 mẫu)" });
  await expect(dialog.getByRole("alert")).toContainText("Chưa tải được danh sách");
  await dialog.getByRole("button", { name: "Tải lại danh sách" }).click();
  await expect(dialog.getByText("Chưa có mẫu nào trong danh sách")).toBeVisible();
  await expect(dialog.getByRole("alert")).toHaveCount(0);
});

test("trình duyệt không cho copy: hiện sẵn tin nhắn để chép tay; sửa số lượng sau khi copy thì câu Đã copy mất", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  await context.route("https://zalo.me/**", (route) => route.fulfill({ contentType: "text/html", body: "<title>Zalo</title>" }));
  await page.goto("/san-pham/ban-le-coi-16-ly");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await page.goto("/hoi-gia");
  const send = page.locator("main").getByRole("button", { name: "Copy danh sách, mở Zalo" });
  await send.click();
  const copied = page.getByText(/^Đã copy danh sách/);
  await expect(copied).toBeVisible();
  await page.getByRole("button", { name: "Tăng TH-BL03" }).click();
  await expect(copied).toHaveCount(0);

  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await send.click();
  await expect(page.getByRole("textbox", { name: "Tin nhắn hỏi giá" })).toHaveValue(/TH-BL03 Bản lề cối 16 ly .*SL: 2 cái/);
});

test("nút trong phần gửi nằm gọn trong cột ở mọi khổ máy tính", async ({ page, isMobile }) => {
  test.skip(isMobile, "chạy một lần, tự đổi khổ màn hình");
  await page.goto("/san-pham/ban-le-coi-16-ly");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await page.goto("/hoi-gia");
  const note = page.getByRole("textbox", { name: "Ghi chú thêm (không bắt buộc)" });
  const send = page.locator("main").getByRole("button", { name: "Copy danh sách, mở Zalo" });
  for (const width of [768, 1024, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const [column, button] = [await note.boundingBox(), await send.boundingBox()];
    expect((button?.x ?? 0) + (button?.width ?? Infinity), `khổ ${width}`).toBeLessThanOrEqual((column?.x ?? 0) + (column?.width ?? 0) + 1);
  }
});

test("số mẫu trên header tăng khi thêm", async ({ page }) => {
  await page.goto("/san-pham/ton-phang-1-ly");
  const link = page.getByRole("banner").getByRole("link", { name: /^Danh sách hỏi giá, \d+ mẫu$/ });
  await expect(link).toHaveAccessibleName("Danh sách hỏi giá, 0 mẫu");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await expect(link).toHaveAccessibleName("Danh sách hỏi giá, 1 mẫu");
});

test("chụp trang hỏi giá cho người duyệt", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "chụp một lần");
  await page.goto("/san-pham/ban-le-coi-16-ly");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  await page.goto("/san-pham/mam-cau-thang-tron");
  await page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true }).click();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/hoi-gia");
    await expect(page.locator("main li")).toHaveCount(2);
    await page.screenshot({ path: `test-results/review/hoi-gia-${width}.png`, fullPage: true });
  }
});

test("trang hỏi giá không có thanh hành động dưới đáy (nút Zalo ở đó phải kèm copy danh sách)", async ({ page, isMobile }) => {
  test.skip(!isMobile, "thanh chỉ có dưới 640px");
  await page.goto("/hoi-gia");
  await expect(page.locator("[data-phone-bar]")).toHaveCount(0);
});
