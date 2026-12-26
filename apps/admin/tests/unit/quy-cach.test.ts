import { describe, expect, it } from "vitest";
import { parseLength, parseSize, parseThickness, parseWeight, sizeText } from "../../src/lib/admin/measure";
import { productFromForm, valuesOf } from "../../src/lib/admin/product-form";
import { nextSku, standardSpelling } from "../../src/lib/admin/standards";
import { CategorySchema, ProductSchema } from "catalogue/schema";
import fixtureCategories from "../../../catalogue/tests/fixtures/categories.json";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = fixtureProducts.map((p) => ProductSchema.parse(p));
const categories = fixtureCategories.map((c) => CategorySchema.parse(c));
const ctx = { products, categories, originalSku: null };
const pano = { name: "Pano thử 450", categorySlug: "pano", unit: "tấm", widthMm: "450", lengthMm: "700", thicknessMm: "0,8", material: "thep ct3", finish: "MỘC", showOnWeb: "on", showPrice: "on" };

describe("đọc số đo như người xưởng hay gõ", () => {
  it.each([
    ["0,8", 0.8],
    ["0.8 mm", 0.8],
    ["1 ly", 1],
    ["4 zem", 0.4],
    ["4,5 dem", 0.45],
    ["", undefined],
    ["dày", Number.NaN],
  ])("độ dày %j", (text, want) => expect(parseThickness(text)).toEqual(want));

  it.each([
    ["400", 400],
    ["1.250", 1250],
    ["1,2 m", 1200],
    ["1,075 m", 1075],
    ["1.250 mm", 1250],
    ["40cm", 400],
    ["Ø16", 16],
    ["phi 12,7", 12.7],
    ["bốn tấc", Number.NaN],
  ])("chiều dài %j", (text, want) => expect(parseLength(text)).toEqual(want));

  it("khối lượng theo kg hoặc gam", () => expect([parseWeight("0,35"), parseWeight("350 g"), parseWeight("1.234 kg")]).toEqual([0.35, 0.35, 1.234]));

  it.each([
    ["400 × 600 mm", "400 × 600 mm", undefined],
    ["400x600x0.8", "400 × 600 mm", 0.8],
    ["Ø16 x 100", "Ø16 × 100 mm", undefined],
    ["phi 90 x 2,0", "Ø90 mm", 2],
    ["Khổ 1070, dày 4 zem", "Khổ 1070 mm", 0.4],
    ["1.250 * 2.500", "1250 × 2500 mm", undefined],
  ])("kích thước gộp %j", (text, size, thickness) => {
    const parsed = parseSize(text);
    expect(parsed && sizeText(parsed.size)).toBe(size);
    expect(parsed?.thickness).toBe(thickness);
  });

  it("kích thước không hiểu thì trả null", () => expect(["theo yêu cầu", "400 x", "1x2x3x4"].map(parseSize)).toEqual([null, null, null]));
});

describe("quy cách sinh ra thông số trên web", () => {
  it("mẫu đang có: tách ra ô rồi lưu lại, không đổi chữ nào", () => {
    for (const product of products) {
      const result = productFromForm(valuesOf(product), { ...ctx, originalSku: product.sku });
      expect(result.ok ? { ...result.data, updatedAt: product.updatedAt } : result.errors).toEqual(product);
    }
  });

  it("mẫu mới: tự cấp mã, sửa cách viết vật liệu, viết bảng thông số, dòng trên thẻ và mô tả", () => {
    const result = productFromForm({ ...pano, weightKg: "1,75", packing: "20 tấm một kiện", "spec-0-label": "Tải trọng", "spec-0-value": "50 kg" }, ctx);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    expect(result.data.sku).toBe(nextSku("pano", products, categories));
    expect(result.data.specs).toEqual([
      { label: "Kích thước", value: "450 × 700 mm" },
      { label: "Độ dày", value: "0,8 mm" },
      { label: "Vật liệu", value: "Thép CT3" },
      { label: "Bề mặt", value: "Mộc" },
      { label: "Khối lượng", value: "1,75 kg" },
      { label: "Đơn vị tính", value: "Tấm" },
      { label: "Quy cách đóng gói", value: "20 tấm một kiện" },
      { label: "Tải trọng", value: "50 kg" },
    ]);
    expect(result.data).toMatchObject({
      mainSpec: "450 × 700 × 0,8 mm",
      summary: "Pano thử 450, 450 × 700 mm, thép CT3 dày 0,8 mm, bề mặt mộc.",
      filters: { thicknessMm: 0.8, material: "Thép CT3", finish: "Mộc" },
    });
  });

  it("đổi số đo thì mô tả máy viết đổi theo, mô tả người viết giữ nguyên", () => {
    const made = productFromForm(pano, ctx);
    if (!made.ok) throw new Error(JSON.stringify(made.errors));
    const list = { ...ctx, products: [...products, made.data], originalSku: made.data.sku };
    expect(productFromForm({ ...valuesOf(made.data), thicknessMm: "1" }, list)).toMatchObject({ ok: true, data: { mainSpec: "450 × 700 × 1,0 mm", summary: expect.stringContaining("dày 1,0 mm") } });
    const own = "Pano dập một mặt cho cửa cổng hai cánh, đặt khổ riêng được.";
    expect(productFromForm({ ...valuesOf(made.data), summary: own, thicknessMm: "1" }, list)).toMatchObject({ ok: true, data: { summary: own } });
  });

  it("form trống: chỉ báo các ô phải điền, không báo ô máy tự điền", () => {
    const result = productFromForm({ unit: "cái", showOnWeb: "on" }, ctx);
    expect(result.ok ? [] : Object.keys(result.errors).toSorted()).toEqual(["categorySlug", "name", "thicknessMm"]);
  });

  it("lỗi nằm đúng ô: gõ mét vào ô mm, vừa đường kính vừa khổ, trùng tên", () => {
    const errorsOf = (change: Record<string, string>) => {
      const result = productFromForm({ ...pano, ...change }, ctx);
      return result.ok ? [] : Object.keys(result.errors);
    };
    expect(errorsOf({ widthMm: "0,45" })).toEqual(["widthMm"]);
    expect(errorsOf({ diameterMm: "300" })).toEqual(["widthMm"]);
    expect(errorsOf({ thicknessMm: "abc" })).toEqual(["thicknessMm"]);
    expect(errorsOf({ name: products[0]?.name.toUpperCase() ?? "", slug: "pano-thu" })).toEqual(["name"]);
  });
});

describe("quy chuẩn mã và cách viết", () => {
  it("mã kế tiếp theo nhóm cha, tránh mã đã giữ chỗ; nhóm chính chưa có mẫu vẫn có chữ nhóm", () => {
    const top = Math.max(...products.flatMap((p) => /^TH-BL(\d+)$/.exec(p.sku)?.[1] ?? []).map(Number));
    const code = (n: number) => `TH-BL${String(n).padStart(2, "0")}`;
    expect(nextSku("ban-le-coi", products, categories)).toBe(code(top + 1));
    expect(nextSku("ban-le", products, categories, [code(top + 1)])).toBe(code(top + 2));
    expect(nextSku("ton", [], categories)).toBe("TH-TN01");
    expect(nextSku("nhom-la", [], categories)).toBe("");
  });

  it("về đúng cách viết đang dùng, tên lạ thì giữ", () => {
    expect(standardSpelling(" thep  ct3 ", ["Inox 304", "Thép CT3"])).toBe("Thép CT3");
    expect(standardSpelling("Gang", ["Thép CT3"])).toBe("Gang");
  });
});
