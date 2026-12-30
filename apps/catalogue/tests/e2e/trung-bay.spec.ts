import { expectPageBasics } from "./checks";
import { expect, test } from "./test";

test("trang trưng bày: bộ chủ xưởng xếp đứng đầu, rồi từng nhóm hàng; bấm ảnh sang trang chi tiết", async ({ page }, info) => {
  await page.goto("/trung-bay");
  const shelves = page.locator("main section[id]");
  // Mẫu chưa có ảnh (TH-TN05) nằm trong bộ thì không hiện
  await expect(shelves.locator("h2")).toHaveText(["Hàng inox", "Pano", "Bản lề", "Tôn", "Mâm cầu thang"]);
  await expect(shelves.first().getByRole("listitem")).toHaveText([/Mâm cầu thang inox/, /Bản lề lá inox 4 phân/]);
  // Nhóm có mẫu tick "Đưa lên trang chủ" thì mẫu đó đứng đầu
  await expect(page.locator("#nhom-pano").getByRole("listitem").first()).toContainText("Pano dập trống đồng");
  await expect(page.locator("#nhom-pano").getByRole("listitem")).toHaveCount(5);
  await expectPageBasics(page);
  await page.getByRole("navigation", { name: "Các kệ trưng bày" }).getByRole("link", { name: "Bản lề" }).click();
  await expect(page.locator("#nhom-ban-le")).toBeInViewport();
  await page.screenshot({ path: `test-results/review/trung-bay-${info.project.name}.png` });
  await page.locator("#nhom-ban-le").getByRole("link", { name: /Bản lề cối 16 ly/ }).click();
  await expect(page).toHaveURL(/\/san-pham\/ban-le-coi-16-ly$/);
});

test("trang trưng bày: màn hình đầu đã thấy hàng, ảnh rõ ngay khi chưa cuộn; nút chọn kệ nằm một dòng", async ({ page }) => {
  await page.goto("/trung-bay");
  const photo = page.locator("main section[id] img").first();
  await expect(photo).toBeVisible();
  const height = page.viewportSize()?.height ?? 0;
  // Trên điện thoại thanh Zalo, Gọi xưởng che 73px dưới cùng: ảnh phải ló ra trên đó ít nhất 100px
  expect((await photo.boundingBox())?.y ?? 9999).toBeLessThan(height - 173);
  const faded = await page
    .locator("main section[id] img")
    .evaluateAll((images) => images.filter((img) => img.getBoundingClientRect().top < window.innerHeight && getComputedStyle(img).opacity !== "1").length);
  expect(faded, "ảnh còn mờ ở màn hình đầu").toBe(0);
  const tops = await page
    .getByRole("navigation", { name: "Các kệ trưng bày" })
    .getByRole("link")
    .evaluateAll((links) => new Set(links.map((link) => link.getBoundingClientRect().top)).size);
  expect(tops).toBe(1);
  await expect(page.locator("main").getByRole("link", { name: "Xem bảng mẫu để in" })).toHaveAttribute("href", "/bang-mau");
});

test("trang trưng bày: các thẻ thường cùng hàng có ảnh cao bằng nhau, số đo thẳng hàng dù tên dài ngắn khác nhau", async ({ page }) => {
  await page.goto("/trung-bay");
  await expect(page.locator("#nhom-pano li")).toHaveCount(5);
  const cards = await page.locator("#nhom-pano li").evaluateAll((items) =>
    items.slice(1).map((li) => {
      const bottom = (selector: string) => Math.round(li.querySelector(selector)?.getBoundingClientRect().bottom ?? -1);
      return { row: Math.round((li as HTMLElement).offsetTop), photo: bottom(":has(> img)") - Math.round(li.getBoundingClientRect().top), spec: bottom("span.font-display") - Math.round(li.getBoundingClientRect().top) };
    }),
  );
  for (const card of cards) {
    const mate = cards.find((other) => other !== card && other.row === card.row);
    expect(Math.abs(card.photo - (mate?.photo ?? -1)), "đáy ảnh lệch").toBeLessThan(2);
    expect(Math.abs(card.spec - (mate?.spec ?? -1)), "số đo lệch").toBeLessThan(2);
  }
});

test("trang chủ: mẫu nổi bật đứng đầu mỗi nhóm", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#mau article").filter({ visible: true }).first()).toContainText("Pano dập trống đồng");
  await page.locator("#mau").getByRole("link", { name: "Xem trang trưng bày" }).click();
  await expect(page).toHaveURL(/\/trung-bay$/);
});

test("trang chi tiết: phóng to ảnh, đổi ảnh bằng nút và phím mũi tên, Esc đóng và focus về chỗ cũ", async ({ page }) => {
  await page.goto("/san-pham/ban-le-coi-16-ly");
  const opener = page.getByRole("button", { name: "Phóng to ảnh" });
  await opener.click();
  const viewer = page.getByRole("dialog", { name: "Ảnh lớn" });
  await expect(viewer.getByText(/ảnh 1 trên 2/)).toBeVisible();
  await expect.poll(() => viewer.locator("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expectPageBasics(page);
  await viewer.getByRole("button", { name: "Xem ảnh sau" }).click();
  await expect(viewer.getByText(/ảnh 2 trên 2/)).toBeVisible();
  await page.keyboard.press("ArrowRight"); // hết ảnh thì quay lại ảnh đầu
  await expect(viewer.getByText(/ảnh 1 trên 2/)).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByText(/ảnh 2 trên 2/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("lật mẫu trước, mẫu sau theo đúng thứ tự trang danh mục, hết nhóm thì không còn nút", async ({ page }) => {
  await page.goto("/danh-muc/pano");
  const names = await page.locator("main article h3").allTextContents();
  expect(names).toHaveLength(6);
  await page.locator("main article h3 a").first().click();
  const pager = page.getByRole("navigation", { name: "Lật mẫu trong nhóm pano" });
  await expect(pager.getByRole("link", { name: /^Mẫu trước/ })).toHaveCount(0);
  for (const name of names.slice(1)) {
    await pager.getByRole("link", { name: `Mẫu sau: ${name}` }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  }
  await expect(pager.getByText("6 trên 6")).toBeVisible();
  await expect(pager.getByRole("link", { name: /^Mẫu sau/ })).toHaveCount(0);
});

test("bảng mẫu: chọn nhóm, bật tắt giá; bản in đủ ảnh, có số điện thoại, không có menu", async ({ page, isMobile }) => {
  await page.goto("/bang-mau");
  const cards = page.locator("main li img");
  await expect(cards).toHaveCount(22);
  await expectPageBasics(page);
  await page.getByRole("button", { name: "Tôn", exact: true }).click();
  await expect(cards.filter({ visible: true })).toHaveCount(4);
  await page.getByRole("button", { name: "Tất cả" }).click();
  const price = page.locator("main li").filter({ hasText: "TH-PN01" }).getByText("85.000đ");
  await expect(price).toBeVisible();
  await page.getByRole("checkbox", { name: "In kèm giá lẻ" }).uncheck();
  await expect(price).toBeHidden();
  await page.getByRole("checkbox", { name: "In kèm giá lẻ" }).check();

  await page.evaluate(() => {
    window.print = () => document.documentElement.setAttribute("data-printed", "");
  });
  await page.getByRole("button", { name: "In bảng mẫu" }).click();
  await expect(page.locator("html[data-printed]")).toBeAttached();
  // Nút in chờ ảnh: tới lúc hộp in mở thì mọi ảnh, kể cả dưới màn hình đầu, đã có hình
  expect(await cards.evaluateAll((list) => (list as HTMLImageElement[]).filter((img) => !(img.complete && img.naturalWidth > 0)).length)).toBe(0);

  await page.emulateMedia({ media: "print" });
  await expect(page.locator("body > header, header").first()).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.getByRole("button", { name: "In bảng mẫu" })).toBeHidden();
  await expect(page.getByText("Điện thoại: 0900 000 000")).toBeVisible();
  if (!isMobile) {
    const pdf = await page.pdf({ path: "test-results/review/bang-mau.pdf", preferCSSPageSize: true, printBackground: true });
    expect((pdf.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length).toBeLessThanOrEqual(3);
  }
});
