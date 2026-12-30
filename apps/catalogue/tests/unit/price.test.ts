import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyFilters, parseFilters } from "../../src/lib/filters";
import { getMenuGroups } from "../../src/lib/menu";
import { shownPrice, withShownPrice } from "../../src/lib/price";
import { getQuoteProducts } from "../../src/lib/quote-products";
import { ProductSchema } from "../../src/lib/schema";
import { productLd } from "../../src/lib/seo";
import fixtureProducts from "../fixtures/products.json";

const state = vi.hoisted(() => ({ showPrice: true }));

vi.mock("@/lib/site.config", async (importOriginal) => {
  const { site } = await importOriginal<typeof import("../../src/lib/site.config")>();
  return {
    site: {
      ...site,
      get showPrice() {
        return state.showPrice;
      },
    },
  };
});

const products = fixtureProducts.map((p) => ProductSchema.parse(p));
const bl03 = ProductSchema.parse(fixtureProducts.find((p) => p.sku === "TH-BL03"));
const hidden = { ...bl03, showPrice: false };

describe("giá đang tắt không ra khỏi máy chủ", () => {
  beforeEach(() => {
    state.showPrice = true;
  });

  it("shownPrice: có giá và đang hiện thì trả giá; tắt riêng mẫu, tắt toàn site hay chưa có giá thì null", () => {
    expect(shownPrice(bl03)).toBe(18000);
    expect(shownPrice(hidden)).toBeNull();
    expect(shownPrice({ ...bl03, priceFrom: null })).toBeNull();
    state.showPrice = false;
    expect(shownPrice(bl03)).toBeNull();
  });

  it("JSON-LD: mẫu tắt giá không có offers, không còn con số nào của giá", () => {
    expect(productLd(bl03)).toMatchObject({ offers: { price: 18000, priceCurrency: "VND" } });
    expect(productLd(hidden)).not.toHaveProperty("offers");
    expect(JSON.stringify(productLd(hidden))).not.toContain("18000");
    state.showPrice = false;
    expect(productLd(bl03)).not.toHaveProperty("offers");
  });

  it("withShownPrice: bỏ giá trước khi đưa vào component client, giữ nguyên phần còn lại và bản gốc", () => {
    expect(withShownPrice(hidden)).toEqual({ ...hidden, priceFrom: null });
    expect(hidden.priceFrom).toBe(18000);
    expect(withShownPrice(bl03)).toEqual(bl03);
  });

  it("sắp theo giá thì mẫu tắt giá xuống cuối cùng mẫu chưa có giá, không lộ là rẻ hay đắt", () => {
    const list = products.map((p) => (p.sku === "TH-MC02" ? { ...p, showPrice: false } : p)).map(withShownPrice);
    const sorted = applyFilters(list, parseFilters(new URLSearchParams("sx=gia"))).map((p) => p.sku);
    expect(sorted[0]).toBe("TH-MC01"); // MC02 rẻ nhất, tắt giá thì không còn đứng đầu
    expect(sorted.slice(-5)).toContain("TH-MC02");
  });

  it("menu và bảng hỏi giá không mang giá bị tắt", async () => {
    expect(JSON.stringify(await getMenuGroups())).not.toMatch(/price/i);
    state.showPrice = false;
    expect((await getQuoteProducts()).every((p) => p.price === null)).toBe(true);
  });
});
