// Trang Danh mục, Nhập Excel, form sản phẩm lưu đúng lúc quầy thêm hàng mới: không bên nào được mất phần của mình.
// `meanwhile` chạy sau khi trang quản lý đọc xong dữ liệu và trước khi ghi, nên lần nào cũng chen đúng chỗ.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Category, Product } from "catalogue/schema";
import { saveCategory } from "../../src/actions/content";
import { importProducts } from "../../src/actions/import";
import { saveProduct } from "../../src/actions/products";
import { valuesOf } from "../../src/lib/admin/product-form";
import { withOther } from "../../src/lib/admin/quick-product";
import { connect, readContent, writeContent, type Db } from "../../src/lib/server/db";
import { productSheet } from "../../src/lib/server/product-sheet";
import { saveQuickProduct } from "../../src/lib/server/sales/quick-save";
import fixtureCategories from "../../../catalogue/tests/fixtures/categories.json";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

vi.mock("../../src/lib/admin/guard", () => ({ requireAdmin: vi.fn(async () => {}), assertAdmin: vi.fn(async () => {}) }));
vi.mock("../../src/lib/server/audit", () => ({ logAction: vi.fn(async () => {}) }));
vi.mock("../../src/lib/server/sales/user", () => ({ assertSales: vi.fn(async () => "me") }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const step = vi.hoisted(() => ({ meanwhile: null as null | (() => Promise<unknown>) }));
vi.mock("../../src/lib/admin/files", async (original) => {
  const files = await original<typeof import("../../src/lib/admin/files")>();
  const readData: typeof files.readData = async (file, schema) => {
    const data = await files.readData(file, schema);
    const run = step.meanwhile;
    step.meanwhile = null;
    await run?.();
    return data;
  };
  return { ...files, readData };
});

const products = fixtureProducts as Product[];
const categories = fixtureCategories as Category[];
const form = (values: Record<string, string | File>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const addAtCounter = () => {
  step.meanwhile = () => saveQuickProduct({ name: "Keo dán ron", price: 15_000, unit: "cái" });
};

describe("lưu cùng lúc với quầy thêm hàng (PGlite)", () => {
  let db: Db;
  const list = async () => (await readContent("products.json")) as Product[];
  const groups = async () => (await readContent("categories.json")) as Category[];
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
  const withGlue = async () => {
    const saved = await list();
    expect(step.meanwhile).toBeNull(); // đã chen vào thật
    expect(saved.filter((p) => p.name === "Keo dán ron")).toHaveLength(1);
    expect(new Set(saved.map((p) => p.sku)).size).toBe(saved.length);
    return saved;
  };

  it("đổi đường dẫn danh mục: hàng cũ đi theo tên mới, hàng vừa thêm và nhóm Hàng khác còn đủ", async () => {
    const values = form({ originalSlug: "ton", slug: "ton-thep", name: "Tôn thép", description: "Tôn cắt theo khổ, giao tận nơi trong thành phố." });
    addAtCounter();
    const state = await saveCategory(null, values);
    expect(state).toBeNull();
    const saved = await withGlue();
    expect(saved.filter((p) => p.categorySlug === "ton-thep")).toHaveLength(products.filter((p) => p.categorySlug === "ton").length);
    expect(saved.some((p) => p.categorySlug === "ton")).toBe(false);
    expect((await groups()).map((c) => c.slug).toSorted()).toEqual([...categories.map((c) => (c.slug === "ton" ? "ton-thep" : c.slug)), "hang-khac"].toSorted());
  });

  it("nhập Excel sửa giá: giá mới vào, hàng vừa thêm còn đủ", async () => {
    const [first] = products as [Product];
    const file = new File([new Uint8Array(await productSheet([{ ...first, priceFrom: 99_000 }], products, categories)) as BlobPart], "hang.xlsx");
    const review = await importProducts(null, form({ file }));
    if (!review?.ok) throw new Error(JSON.stringify(review));
    expect(await list()).toEqual(products); // mới xem trước, chưa ghi
    addAtCounter();
    await importProducts(null, form({ table: review.table, seal: review.seal }));
    expect((await withGlue()).find((p) => p.sku === first.sku)?.priceFrom).toBe(99_000);
  });

  it("form Thêm sản phẩm để trống mã: máy cấp mã không trùng với hàng quầy vừa thêm", async () => {
    await writeContent("categories.json", withOther(categories));
    const [first] = products as [Product];
    const values = form({ ...(valuesOf(first) as Record<string, string>), sku: "", slug: "", name: "Phụ kiện từ form", categorySlug: "hang-khac" });
    addAtCounter();
    const state = await saveProduct(null, values);
    expect(state).toBeNull();
    expect((await withGlue()).some((p) => p.name === "Phụ kiện từ form")).toBe(true);
  });
});
