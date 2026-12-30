import { readFileSync } from "node:fs";
import { expectPageBasics } from "./checks";
import { expect, test } from "./test";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/products.json", import.meta.url), "utf8")) as {
  slug: string;
  images: unknown[];
}[];
const visibleSlugs = fixture.filter((p) => p.images.length > 0).map((p) => p.slug);
const cards = (page: import("@playwright/test").Page) => page.locator("main article");

test.describe("lọc và tìm trên /san-pham", () => {
  test.skip(({ isMobile }) => isMobile, "bộ lọc nằm trên lưới từ 1024px");

  test("lọc ghi lên URL, reload giữ nguyên, Xoá lọc trả về đủ", async ({ page }) => {
    await page.goto("/san-pham");
    await expect(cards(page)).toHaveCount(22);
    const filters = page.locator("main").getByRole("group", { name: "Vật liệu" });
    await filters.getByRole("checkbox", { name: /Thép SS400/ }).check();
    await expect(page).toHaveURL(/vl=thep-ss400/);
    await expect(cards(page)).toHaveCount(4);

    await page.locator("main").getByRole("group", { name: "Độ dày" }).getByRole("checkbox", { name: /3,0 mm/ }).check();
    await expect(page).toHaveURL(/day=3/);
    await expect(cards(page)).toHaveCount(2); // VÀ giữa nhóm: SS400 và dày 3,0 mm

    await page.reload();
    await expect(cards(page)).toHaveCount(2);
    await expect(filters.getByRole("checkbox", { name: /Thép SS400/ })).toBeChecked();

    await page.getByRole("link", { name: "Xoá lọc" }).click();
    await expect(page).toHaveURL(/\/san-pham$/);
    await expect(cards(page)).toHaveCount(22);
  });

  test("tìm không dấu theo mã; không khớp thì có dòng trạng thái rỗng", async ({ page }) => {
    await page.goto("/san-pham");
    await page.getByRole("searchbox", { name: "Tìm theo mã hoặc tên" }).fill("ban le coi");
    await expect(page).toHaveURL(/q=ban\+le\+coi/);
    await expect(cards(page)).toHaveCount(4);
    await page.getByRole("searchbox", { name: "Tìm theo mã hoặc tên" }).fill("zzz");
    await expect(page.getByText("Không có mẫu nào khớp với lọc này.")).toBeVisible();
  });

  // React ngừng nhận sự kiện từ lúc view transition bắt đầu tới lúc đổi DOM: gõ đúng khoảng đó từng bị mất
  test("gõ đúng lúc hiệu ứng chuyển lưới bắt đầu thì vẫn tìm", async ({ page }) => {
    await page.goto("/san-pham");
    await expect(cards(page)).toHaveCount(22);
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      let typed = false;
      document.startViewTransition = (update) => {
        const transition = start(update);
        const box = document.querySelector<HTMLInputElement>("main aside input[type=search]");
        if (!typed && box) {
          typed = true;
          queueMicrotask(() => {
            box.focus();
            document.execCommand("insertText", false, "ban le coi");
          });
        }
        return transition;
      };
    });
    await page.locator("main").getByRole("group", { name: "Vật liệu" }).getByRole("checkbox", { name: /Thép SS400/ }).check();
    await expect(page.getByRole("searchbox", { name: "Tìm theo mã hoặc tên" })).toHaveValue("ban le coi");
    await expect(page).toHaveURL(/q=ban\+le\+coi/);
  });

  test("vào trang chi tiết rồi Back thì lọc vẫn còn", async ({ page }) => {
    await page.goto("/san-pham?vl=inox-201&sx=gia");
    await expect(cards(page)).toHaveCount(2);
    await cards(page).first().getByRole("link").click();
    await expect(page).toHaveURL(/\/san-pham\/[a-z0-9-]+$/);
    await page.goBack();
    await expect(page).toHaveURL(/vl=inox-201&sx=gia/);
    await expect(cards(page)).toHaveCount(2);
    await expect(page.getByRole("combobox", { name: "Sắp xếp" })).toHaveValue("gia");
  });

  test("cột danh mục gạch chân mục đang xem, kèm số mẫu", async ({ page }) => {
    await page.goto("/danh-muc/ban-le-coi");
    const current = page.getByRole("navigation", { name: "Danh mục" }).locator('[aria-current="page"]');
    await expect(current).toHaveText(/Bản lề cối\s*4/);
  });
});

test("dưới 1024px, nút Lọc mẫu mở bảng lọc toàn màn hình", async ({ page, isMobile }) => {
  test.skip(!isMobile, "chỉ dưới 1024px");
  await page.goto("/san-pham");
  await page.getByRole("button", { name: "Lọc mẫu" }).click();
  const panel = page.getByRole("dialog", { name: "Lọc mẫu" });
  await expect(panel).toBeVisible();
  await panel.getByRole("checkbox", { name: /Inox 201/ }).check();
  await panel.getByRole("button", { name: /Xem 2 mẫu/ }).click();
  await expect(panel).toBeHidden();
  await expect(cards(page)).toHaveCount(2);
});

test("điện thoại: thanh lọc một hàng, trang nhóm có danh mục con vẫn thấy hàng ở màn hình đầu, hộp trợ giúp nằm cuối lưới", async ({ page, isMobile }) => {
  test.skip(!isMobile, "từ 1024px lọc và hộp trợ giúp nằm ở cột trái");
  await page.goto("/danh-muc/ban-le");
  await expect(cards(page).first()).toBeVisible();
  // Thanh Zalo, Gọi xưởng che 73px dưới cùng: ảnh mẫu đầu tiên ló ra trên đó ít nhất 100px
  expect((await cards(page).first().boundingBox())?.y ?? 9999).toBeLessThan(844 - 173);
  const help = page.getByRole("link", { name: "Gửi ảnh qua Zalo" }).filter({ visible: true });
  await expect(help).toHaveCount(1);
  expect((await help.boundingBox())?.y ?? 0).toBeGreaterThan((await cards(page).last().boundingBox())?.y ?? 9999);

  await page.setViewportSize({ width: 360, height: 740 });
  const [count, open, sort] = await Promise.all([
    page.getByText("8 mẫu", { exact: true }).boundingBox(),
    page.getByRole("button", { name: "Lọc mẫu" }).boundingBox(),
    page.getByRole("combobox", { name: "Sắp xếp" }).boundingBox(),
  ]);
  const middle = (box: typeof count) => (box ? box.y + box.height / 2 : -1);
  expect(Math.abs(middle(count) - middle(open))).toBeLessThan(4);
  expect(Math.abs(middle(open) - middle(sort))).toBeLessThan(4);
});

test.describe("trang chi tiết", () => {
  test("ở 1440×900, mọi trang chi tiết có giá, bảng số đo và nút thêm vào hỏi giá trong màn hình đầu", async ({ page, isMobile }) => {
    test.skip(isMobile, "đo ở khổ desktop");
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const slug of visibleSlugs) {
      await page.goto(`/san-pham/${slug}`);
      const add = page.locator("main").getByRole("button", { name: "Thêm vào hỏi giá", exact: true });
      expect((await add.boundingBox())?.y ?? 9999, slug).toBeLessThan(900);
      await expect(page.locator("main dl dt"), slug).toHaveText(["Kích thước", "Độ dày", "Vật liệu", "Bề mặt"]);
      await expect(page.locator("main dl"), slug).toBeInViewport({ ratio: 1 });
      await expect(page.locator("main table tr").first(), slug).toBeAttached();
    }
  });

  test("điện thoại: tên, số đo, giá đứng trước ảnh trong DOM và nằm trong màn hình đầu; số gọi xưởng bấm được", async ({ page, isMobile }) => {
    test.skip(!isMobile, "từ 768px ảnh sang cột trái");
    await page.goto("/san-pham/pano-dap-o-vuong");
    const main = page.locator("main");
    const top = async (locator: import("@playwright/test").Locator) => (await locator.boundingBox())?.y ?? 9999;
    const [name, price, photo] = [await top(page.getByRole("heading", { level: 1 })), await top(main.getByText("85.000đ").first()), await top(main.locator("img").first())];
    expect(name).toBeLessThan(price);
    expect(price).toBeLessThan(photo);
    expect(photo).toBeLessThan(450);
    await expect(main.getByText("400 × 600 × 0,8 mm").first()).toBeInViewport();
    expect(await page.getByRole("heading", { level: 1 }).evaluate((h1) => Boolean(h1.compareDocumentPosition(document.querySelector("main img") ?? h1) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await expect(main.getByRole("link", { name: /^Gọi xưởng/ })).toHaveAttribute("href", "tel:0900000000");
  });

  test("bảng số đo: mỗi giá trị nằm trên một dòng, không chạm vạch ngăn, kể cả tên vật liệu và bề mặt dài", async ({ page, isMobile }) => {
    test.skip(isMobile, "tự đổi khổ màn hình");
    test.setTimeout(60_000);
    for (const slug of ["ton-song-ngoi-ma-mau", "pano-dap-la-cay", "ton-phang-1-ly"]) {
      await page.goto(`/san-pham/${slug}`);
      for (const width of [360, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const cells = await page.locator("main dl dd").evaluateAll((list) =>
          list.map((dd) => {
            const range = document.createRange();
            range.selectNodeContents(dd);
            const room = (dd.parentElement?.getBoundingClientRect().right ?? 0) - range.getBoundingClientRect().right;
            return { lines: Math.round(dd.getBoundingClientRect().height / parseFloat(getComputedStyle(dd).lineHeight)), room };
          }),
        );
        expect(cells.map((cell) => cell.lines), `${slug} khổ ${width}`).toEqual([1, 1, 1, 1]);
        expect(Math.min(...cells.map((cell) => cell.room)), `${slug} khổ ${width}`).toBeGreaterThan(6);
      }
    }
  });

  test("nút nổi không che khối mua ở bất kỳ vị trí cuộn nào, nút Gọi luôn còn", async ({ page, isMobile }) => {
    test.skip(isMobile, "nút nổi có từ 640px");
    test.setTimeout(90_000);
    for (const width of [640, 768, 1024, 1280, 1366, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/san-pham/pano-dap-o-vuong");
      const call = page.getByRole("link", { name: "Gọi xưởng", exact: true }).last();
      await expect(call).toBeInViewport();
      const covered = await page.evaluate(async () => {
        const hits = new Set<string>();
        const targets = [...document.querySelectorAll("main [data-buy] button, main [data-buy] a")];
        for (let y = 0; y < document.body.scrollHeight; y += 24) {
          window.scrollTo(0, y);
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          for (const float of document.querySelectorAll(".dock > a")) {
            const a = float.getBoundingClientRect();
            for (const target of targets) {
              const b = target.getBoundingClientRect();
              if (a.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hits.add(target.textContent ?? "");
            }
          }
        }
        return [...hits];
      });
      expect(covered, `khổ ${width}`).toEqual([]);
      await expect(call).toBeInViewport();
    }
  });

  test("đổi ảnh bằng hàng ảnh nhỏ; cùng nhóm có tối đa 4 thẻ; mẫu vừa xem ghi lại mẫu trước", async ({ page }) => {
    await page.goto("/san-pham/ban-le-coi-16-ly");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bản lề cối 16 ly");
    const main = page.locator("main img").first();
    const before = await main.getAttribute("src");
    await page.getByRole("button", { name: "Xem ảnh 2" }).click();
    await expect(page.getByRole("button", { name: "Xem ảnh 2" })).toHaveAttribute("aria-pressed", "true");
    expect(await page.locator("main img").first().getAttribute("src")).not.toBe(before);

    const related = page.getByRole("region", { name: "Cùng nhóm bản lề" });
    await expect(related.locator("article")).toHaveCount(4);
    await expect(page.getByRole("region", { name: "Mẫu vừa xem" })).toHaveCount(0);

    await page.goto("/san-pham/pano-dap-o-vuong");
    await expect(page.getByRole("region", { name: "Mẫu vừa xem" }).getByText("TH-BL03")).toBeVisible();
    await expectPageBasics(page);
  });

  test("mã lạ trả 404", async ({ page }) => {
    const response = await page.goto("/san-pham/khong-co-ma-nay");
    expect(response?.status()).toBe(404);
  });
});

test("chụp chi tiết, cửa hàng có lọc cho người duyệt", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "chụp một lần");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of [
      ["chi-tiet", "/san-pham/ban-le-coi-16-ly"],
      ["san-pham-loc", "/san-pham?vl=thep-ct3"],
    ] as const) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `test-results/review/${name}-${width}.png`, fullPage: true });
    }
  }
});
