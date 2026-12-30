import { expectPageBasics } from "./checks";
import { expect, test } from "./test";

test.describe("menu điện thoại", () => {
  test.skip(({ isMobile }) => !isMobile, "menu toàn màn hình chỉ có dưới 1024px");

  test("mở và đóng bằng bàn phím, giữ focus trong menu, Esc đóng", async ({ page }) => {
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Mở menu" });
    const menu = page.getByRole("dialog", { name: "Menu" });

    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await expect(opener).toHaveAttribute("aria-expanded", "true");

    const focusInMenu = () => menu.evaluate((node) => node.contains(document.activeElement));
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      expect(await focusInMenu(), `Tab lần ${i + 1} thoát khỏi menu`).toBe(true);
    }
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await focusInMenu(), `Shift+Tab lần ${i + 1} thoát khỏi menu`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(opener).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await page.getByRole("button", { name: "Đóng menu" }).focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("bấm vào nhóm hàng trong menu thì menu đóng", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Mở menu" }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu.getByRole("link", { name: "Tất cả sản phẩm" })).toHaveAttribute("href", "/san-pham");
    await menu.getByRole("link", { name: "Bản lề" }).click();
    await expect(page).toHaveURL(/\/danh-muc\/ban-le$/);
    await expect(menu).toBeHidden();
  });
});

test("bản đồ Google: chưa cuộn thì không tải, cuộn tới chân trang mới tải một lần, trang không nhảy", async ({ page }) => {
  const maps: string[] = [];
  page.on("request", (request) => new URL(request.url()).hostname.endsWith("google.com") && maps.push(request.url()));
  await page.goto("/san-pham", { waitUntil: "networkidle" });
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Mở trên Google Maps" })).toHaveAttribute("href", "https://maps.google.com/?q=Binh+Tan");
  await expect(footer.locator("iframe")).toHaveCount(0);
  expect(maps).toEqual([]);

  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  for (const top of [before, 0, before]) await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top).then(() => page.waitForTimeout(200));
  await expect(footer.locator("iframe")).toHaveAttribute("title", /^Bản đồ đường tới xưởng Thiện Hiền/);
  await expect.poll(() => maps).toEqual(["https://www.google.com/maps/embed?pb=thu"]);
  expect(await height()).toBe(before);
});

test.describe("trình duyệt chưa chạy JS", () => {
  test.use({ javaScriptEnabled: false });

  test("chân trang vẫn có link chỉ đường, bản đồ không tải", async ({ page }) => {
    await page.goto("/lien-he");
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Mở trên Google Maps" })).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
  });
});

test("điện thoại: nhóm hàng và hỗ trợ khách đứng cạnh nhau, chân trang gọn dưới một màn hình rưỡi", async ({ page, isMobile }) => {
  test.skip(!isMobile, "máy tính xếp bốn cột");
  await page.goto("/lien-he");
  const footer = page.getByRole("contentinfo");
  const top = async (name: string) => (await footer.getByRole("navigation", { name }).boundingBox())?.y;
  expect(await top("Sản phẩm")).toBe(await top("Hỗ trợ khách"));
  expect((await footer.boundingBox())?.height).toBeLessThan(844 * 1.5);
});

test("hai lề của header, các khối và footer trùng nhau từng pixel ở 1440 và 390", async ({ page, isMobile }) => {
  test.skip(isMobile, "chạy một lần, tự đổi khổ màn hình");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/dev/ui");
    const edges = await page.$$eval("header [data-frame], main [data-frame], footer [data-frame]", (frames) =>
      frames
        .filter((frame) => frame.getBoundingClientRect().width > 0)
        .map((frame) => {
          const box = frame.getBoundingClientRect();
          const style = getComputedStyle(frame);
          return [box.left + parseFloat(style.paddingLeft), box.right - parseFloat(style.paddingRight)];
        }),
    );
    expect(edges.length, `khổ ${width}: thiếu khung để đo`).toBeGreaterThanOrEqual(3);
    const [first] = edges;
    for (const edge of edges) expect(edge, `khổ ${width}: lề lệch`).toEqual(first);
    const expectedLeft = width >= 1024 ? Math.max(32, (width - 1248) / 2) : 16;
    expect(first?.[0], `khổ ${width}: lề trái`).toBe(expectedLeft);
  }
});

test("đầu trang: logo, danh sách hỏi giá và nút bên cạnh cùng một hàng ở mọi khổ", async ({ page, isMobile }) => {
  test.skip(isMobile, "chạy một lần, tự đổi khổ màn hình");
  await page.goto("/lien-he");
  for (const width of [360, 390, 640, 768, 1024, 1100, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const middles = await page.locator("header").evaluate((header) =>
      [...header.querySelectorAll('a[href="/"], a[href="/hoi-gia"], [data-primary-action], button[aria-haspopup]')]
        .map((el) => el.getBoundingClientRect())
        .filter((box) => box.width > 0)
        .map((box) => box.top + box.height / 2),
    );
    expect(middles.length, `khổ ${width}`).toBe(3);
    expect(Math.max(...middles) - Math.min(...middles), `khổ ${width}: nút rớt xuống hàng riêng`).toBeLessThan(4);
  }
});

test("khối Ghé xưởng liền chân trang, không hở dải trắng", async ({ page }) => {
  await page.goto("/");
  const gap = await page.evaluate(() => {
    const block = document.querySelector("#xuong")?.getBoundingClientRect();
    const footer = document.querySelector("footer")?.getBoundingClientRect();
    return block && footer ? footer.top - block.bottom : null;
  });
  expect(gap).toBe(0);
});

test("thanh hành động điện thoại chỉ hiện khi không còn nút chính nào trong màn hình", async ({ page, isMobile }) => {
  await page.goto("/dev/ui");
  const bar = page.locator("[data-phone-bar]");
  if (!isMobile) {
    await expect(bar).toBeHidden();
    return;
  }
  await expect(bar).toBeVisible(); // đầu trang: nút chính của header ẩn dưới 640px
  await page.getByRole("heading", { name: "Nút" }).scrollIntoViewIfNeeded();
  await page.locator("main [data-primary-action]").first().scrollIntoViewIfNeeded();
  await expect(bar).toBeHidden();
  await page.getByRole("heading", { name: "Ảnh và giá" }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("link", { name: "Gọi xưởng" })).toHaveAttribute("href", "tel:0900000000");
  // Nhãn không được rớt dòng: hai nút đúng 48px ở khổ 390
  for (const name of ["Hỏi giá qua Zalo", "Gọi xưởng"]) {
    expect((await bar.getByRole("link", { name }).boundingBox())?.height).toBe(48);
  }
  await page.screenshot({ path: "test-results/review/phone-bar-390.png" });
});

for (const path of ["/", "/dev/ui"]) {
  test(`${path}: axe sạch, không cuộn ngang, vùng chạm từ 44px`, async ({ page }) => {
    await page.goto(path);
    await expectPageBasics(page);
  });
}

test("/dev/ui: chụp cả trang cho người duyệt (test-results/review)", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "chụp một lần, tự đổi khổ");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/dev/ui");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `test-results/review/dev-ui-${width}.png`, fullPage: true });
  }
});
