import type { Page } from "@playwright/test";
import { expectPageBasics } from "./checks";
import { expect, test } from "./test";

const visiblePrimaries = (page: Page) =>
  page.$$eval("[data-primary-action]", (buttons) =>
    buttons.filter((button) => {
      const box = button.getBoundingClientRect();
      return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
    }).length,
  );

test("h1 gọi tên loại hàng và người mua, tiêu đề bằng Barlow Condensed, chữ thường bằng Be Vietnam Pro, tự host", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Pano, bản lề, tôn, mâm cầu thang giá sỉ cho đại lý và thợ");
  await expect(page.getByText(/^22 mẫu có sẵn mã, kích thước và độ dày/)).toBeVisible();

  await page.evaluate(() => document.fonts.ready);
  // next/font đặt tên họ chữ riêng; họ đầu tiên phải là font tự host đã tải xong, không phải font dự phòng
  const loaded = await heading.evaluate((el) => {
    const first = getComputedStyle(el).fontFamily.split(",")[0]?.trim() ?? "";
    return document.fonts.check(`700 38px ${first}`, "Thiện Hiền") && !/fallback|sans-serif|arial/i.test(first);
  });
  expect(loaded).toBe(true);
  const fonts = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((name) => name.includes(".woff2")),
  );
  expect(fonts.some((url) => url.includes("barlow_condensed_vietnamese_700"))).toBe(true);
  expect(fonts.some((url) => url.includes("be_vietnam_pro_vietnamese_400"))).toBe(true);
  expect(fonts.every((url) => url.startsWith(new URL(page.url()).origin))).toBe(true);

  await expectPageBasics(page);
});

test("màn hình đầu có đủ hai nút Zalo và Gọi; tên hàng và giá sỉ không bị ngắt giữa chừng", async ({ page, isMobile }) => {
  for (const [width, height] of isMobile ? ([[360, 740], [390, 844]] as const) : ([[1024, 768], [1280, 800], [1366, 625], [1024, 640]] as const)) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator("main > section").first();
    await expect(hero.getByRole("link", { name: "Hỏi giá qua Zalo" }), `khổ ${width}`).toBeInViewport({ ratio: 1 });
    await expect(hero.getByRole("link", { name: "Gọi 0900 000 000" }), `khổ ${width}`).toBeInViewport({ ratio: 1 });
    for (const phrase of ["mâm cầu thang", "giá sỉ"]) {
      expect(await page.locator("h1").getByText(phrase, { exact: true }).evaluate((el) => el.getClientRects().length), `khổ ${width}: "${phrase}" bị ngắt`).toBe(1);
    }
  }
});

test("khối 3 bước: chữ trên nút mở danh sách nằm một dòng ở mọi khổ", async ({ page, isMobile }) => {
  test.skip(isMobile, "chạy một lần, tự đổi khổ màn hình");
  await page.goto("/");
  const button = page.locator("#cach-hoi-gia").getByRole("link", { name: /^Mở danh sách hỏi giá/ });
  for (const width of [360, 768, 900, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const lines = await button.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size;
    });
    expect(lines, `khổ ${width}`).toBe(1);
  }
});

test.describe("trang chủ ở 1440×900 (design V2)", () => {
  test.skip(({ isMobile }) => isMobile, "đo ở khổ desktop");
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
  });

  test("đủ khối đúng thứ tự: hero, nhóm hàng, mẫu theo tab, 3 bước, ghé xưởng", async ({ page }) => {
    const headings = await page.locator("main > section").evaluateAll((sections) => sections.map((s) => s.querySelector("h1, h2")?.textContent));
    expect(headings).toEqual([
      "Pano, bản lề, tôn, mâm cầu thang giá sỉ cho đại lý và thợ",
      "Bốn nhóm hàng",
      "Mẫu đang có tại xưởng",
      "Hỏi giá sỉ trong 3 bước",
      "Ghé xưởng xem hàng",
    ]);
  });

  test("tab nhóm hàng: một nhóm hiện mỗi lúc, số trên tab đếm từ dữ liệu, đổi tab đổi thẻ", async ({ page }) => {
    const block = page.locator("#mau");
    const visible = block.locator("article").filter({ visible: true });
    await expect(block.getByRole("button", { name: /^Pano \(\d+\)$/ })).toHaveAttribute("aria-pressed", "true");
    await expect(visible.first()).toContainText("TH-PN");
    const tab = block.getByRole("button", { name: /^Bản lề \((\d+)\)$/ });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(visible.first()).toContainText("TH-BL");
    await expect(visible).toHaveCount(4);
    await expect(block.getByRole("link", { name: /^Xem tất cả 8 mẫu bản lề/ })).toBeVisible();
  });

  test("mỗi khối có đúng một tiêu đề; ảnh trong các kệ hàng đã tải", async ({ page }) => {
    for (const block of await page.locator("main > section").all()) {
      await block.scrollIntoViewIfNeeded();
      await expect(block.locator("h1, h2")).toHaveCount(1);
      // Chỉ ảnh của tab đang mở: các tab ẩn chưa tải ảnh (lazy)
      const images = block.locator("article img").filter({ visible: true });
      if ((await images.count()) === 0) continue;
      await expect
        .poll(() => images.evaluateAll((list) => list.every((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0)))
        .toBe(true);
    }
  });

  test("nút Zalo của hero mở zalo.me; nút Gọi nổi luôn ở góc phải dưới, nút Zalo nổi chỉ hiện khi không còn nút Zalo nào khác", async ({ page }) => {
    const hero = page.locator("main > section").first();
    await expect(hero.locator("[data-primary-action]")).toHaveCount(1);
    await expect(hero.getByRole("link", { name: "Hỏi giá qua Zalo" })).toHaveAttribute("href", "https://zalo.me/0900000000");
    const zalo = page.getByRole("link", { name: "Nhắn Zalo cho xưởng" });
    const call = page.getByRole("link", { name: "Gọi xưởng", exact: true }).last();
    await expect(call).toBeInViewport();
    await expect(zalo).toBeHidden();
    await page.mouse.wheel(0, 2400);
    await expect(zalo).toBeInViewport();
    await expect(call).toBeInViewport();
    await expect(call).toHaveAttribute("href", "tel:0900000000");
    expect(await visiblePrimaries(page)).toBeLessThanOrEqual(1);
  });

  test("bấm Thêm vào hỏi giá trên thẻ thì số đếm trên header tăng, bấm lần nữa thì bỏ", async ({ page }) => {
    const button = page.getByRole("button", { name: /^Thêm vào hỏi giá\W+Pano dập chữ thọ$/ });
    const count = page.getByRole("link", { name: /^Danh sách hỏi giá, \d+ mẫu$/ });
    await expect(count).toHaveAccessibleName("Danh sách hỏi giá, 0 mẫu");
    await button.click();
    await expect(page.getByRole("button", { name: /^Đã thêm vào hỏi giá\W+Pano dập chữ thọ$/ })).toHaveAttribute("aria-pressed", "true");
    await expect(count).toHaveAccessibleName("Danh sách hỏi giá, 1 mẫu");
    await page.getByRole("button", { name: /^Đã thêm vào hỏi giá\W+Pano dập chữ thọ$/ }).click();
    await expect(count).toHaveAccessibleName("Danh sách hỏi giá, 0 mẫu");
  });
});

/** Quãng tháo rời hiện tại của từng món trên cửa, theo thứ tự nhóm hàng; "none" là còn ráp nguyên. */
const apart = (page: Page) =>
  page.locator("[data-scene]").evaluate((scene) =>
    ["upper", "hinge", "sheet", "post"].map((part) => {
      const el = scene.querySelector(`[class*="_${part}"]`);
      return el ? getComputedStyle(el).translate : "thiếu";
    }),
  );
const still = (value: string) => value === "none" || value.split(" ").every((length) => Math.abs(parseFloat(length)) < 1);

test.describe("cánh cửa 3D ở hero", () => {
  test("cuộn thì tháo rời đủ bốn món theo thứ tự; link bốn nhóm hàng luôn bấm được", async ({ page, isMobile }) => {
    await page.goto("/");
    const scene = page.locator("[data-scene]");
    const top = await scene.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    // Điện thoại đo theo lúc cảnh đi qua màn hình, máy tính đo theo px đã cuộn (hero đứng yên)
    const [start, end] = isMobile ? [Math.max(0, top - 800), top + 40] : [0, 680];
    await page.evaluate((y) => window.scrollTo(0, y), start);
    await expect.poll(async () => (await apart(page)).every(still)).toBe(true);
    const order: number[] = [];
    for (let y = start; y <= end; y += 40) {
      await page.evaluate((value) => window.scrollTo(0, value), y);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      (await apart(page)).forEach((value, index) => {
        if (!still(value) && !order.includes(index)) order.push(index);
      });
    }
    expect(order).toEqual([0, 1, 2, 3]);
    await expect(scene.getByRole("link")).toHaveText([/^Pano\s*\d+ mẫu$/, /^Bản lề\s*\d+ mẫu$/, /^Tôn\s*\d+ mẫu$/, /^Mâm cầu thang\s*\d+ mẫu$/]);
    await scene.getByRole("link", { name: /^Bản lề/ }).click();
    await expect(page).toHaveURL(/\/danh-muc\/ban-le$/);
  });

  test("máy tính: hero đứng yên trong lúc tháo rời nên chữ và nút vẫn trong màn hình", async ({ page, isMobile }) => {
    test.skip(isMobile, "điện thoại không giữ hero đứng yên, trang không dài thêm");
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
    await expect(page.locator("main > section").first().getByRole("link", { name: "Hỏi giá qua Zalo" })).toBeInViewport({ ratio: 1 });
  });

  test("bật giảm chuyển động: cửa ráp nguyên, vẫn đủ hình khối, trang không dài thêm", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const hero = page.locator("main > section").first();
    await page.evaluate(() => window.scrollTo(0, 400));
    expect((await apart(page)).every(still)).toBe(true);
    expect(await page.locator('[data-scene] [class*="_tilt"]').evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
    const spare = await hero.evaluate((el) => el.getBoundingClientRect().bottom - Math.max(...[...el.children].filter((child) => child.getClientRects().length).map((child) => child.getBoundingClientRect().bottom)));
    expect(spare).toBeLessThan(2); // không có quãng 560px giữ hero đứng yên
  });
});

test.describe("xoay cửa 3D bằng tay", () => {
  const stageOf = (page: Page) => page.locator("[data-scene] > [data-gate]").first();
  /** Cửa vẽ bằng CSS. Khung này rộng 0px nên toBeVisible luôn báo ẩn: đo thẳng thuộc tính visibility. */
  const cssDoor = (page: Page) => stageOf(page).locator('[class*="_tilt"]');
  const yaw = async (page: Page) => Number(await stageOf(page).getAttribute("data-yaw"));
  /** Ngón tay thật: trình duyệt tự quyết đây là kéo xoay hay cuộn trang (page.mouse không thử được việc đó). */
  const swipe = async (page: Page, dx: number, dy: number) => {
    const box = await stageOf(page).boundingBox();
    if (!box) throw new Error("không thấy cánh cửa");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let step = 1; step <= 10; step++) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * step) / 10, y: y + (dy * step) / 10 }] });
      await page.waitForTimeout(16);
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };

  test("mở trang và cuộn thì chưa tải phần 3D; đưa tay vào kéo thì tải và cửa xoay theo", async ({ page, isMobile }) => {
    const scripts: string[] = [];
    page.on("request", (request) => request.resourceType() === "script" && scripts.push(request.url()));
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("[data-scene]").scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[data-scene] canvas")).toHaveCount(0);
    const before = scripts.length;

    const box = await stageOf(page).boundingBox();
    if (!box) throw new Error("không thấy cánh cửa");
    if (isMobile) await swipe(page, 120, 0);
    else {
      await page.mouse.move(box.x + 200, box.y + 200);
      await page.mouse.down();
      await page.mouse.move(box.x + 320, box.y + 200, { steps: 8 });
      await page.mouse.up();
    }
    await expect(page.locator("[data-scene] canvas")).toBeVisible();
    expect(scripts.length).toBeGreaterThan(before);
    await expect.poll(() => yaw(page)).toBeGreaterThan(30); // kéo 120px là 54 độ, chưa kể đà
    await expect(cssDoor(page)).toHaveCSS("visibility", "hidden"); // không vẽ hai cánh cửa chồng nhau
  });

  test("hai nút xoay dùng được bằng bàn phím; cuộn vẫn tháo rời khi đã bật 3D", async ({ page, isMobile }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Xoay cửa sang phải" }).press("Enter");
    await expect.poll(() => yaw(page)).toBe(45);
    await page.getByRole("button", { name: "Xoay cửa sang trái" }).press("Enter");
    await page.getByRole("button", { name: "Xoay cửa sang trái" }).press("Enter");
    await expect.poll(() => yaw(page)).toBe(-45);
    await expectPageBasics(page);
    if (isMobile) return;
    // Hero đứng yên nên chỉ hình WebGL làm ảnh chụp khác đi: chụp hai lần tại chỗ phải giống, cuộn rồi phải khác
    const shot = () => stageOf(page).screenshot();
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect.poll(async () => (await shot()).equals(await shot())).toBe(true);
    const joined = await shot();
    await page.evaluate(() => window.scrollTo(0, 640));
    await expect.poll(async () => (await shot()).equals(joined)).toBe(false);

    // Rê chuột vào link nhóm hàng thì món đó ngả vàng cả ở bản 3D, rời ra thì về màu thép
    await expect.poll(async () => (await shot()).equals(await shot())).toBe(true);
    const steel = await shot();
    await page.locator("[data-scene]").getByRole("link", { name: /^Tôn/ }).hover();
    await expect.poll(async () => (await shot()).equals(steel)).toBe(false);
    await page.mouse.move(0, 0);
    await expect.poll(async () => (await shot()).equals(steel)).toBe(true);
  });

  test("điện thoại: vuốt dọc trên cửa vẫn là cuộn trang", async ({ page, isMobile }) => {
    test.skip(!isMobile, "chỉ màn cảm ứng");
    await page.goto("/");
    await page.locator("[data-scene]").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 200));
    const from = await page.evaluate(() => window.scrollY);
    await swipe(page, 0, -160);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(from + 80);
    await expect(stageOf(page)).toHaveAttribute("data-gate", "wait"); // chỉ cuộn qua thì không tải phần 3D
  });

  test("rời trang rồi quay lại thì cửa vẫn hiện; máy không có WebGL thì còn cửa CSS", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Xoay cửa sang phải" }).click();
    await expect(page.locator("[data-scene] canvas")).toBeVisible();
    await page.locator("[data-scene]").getByRole("link", { name: /^Pano/ }).click();
    await expect(page).toHaveURL(/\/danh-muc\/pano$/);
    await page.mouse.move(0, 0); // chuột nằm sẵn trên cửa thì quay lại là bản 3D mở ngay
    await page.goBack();
    await expect(stageOf(page)).toHaveAttribute("data-gate", "wait");
    await expect(page.locator("[data-scene] canvas")).toHaveCount(0);
    await expect(cssDoor(page)).toHaveCSS("visibility", "visible");

    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.reload();
    await page.getByRole("button", { name: "Xoay cửa sang phải" }).click();
    await expect(stageOf(page)).toHaveAttribute("data-gate", "none");
    await expect(cssDoor(page)).toHaveCSS("visibility", "visible");
    await expect(page.locator("[data-scene]").getByRole("button")).toHaveCount(0);
  });
});

test("ảnh sản phẩm dựng đứng dần lên khi cuộn tới, cuộn qua rồi thì đứng thẳng", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("main li").filter({ has: page.locator("img") }).first();
  const place = async (visible: number) => {
    await card.evaluate((el, px) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight + px), visible);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    return Number(await card.locator("img").evaluate((img) => getComputedStyle(img).opacity));
  };
  expect(await place(30)).toBeLessThan(0.8);
  expect(await place(400)).toBe(1);
});

test("trang danh sách: chưa cuộn thì ảnh thẻ trong màn hình đầu đã rõ hẳn, thẻ dưới vẫn hiện dần", async ({ page, isMobile }) => {
  test.skip(isMobile, "tự đổi khổ màn hình");
  for (const path of ["/san-pham", "/danh-muc/ban-le"]) {
    for (const [width, height] of [
      [360, 740],
      [390, 844],
      [768, 1024],
      [1366, 768],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const images = page.locator("main article img");
      await expect(images.first()).toBeAttached();
      const faded = await images.evaluateAll((list) => list.filter((img) => img.getBoundingClientRect().top < window.innerHeight && getComputedStyle(img).opacity !== "1").length);
      expect(faded, `${path} khổ ${width}`).toBe(0);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/san-pham");
  expect(await page.locator("main article img").last().evaluate((img) => Number(getComputedStyle(img).opacity))).toBeLessThan(1);
});

test("tab nhóm hàng trên điện thoại nằm một hàng cuộn ngang; bấm tab bị khuất thì tab trôi vào màn hình, trang không cuộn ngang", async ({ page, isMobile }) => {
  test.skip(!isMobile, "từ 768px đủ chỗ cho mọi tab");
  await page.goto("/");
  const tabs = page.locator("#mau button[aria-controls]");
  await tabs.first().scrollIntoViewIfNeeded();
  expect(await tabs.evaluateAll((list) => new Set(list.map((tab) => tab.getBoundingClientRect().top)).size)).toBe(1);
  await tabs.last().click();
  await expect(tabs.last()).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#mau article").filter({ visible: true })).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("nhiều nhóm hàng: từ 768px hàng tab xuống dòng, trang không cuộn ngang", async ({ page, isMobile }) => {
  test.skip(isMobile, "dưới 768px hàng tab cuộn ngang");
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  // Fixture có bốn nhóm, còn một hàng; chủ xưởng thêm được nhóm mới ở trang quản lý
  await page.locator("#mau button[aria-controls]").last().evaluate((tab) => {
    for (let i = 0; i < 6; i++) tab.after(tab.cloneNode(true));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("in trang danh sách mẫu thì ảnh nào cũng rõ, kể cả ảnh chưa cuộn tới", async ({ page }) => {
  await page.goto("/san-pham");
  await expect(page.locator("main article").nth(8)).toBeAttached();
  await page.emulateMedia({ media: "print" });
  expect(await page.locator("main article img").evaluateAll((images) => images.filter((img) => getComputedStyle(img).opacity !== "1").length)).toBe(0);
});

test.describe("lưới sản phẩm", () => {
  test.skip(({ isMobile }) => isMobile, "tự đổi khổ màn hình");

  test("trang danh sách: 2 cột dưới 768px, 3 cột từ 768px, 4 cột từ 1280px (cạnh cột lọc); không cuộn ngang ở 320px", async ({ page }) => {
    for (const [width, columns] of [
      [320, 2],
      [390, 2],
      [768, 3],
      [1024, 3],
      [1280, 4],
      [1440, 4],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/san-pham");
      await expect(page.locator("main article").nth(columns), `khổ ${width} đã có đủ thẻ`).toBeVisible(); // lưới stream sau khung trang
      const lefts = await page.locator("main article").evaluateAll((items) => new Set(items.map((li) => Math.round(li.getBoundingClientRect().left))).size);
      expect(lefts, `khổ ${width}`).toBe(columns);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `khổ ${width} cuộn ngang`).toBeLessThanOrEqual(0);
    }
  });

  test("nút trên thẻ một dòng trước và sau khi bấm; tên, số đo, giá của thẻ cùng hàng thẳng nhau", async ({ page }) => {
    for (const width of [360, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, cards] of [
        ["/", "#mau article"],
        ["/danh-muc/ton", "main article"],
      ] as const) {
        await page.goto(path);
        const visible = page.locator(cards).filter({ visible: true });
        const button = visible.first().getByRole("button");
        /** Chữ nhìn thấy trên nút (bỏ đoạn sr-only phía sau): khoảng hở hẹp nhất tới mép nút, và số dòng. */
        const label = () =>
          button.evaluate((el) => {
            const range = document.createRange();
            range.selectNodeContents(el.querySelector("span")?.firstChild ?? el);
            const [text, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()];
            return { room: Math.min(text.left - box.left, box.right - text.right), lines: range.getClientRects().length };
          });
        for (const pressed of ["false", "true"]) {
          await expect(button, `${path} khổ ${width}`).toHaveAttribute("aria-pressed", pressed);
          const { room, lines } = await label();
          expect(room, `${path} khổ ${width}, đã thêm: ${pressed}`).toBeGreaterThan(6);
          expect(lines, `${path} khổ ${width}, đã thêm: ${pressed}`).toBe(1);
          await button.click();
        }
        const uneven = await visible.evaluateAll((list) => {
          const rows = new Map<number, Set<string>>();
          for (const card of list) {
            const tops = ["h3", "div + p", "button"].map((part) => Math.round(card.querySelector(part)?.getBoundingClientRect().top ?? 0)).join();
            const row = Math.round(card.getBoundingClientRect().top);
            rows.set(row, (rows.get(row) ?? new Set()).add(tops));
          }
          return [...rows.values()].filter((set) => set.size > 1).length;
        });
        expect(uneven, `${path} khổ ${width}: thẻ cùng hàng lệch nhau`).toBe(0);
      }
    }
  });
});

test("trang danh mục có breadcrumb, gồm hàng của danh mục con; danh mục lạ trả 404", async ({ page }) => {
  await page.goto("/danh-muc/ban-le");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bản lề");
  await expect(page.getByRole("link", { name: /^Bản lề cối 4 mẫu$/ })).toHaveAttribute("href", "/danh-muc/ban-le-coi");
  await expect(page.getByRole("navigation", { name: "Đường dẫn" }).getByRole("link", { name: "Trang chủ" })).toBeVisible();
  await expect(page.getByText("8 mẫu", { exact: true })).toBeVisible();
  await expect(page.locator("main article")).toHaveCount(8);

  await page.goto("/danh-muc/ban-le-coi");
  await expect(page.getByRole("navigation", { name: "Đường dẫn" }).getByRole("link", { name: "Bản lề" })).toBeVisible();

  const response = await page.goto("/danh-muc/khong-co");
  expect(response?.status()).toBe(404);
});

for (const path of ["/san-pham", "/danh-muc/pano"]) {
  test(`${path}: axe sạch, không cuộn ngang, vùng chạm từ 44px`, async ({ page }) => {
    await page.goto(path);
    await expectPageBasics(page);
  });
}

test("chụp trang chủ, cửa hàng cho người duyệt (test-results/review)", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "chụp một lần, tự đổi khổ");
  test.setTimeout(120_000);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of [
      ["home", "/"],
      ["san-pham", "/san-pham"],
    ]) {
      await page.goto(path ?? "/");
      await page.evaluate(() => document.fonts.ready);
      // Cuộn dần xuống cuối để ảnh lười tải hết, rồi về đầu trang mới chụp
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 60));
        }
      });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `test-results/review/${name}-${width}.png`, fullPage: true });
    }
  }
});
