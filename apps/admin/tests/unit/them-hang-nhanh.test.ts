import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CategorySchema, ProductSchema, type Product } from "catalogue/schema";
import { planImport } from "../../src/lib/admin/import-plan";
import { productFromForm, valuesOf } from "../../src/lib/admin/product-form";
import { groupOf, quickProduct, withOther } from "../../src/lib/admin/quick-product";
import { changeProducts } from "../../src/lib/admin/repo";
import { connect, readContent, writeContent, type Db } from "../../src/lib/server/db";
import { readTable } from "../../src/lib/server/import-sheet";
import { productSheet } from "../../src/lib/server/product-sheet";
import { createCustomer } from "../../src/lib/server/sales/customer-save";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { getOrder } from "../../src/lib/server/sales/orders";
import { saveQuickProduct } from "../../src/lib/server/sales/quick-save";
import fixtureCategories from "../../../catalogue/tests/fixtures/categories.json";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

vi.mock("../../src/lib/admin/guard", () => ({ requireAdmin: vi.fn(async () => {}), assertAdmin: vi.fn(async () => {}) }));

const products = fixtureProducts.map((p) => ProductSchema.parse(p));
const categories = fixtureCategories.map((c) => CategorySchema.parse(c));
const make = (name: string, unit = "cái", price = 15_000, list = products): Product => {
  const result = quickProduct({ name, unit, price }, list, categories);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.data;
};
const errorsOf = (change: Partial<{ name: string; unit: string; price: number }>) => {
  const result = quickProduct({ name: "Keo dán ron", unit: "cái", price: 15_000, ...change }, products, categories);
  return result.ok ? {} : result.errors;
};

describe("hàng thêm nhanh lúc bán", () => {
  it("chỉ từ tên, đơn giá, đơn vị: máy cấp mã, không ảnh, ẩn khỏi trang khách, không tự hiện giá", () => {
    const glue = make("Keo dán ron");
    expect(glue).toMatchObject({ sku: "TH-HK01", categorySlug: "hang-khac", unit: "cái", priceFrom: 15_000, images: [], showOnWeb: false, showPrice: false, mainSpec: "", specs: [{ label: "Đơn vị tính", value: "Cái" }] });
    expect(make("Que hàn 3 ly", "kg", 40_000, [...products, glue]).sku).toBe("TH-HK02");
    expect(ProductSchema.safeParse(make("Đinh", "kg")).success).toBe(true); // tên ngắn nhất vẫn đủ mô tả
  });

  it("tên bắt đầu bằng tên nhóm thì vào nhóm đó, mã theo chữ của nhóm", () => {
    expect(["Bản lề cối 25 ly", "ban le inox", "Tôn sóng 5 dem", "Vít bắn tôn", "Tônnn"].map((name) => groupOf(name, categories))).toEqual(["ban-le-coi", "ban-le", "ton", "hang-khac", "hang-khac"]);
    expect(make("Bản lề cối 25 ly").sku).toMatch(/^TH-BL\d{2}$/);
  });

  it("lỗi nằm đúng ô; tên đã có thì nêu mã; khác tên mà trùng đường dẫn vẫn lưu được", () => {
    expect(errorsOf({ name: "", price: 0, unit: "cuộn" })).toEqual({ name: "Tên dài 4 đến 80 ký tự.", price: "Nhập đơn giá.", unit: "Chọn đơn vị tính." });
    expect(errorsOf({ price: Number.NaN })).toEqual({ price: "Nhập đơn giá." });
    for (const price of [-5, 1.5, 1e15]) expect(errorsOf({ price })).toEqual({ price: "Đơn giá chưa đúng." });
    expect(errorsOf({ name: "!!!!!" })).toEqual({ name: "Tên cần có chữ hoặc số." });
    expect(errorsOf({ name: "ban le COI 16 ly" }).name).toContain("TH-BL03");
    const half = make("Ốc 1/2 tấc");
    expect(make("Ốc 1-2 tấc", "cái", 1_000, [...products, half]).slug).toBe("oc-1-2-tac-th-hk02");
  });

  it("sửa giá ở trang Sản phẩm không đòi quy cách; muốn hiện trên trang khách thì đòi; điền rồi thì đủ thông số", () => {
    const glue = make("Keo dán ron");
    const ctx = { products: [...products, glue], categories: withOther(categories), originalSku: glue.sku };
    expect(productFromForm({ ...valuesOf(glue), priceFrom: "17.000" }, ctx)).toMatchObject({ ok: true, data: { ...glue, priceFrom: 17_000, updatedAt: expect.any(String) } });
    expect(productFromForm({ ...valuesOf(glue), showOnWeb: "on" }, ctx)).toMatchObject({ ok: false, errors: { thicknessMm: expect.stringContaining("trang khách") } });
    expect(productFromForm({ ...valuesOf(glue), showOnWeb: "on", thicknessMm: "2" }, ctx)).toMatchObject({ ok: true, data: { mainSpec: "Dày 2,0 mm", specs: [{ label: "Độ dày" }, { label: "Đơn vị tính" }] } });
  });

  it("xuất Excel rồi nhập lại: không báo lỗi, không đổi gì", async () => {
    const some = [...products, make("Keo dán ron")];
    const list = [...some, make("Đinh", "kg", 25_000, some)];
    const all = withOther(categories);
    const file = new File([new Uint8Array(await productSheet(list, list, all)) as BlobPart], "hang.xlsx");
    const read = await readTable(file);
    if ("error" in read) throw new Error(read.error);
    const plan = planImport(read.table, { products: list, categories: all, used: new Set() });
    if (!plan.ok) throw new Error(plan.message);
    expect(plan.rows.filter((row) => row.status !== "nguyen")).toEqual([]);
    expect(plan.products).toEqual(list);
  });
});

describe("lưu hàng thêm nhanh vào database (PGlite)", () => {
  let db: Db;
  const saved = async () => (await readContent("products.json")) as Product[];
  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", "pglite://memory");
    vi.stubEnv("CATALOGUE_SERVER", "1");
    db = await connect("pglite://memory");
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
  });
  beforeEach(async () => {
    await writeContent("products.json", products);
    await writeContent("categories.json", categories);
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    vi.unstubAllEnvs();
    await db.close();
  });

  it("lưu xong bán được ngay; nhóm Hàng khác tạo đúng một lần, chỉ khi cần", async () => {
    const hinge = await saveQuickProduct({ name: "Bản lề cối 25 ly", price: 30_000, unit: "cái" });
    expect(await readContent("categories.json")).toEqual(categories);
    const glue = await saveQuickProduct({ name: "Keo dán ron", price: 15_000, unit: "cái" });
    await saveQuickProduct({ name: "Que hàn 3 ly", price: 40_000, unit: "kg" });
    expect(((await readContent("categories.json")) as { slug: string }[]).filter((c) => c.slug === "hang-khac")).toHaveLength(1);
    expect(glue).toEqual({ ok: true, product: { sku: "TH-HK01", name: "Keo dán ron", unit: "cái", price: 15_000, stock: null } });
    if (!glue.ok || !hinge.ok) throw new Error("chưa lưu");
    const customerId = await createCustomer({ name: "Anh Tư", phone: null, address: null, kind: "si" });
    const order = await createOrder({ customerId, lines: [{ sku: glue.product.sku, quantity: 3, unitPrice: 15_000 }], discount: 0, paid: 0 }, await saved(), "me");
    if (!order.ok) throw new Error(JSON.stringify(order.errors));
    expect(await getOrder(order.id)).toMatchObject({ total: 45_000, lines: [{ sku: "TH-HK01", name: "Keo dán ron", unit: "cái", quantity: 3 }] });
  });

  it("nhiều quầy thêm cùng lúc: không trùng mã, không mất món nào", async () => {
    const names = Array.from({ length: 12 }, (_, i) => `Phụ kiện thử ${i + 1}`);
    const results = await Promise.all(names.map((name) => saveQuickProduct({ name, price: 1_000, unit: "cái" })));
    expect(new Set(results.map((r) => (r.ok ? r.product.sku : ""))).size).toBe(12);
    const list = await saved();
    expect(names.every((name) => list.some((p) => p.name === name))).toBe(true);
    expect(list).toHaveLength(products.length + 12);
  });

  it("gửi hai lần cùng một tên: chỉ có một mặt hàng, lần sau trả lại mặt hàng đó", async () => {
    const input = { name: "Keo dán ron", price: 15_000, unit: "cái" };
    const results = await Promise.all([saveQuickProduct(input), saveQuickProduct(input)]);
    expect(results.map((r) => r.ok).toSorted()).toEqual([false, true]);
    expect(results.find((r) => !r.ok)).toMatchObject({ existing: { sku: "TH-HK01", name: "Keo dán ron", price: 15_000 } });
    expect((await saved()).filter((p) => p.name === "Keo dán ron")).toHaveLength(1);
  });

  it("thêm hàng trong lúc người khác sửa mặt hàng khác: cả hai đều còn", async () => {
    const [first] = products as [Product];
    await Promise.all([changeProducts((list) => list.map((p) => (p.sku === first.sku ? { ...p, priceFrom: 99_000 } : p))), saveQuickProduct({ name: "Keo dán ron", price: 15_000, unit: "cái" })]);
    const list = await saved();
    expect(list.find((p) => p.sku === first.sku)?.priceFrom).toBe(99_000);
    expect(list.some((p) => p.name === "Keo dán ron")).toBe(true);
  });
});
