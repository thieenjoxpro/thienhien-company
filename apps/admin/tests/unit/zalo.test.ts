import { describe, expect, it } from "vitest";
import { buildQuoteMessage } from "../../../catalogue/src/lib/quote-message";
import fixtureProducts from "../../../catalogue/src/data/products.json";
import { parsePastedOrder } from "../../src/lib/sales/paste-order";
import { quoteText } from "../../src/lib/sales/quote-text";
import { emptySale, saleReducer } from "../../src/lib/sales/sale-state";

const products = fixtureProducts.map(({ sku, name, unit }) => ({ sku, name, unit }));
const read = (text: string) => {
  const { lines, missed } = parsePastedOrder(text, products);
  return [...lines.map((l) => `${l.sku} ${l.quantity || "?"}`), ...missed.map((m) => `? ${m}`)];
};

describe("dán tin khách nhắn Zalo", () => {
  it("đọc lại đúng tin mà trang khách soạn, đủ mọi mặt hàng", () => {
    const lines = fixtureProducts.map((p, i) => ({ sku: p.sku, name: p.name, spec: p.mainSpec, qty: i + 7, unit: p.unit }));
    const result = parsePastedOrder(buildQuoteMessage("Thiện Hiền", lines, "giao Bình Chánh"), products);
    expect(result).toEqual({ lines: lines.map((l) => ({ sku: l.sku, quantity: String(l.qty) })), missed: [], note: "giao Bình Chánh" });
  });

  it("tin khách tự gõ: mã viết tắt, tên không dấu, số đứng đầu hay cuối, số lẻ, số nghìn", () => {
    expect(read("bl03 x50")).toEqual(["TH-BL03 50"]);
    expect(read("20 TH-BL04")).toEqual(["TH-BL04 20"]);
    expect(read("- ban le coi 16 ly 50 cai")).toEqual(["TH-BL03 50"]);
    expect(read("Em lấy 1.200 cái bản lề cối 14 ly nhé")).toEqual(["TH-BL01 1200"]);
    expect(read("2) 12,5 mét tôn sóng ngói")).toEqual(["TH-TN03 12,5"]);
    expect(read("tôn phẳng 1 ly")).toEqual(["TH-TN02 ?"]); // "1 ly" là tên hàng, không phải số lượng
    expect(read("20 pano hoa mai, 5 pano trống đồng")).toEqual(["TH-PN02 20", "TH-PN04 5"]);
  });

  it("dấu phẩy trong ngoặc là của quy cách, không tách thành món khác", () => {
    expect(read("1. TH-BL03 Bản lề cối 16 ly (100 × 70 mm, 2 lỗ), SL: 50 cái\n2. TH-BL01 Bản lề cối 14 ly (Ø14; 2 lỗ), SL: 8 cái")).toEqual(["TH-BL03 50", "TH-BL01 8"]);
    expect(read("TH-PN02 (400 × 600 mm) 20 tấm, 5 pano trống đồng")).toEqual(["TH-PN02 20", "TH-PN04 5"]);
  });

  it("cùng một món ở hai dòng thì cộng lại", () => {
    expect(read("bl03 10 cái\nbản lề cối 16 ly 5 cái")).toEqual(["TH-BL03 15"]);
  });

  it("không chắc thì trả nguyên dòng chứ không đoán: tên khớp nhiều món, mã lạ, hàng không có", () => {
    expect(read("Alo xưởng ơi\n50 cái bản lề\nTH-BL99 10 cái\n3 bộ khoá cửa")).toEqual(["? 50 cái bản lề", "? TH-BL99 10 cái", "? 3 bộ khoá cửa"]);
    expect(read("")).toEqual([]);
  });
});

describe("tin báo giá", () => {
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const sale = saleReducer(emptySale, { type: "paste", lines: [{ sku: "TH-BL03", quantity: "50", price: "18.000" }, { sku: "TH-PN04", quantity: "1,5", price: "120.000" }], note: "giao tận nơi" });

  it("ghi từng món, giảm giá, tổng cộng, ghi chú", () => {
    expect(quoteText({ ...sale, discount: "30.000" }, bySku, "Thiện Hiền", "26/12/2026")).toBe(
      ["Thiện Hiền báo giá ngày 26/12/2026:", "1. Bản lề cối 16 ly (TH-BL03): 50 cái x 18.000 đ = 900.000 đ", "2. Pano dập trống đồng (TH-PN04): 1,5 tấm x 120.000 đ = 180.000 đ", "Giảm giá: 30.000 đ", "Tổng cộng: 1.050.000 đ", "Ghi chú: giao tận nơi"].join("\n"),
    );
  });

  it("món chưa có giá thì không in tổng sai; món chưa có số lượng thì chưa báo giá", () => {
    const some = quoteText({ ...sale, lines: [{ sku: "TH-BL03", quantity: "2", price: "18.000" }, { sku: "TH-PN03", quantity: "4", price: "" }] }, bySku, "Thiện Hiền", "26/12/2026");
    expect(some).toContain("2. Pano dập lá cây (TH-PN03): 4 tấm, báo giá sau");
    expect(some).not.toContain("Tổng cộng");
    expect(quoteText({ ...sale, lines: [{ sku: "TH-BL03", quantity: "", price: "18.000" }] }, bySku, "Thiện Hiền", "26/12/2026")).toBeNull();
  });

  it("dán tin không ghi đè món và ghi chú đang có", () => {
    const again = saleReducer(sale, { type: "paste", lines: [{ sku: "TH-BL03", quantity: "9", price: "1" }, { sku: "TH-BL01", quantity: "3", price: "15.000" }], note: "khác" });
    expect(again.lines.map((l) => [l.sku, l.quantity])).toEqual([["TH-BL03", "50"], ["TH-PN04", "1,5"], ["TH-BL01", "3"]]);
    expect(again.note).toBe("giao tận nơi");
  });
});
