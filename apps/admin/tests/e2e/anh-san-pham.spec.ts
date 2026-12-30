import { expect, test } from "@playwright/test";
import { expectPageBasics } from "../../../catalogue/tests/e2e/checks";

const PHOTO = "../catalogue/tests/fixtures/photos/TH-BL01-1.webp";

test("thêm sản phẩm xong thấy ngay chỗ thêm ảnh; ảnh quá nặng, sai loại, mô tả ngắn đều báo trước khi gửi", async ({ page }, info) => {
  await page.goto("/san-pham/moi");
  await page.getByLabel("Tên", { exact: true }).fill(`Pano thêm ảnh ${info.project.name}`);
  await page.getByLabel("Danh mục").selectOption("pano");
  await page.getByLabel("Khổ ngang (mm)").fill(info.project.name === "mobile" ? "431" : "432");
  await page.getByLabel("Đơn vị tính").selectOption("tấm");
  await page.getByRole("button", { name: "Lưu sản phẩm" }).click();
  await expect(page.getByText("Đã lưu. Thêm ảnh ngay bên dưới thì khách mới thấy mẫu này trên trang khách.")).toBeVisible();
  const file = page.getByLabel("File ảnh");
  await expect(file).toBeInViewport();
  await expectPageBasics(page);
  await page.screenshot({ path: `test-results/review/san-pham-moi-xong-${info.project.name}.png` });

  let sent = 0;
  page.on("request", (request) => (sent += request.method() === "POST" ? 1 : 0));
  const picked = () => file.evaluate((input: HTMLInputElement) => input.files?.length);
  const submit = page.getByRole("button", { name: "Tải ảnh lên" });
  const alt = page.getByLabel("Mô tả ảnh");
  await alt.fill("Pano dập khổ 431 chụp tại xưởng");
  // 11 MB: hơn mức 10 MB của server action, gửi đi là rơi vào trang lỗi
  await file.setInputFiles({ name: "nang.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(11 * 1024 * 1024) });
  await expect(page.getByText(/^Ảnh này nặng quá 8 MB\./)).toBeVisible();
  expect(await picked()).toBe(0);
  await submit.click();
  await file.setInputFiles({ name: "bang-gia.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await expect(page.getByText(/^Chỉ nhận ảnh jpg, png hoặc webp\./)).toBeVisible();
  // mô tả quá ngắn: file đã chọn còn nguyên
  await file.setInputFiles(PHOTO);
  await expect(page.getByText(/^Chỉ nhận ảnh/)).toHaveCount(0);
  await alt.fill("pano");
  await submit.click();
  expect(await alt.evaluate((input: HTMLInputElement) => input.validity.tooShort)).toBe(true);
  expect(await picked()).toBe(1);
  expect(sent).toBe(0);

  await alt.fill("Pano dập khổ 431 chụp tại xưởng");
  await submit.click();
  await expect(page.getByText("Đã lưu ảnh.")).toBeVisible();
  await expect(page.getByLabel("Mô tả ảnh 1")).toHaveValue("Pano dập khổ 431 chụp tại xưởng");
});
