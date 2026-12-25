// @vitest-environment node
import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import type { Table } from "../../src/lib/admin/import-columns";
import { planImport } from "../../src/lib/admin/import-plan";
import { nextSku } from "../../src/lib/admin/standards";
import { CategorySchema, ProductSchema, type Product } from "catalogue/schema";
import { readTable } from "../../src/lib/server/import-sheet";
import { productSheet } from "../../src/lib/server/product-sheet";
import fixtureCategories from "../../../catalogue/tests/fixtures/categories.json";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = fixtureProducts.map((p) => ProductSchema.parse(p));
const categories = fixtureCategories.map((c) => CategorySchema.parse(c));
const ctx = { products, categories, used: new Set<string>() };
const first = products[0] as Product;

const table = (headers: string[], ...rows: Table["rows"][number]["cells"][]): Table => ({ headers, rows: rows.map((cells, i) => ({ line: i + 2, cells })) });
function run(t: Table, context = ctx) {
  const plan = planImport(t, context);
  if (!plan.ok) throw new Error(plan.message);
  return plan;
}
const asFile = (data: Uint8Array | string, name = "hang.xlsx") => new File([data as BlobPart], name);
async function read(data: Uint8Array | string) {
  const result = await readTable(asFile(data));
  if ("error" in result) throw new Error(result.error);
  return result.table;
}
async function book(build: (sheet: ExcelJS.Worksheet, book: ExcelJS.Workbook) => void) {
  const file = new ExcelJS.Workbook();
  build(file.addWorksheet("Bảng giá"), file);
  return new Uint8Array(await file.xlsx.writeBuffer());
}

describe("xuất ra rồi nhập lại", () => {
  it("không đổi mặt hàng nào", async () => {
    const plan = run(await read(new Uint8Array(await productSheet(products, products, categories))));
    expect(plan.rows).toHaveLength(products.length);
    expect(plan.rows.filter((row) => row.status !== "nguyen")).toEqual([]);
    expect(plan.products).toEqual(products);
    expect(plan.ignored).toEqual([]);
  });

  it("thông số viết tay khác số trong bộ lọc vẫn giữ nguyên", async () => {
    const odd: Product = {
      ...first,
      specs: [{ label: "Kích thước", value: "Theo yêu cầu" }, { label: "Độ dày", value: "0,8 đến 1,2 mm" }, { label: "Vật liệu", value: "Thép CT3 hoặc inox" }, { label: "Bảo hành", value: "12 tháng" }],
      filters: { thicknessMm: 0.8, material: "Thép CT3", finish: "Mộc" },
    };
    const list = [odd, ...products.slice(1)];
    const plan = run(await read(new Uint8Array(await productSheet(list, list, categories))), { ...ctx, products: list });
    expect(plan.rows.filter((row) => row.status !== "nguyen")).toEqual([]);
    expect(plan.products).toEqual(list);
  });

  it("file mẫu trống: đúng cột, có trang Hướng dẫn, chưa có dòng nào", async () => {
    const file = new Uint8Array(await productSheet([], products, categories));
    expect(planImport(await read(file), ctx)).toMatchObject({ ok: false, message: expect.stringContaining("chưa có dòng hàng") });
    const saved = new ExcelJS.Workbook();
    await saved.xlsx.load(file.buffer as ArrayBuffer);
    expect(saved.worksheets.map((sheet) => sheet.name)).toEqual(["Hàng hoá", "Hướng dẫn"]);
    expect(saved.getWorksheet("Hàng hoá")?.getCell("C2").dataValidation).toMatchObject({ type: "list" });
  });
});

describe("tính trước một lần nhập", () => {
  const headers = ["Tên SP", "Nhóm hàng", "ĐVT", "Quy cách", "Chất liệu", "Giá bán", "Tồn"];

  it("file có sẵn với tên cột khác: mẫu mới được cấp mã, cột lạ thì báo không dùng", () => {
    const plan = run(table(headers, ["Pano thử một", "Pano", "Tấm", "450x700x0.8", "thep ct3", "85.000 đ", 12], ["Pano thử hai", "pano", "tam", "500x700x1", "Inox 316", 92000, null]));
    expect(plan.rows.map((row) => row.status)).toEqual(["moi", "moi"]);
    expect(plan.ignored).toEqual(["Tồn"]);
    const [a, b] = plan.products.slice(-2);
    const code = nextSku("pano", products, categories);
    expect(a).toMatchObject({ sku: code, unit: "tấm", priceFrom: 85000, mainSpec: "450 × 700 × 0,8 mm", showOnWeb: true, showPrice: true, images: [] });
    expect(a?.filters.material).toBe("Thép CT3");
    expect(b?.sku).toBe(nextSku("pano", [...products, a as Product], categories));
    expect(plan.rows[1]?.details).toContain("Vật liệu mới: Inox 316");
  });

  it("nhập lại cùng file không có mã thì không sinh bản sao", () => {
    const file = table(headers, ["Pano thử một", "Pano", "Tấm", "450x700x0.8", "Thép CT3", 85000, null]);
    const again = run(file, { ...ctx, products: run(file).products });
    expect(again.rows.map((row) => row.status)).toEqual(["nguyen"]);
    expect(again.products).toHaveLength(products.length + 1);
  });

  it("sửa theo mã: ô trống giữ như cũ, cờ trên web và ảnh không mất, mẫu khác giữ nguyên", () => {
    const old = { ...first, showOnWeb: false, isFeatured: true, showPrice: false };
    const plan = run(table(["Mã hàng", "Giá lẻ từ (đồng)", "Mô tả ngắn"], [first.sku.toLowerCase(), 123000, null]), { ...ctx, products: [old, ...products.slice(1)] });
    expect(plan.rows).toMatchObject([{ status: "sua", details: [expect.stringMatching(/^Giá lẻ từ \(đồng\): .* thành 123\.000$/)] }]);
    expect(plan.products[0]).toEqual({ ...old, priceFrom: 123000, updatedAt: plan.products[0]?.updatedAt });
    expect(plan.products.slice(1)).toEqual(products.slice(1));
  });

  it("đổi tên thì giữ đường dẫn cũ, để link đã gửi khách không hỏng", () => {
    const plan = run(table(["Mã hàng", "Tên hàng"], [first.sku, `${first.name} loại dày`]));
    expect(plan.products[0]).toMatchObject({ name: `${first.name} loại dày`, slug: first.slug });
  });

  it("dòng sai nói rõ sai ở cột nào", () => {
    const plan = run(
      table(
        ["Mã hàng", "Tên hàng", "Danh mục", "Đơn vị tính", "Khổ ngang (mm)", "Dài (mm)", "Dày (mm)", "Giá lẻ từ (đồng)", "Hiện trên web"],
        [null, "Pano thử một", "Cửa cuốn", "tấm", 450, 700, 0.8, null, null],
        [null, "Pano thử hai", "Pano", "thùng", 450, 700, 0.8, null, null],
        [null, "Pano thử ba", "Pano", "tấm", 0.45, 0.7, 0.8, "18.5", "chắc có"],
        ["PN-01", "Pano thử bốn", "Pano", "tấm", 450, 700, 0.8, null, null],
        [null, "Pano thử năm", "Pano", "tấm", 450, 700, 0.8, null, null],
        [null, "pano thu nam", "Pano", "tấm", 460, 700, 0.8, null, null],
        [null, null, "Pano", "tấm", 460, 700, 0.8, null, null],
      ),
    );
    const errors = plan.rows.map((row) => row.errors.map((text) => text.split(":")[0]));
    expect(errors).toEqual([["Danh mục"], ["Đơn vị tính"], ["Khổ ngang (mm)", "Dài (mm)", "Giá lẻ từ (đồng)", "Hiện trên web"], ["Mã hàng"], [], ["Mã hàng"], ["Tên hàng"]]);
    expect(plan.rows[5]?.errors).toEqual(["Mã hàng: Trùng với dòng 6."]);
  });

  it("mã đã có đơn hoặc phát sinh kho thì không đổi được đơn vị tính", () => {
    const t = table(["Mã hàng", "ĐVT"], [first.sku, first.unit === "kg" ? "bộ" : "kg"]);
    expect(run(t).rows[0]?.status).toBe("sua");
    expect(run(t, { ...ctx, used: new Set([first.sku]) }).rows[0]).toMatchObject({ status: "loi", errors: [expect.stringContaining("Đơn vị tính")] });
  });

  it("tiêu đề ghi mét thì đổi ra mm; Kho không phải Khổ; hai cột cùng nghĩa thì báo", () => {
    const plan = run(table(["Tên hàng", "Danh mục", "ĐVT", "Khổ ngang (m)", "Độ dày (zem)", "Kho"], ["Tôn thử khổ lớn", "ton", "m", 1.07, 4, 120]));
    expect(plan.rows).toMatchObject([{ status: "moi", details: expect.arrayContaining(["Khổ 1070 mm, dày 0,4 mm"]) }]);
    expect(plan.ignored).toEqual(["Kho"]);
    expect(planImport(table(["Tên", "Tên hàng"], ["a", "b"]), ctx)).toMatchObject({ ok: false, message: expect.stringContaining("hai cột") });
    expect(planImport(table(["Số lượng", "Ghi chú"], ["a", "b"]), ctx)).toMatchObject({ ok: false });
  });

  it("ô số có 3 chữ số lẻ không bị đọc thành hàng nghìn", () => {
    const rows = (header: string, value: string | number) => run(table(["Tên hàng", "Danh mục", "ĐVT", header, "Dày"], ["Tôn thử số lẻ", "ton", "m", value, 0.4])).rows[0];
    expect(rows("Khổ ngang (m)", 1.075)?.details).toContain("Khổ 1075 mm, dày 0,4 mm");
    expect(rows("Khổ ngang (mm)", "1.070")?.details).toContain("Khổ 1070 mm, dày 0,4 mm");
    expect(rows("Khổ ngang (mm)", 2.125)?.errors).toEqual([expect.stringContaining("Khổ ngang (mm)")]);
  });

  it("chỉ có một cột kích thước thì cột vắng mặt giữ nguyên; có cột mà để trống thì bỏ", () => {
    const tam = products.find((p) => p.mainSpec === "400 × 600 × 0,8 mm") as Product;
    const specOf = (t: Table) => run(t).products.find((p) => p.sku === tam.sku)?.mainSpec;
    expect(specOf(table(["Mã hàng", "Dài (mm)"], [tam.sku, 650]))).toBe("400 × 650 × 0,8 mm");
    expect(specOf(table(["Mã hàng", "Đường kính (mm)", "Khổ ngang (mm)", "Dài (mm)"], [tam.sku, 300, null, null]))).toBe("Ø300 × 0,8 mm");
  });

  it("1000 dòng tính xong trong vài giây", () => {
    const rows = Array.from({ length: 1000 }, (_, i) => [`Pano thử số ${i}`, "Pano", "tấm", `${400 + i}x700x0.8`, "Thép CT3", 85000, null]);
    const start = performance.now();
    const plan = run(table(headers, ...rows));
    expect(plan.rows.filter((row) => row.status === "moi").length + plan.rows.filter((row) => row.status === "loi").length).toBe(1000);
    expect(performance.now() - start).toBeLessThan(10_000);
  }, 30_000);
});

describe("đọc file Excel thật", () => {
  it("bỏ qua dòng tên xưởng phía trên, đọc công thức, chữ nhiều màu, dòng trống", async () => {
    const data = await book((sheet) => {
      sheet.addRow(["BẢNG GIÁ XƯỞNG"]);
      sheet.addRow([]);
      sheet.addRow(["Tên hàng", "Danh mục", "ĐVT", "Khổ", "Dài", "Dày", "Giá"]);
      sheet.addRow([{ richText: [{ text: "Pano " }, { text: "thử một" }] }, "Pano", "tấm", 450, 700, 0.8, { formula: "D4*100", result: 45000 }]);
      sheet.addRow([]);
      sheet.addRow(["Pano thử hai", "Pano", "tấm", 500, 700, 0.8, null]);
    });
    const plan = run(await read(data));
    expect(plan.rows).toMatchObject([{ line: 4, status: "moi", name: "Pano thử một" }, { line: 6, status: "moi", name: "Pano thử hai" }]);
    expect(plan.products.at(-2)?.priceFrom).toBe(45000);
  });

  it("file không phải Excel, file không có tiêu đề, chưa chọn file: báo bằng lời", async () => {
    expect(await readTable(asFile("không phải excel"))).toMatchObject({ error: expect.stringContaining(".xlsx") });
    expect(await readTable(asFile(await book((sheet) => sheet.addRow(["Xin chào"]))))).toMatchObject({ error: expect.stringContaining("tiêu đề") });
    expect(await readTable(asFile(""))).toMatchObject({ error: "Chọn file Excel trước." });
    expect(await readTable(null)).toMatchObject({ error: "Chọn file Excel trước." });
  });
});
