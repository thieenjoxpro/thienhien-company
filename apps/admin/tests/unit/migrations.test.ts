import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { prepare, type Db } from "../../src/lib/server/db";
import { KHOI_TAO } from "../../src/lib/server/migrations/001-khoi-tao";
import { CRM } from "../../src/lib/server/migrations/002-crm";
import { runMigrations } from "../../src/lib/server/migrations/run";
import { cancelOrder } from "../../src/lib/server/sales/orders";
import { stockMap } from "../../src/lib/server/sales/stock";
import { movesOf } from "../../src/lib/server/sales/stock-moves";
import { cancelStockReceipt, getStockReceipt } from "../../src/lib/server/sales/stock-receipts";
import { M15_SCHEMA, M16_SCHEMA } from "../fixtures/old-schemas";

describe("migration", () => {
  let lite: PGlite;
  let db: Db;
  beforeEach(() => {
    process.env.DATABASE_URL = "pglite://memory";
    lite = new PGlite();
    const wrap = (q: Pick<PGlite, "query">) => ({ query: async (text: string, params?: unknown[]) => (await q.query(text, params)).rows });
    db = { ...wrap(lite), transaction: (fn: (tx: unknown) => Promise<unknown>) => lite.transaction((tx) => fn(wrap(tx as unknown as PGlite))), close: () => lite.close() } as unknown as Db;
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
  });
  afterEach(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    delete process.env.DATABASE_URL;
    await lite.close();
  });
  const ids = async () => (await db.query<{ id: string }>("SELECT id FROM schema_migrations ORDER BY id")).map((r) => r.id);
  const tables = async () => (await db.query<{ name: string }>("SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public'")).map((r) => r.name);
  const oldStock = async () => Object.fromEntries((await db.query<{ sku: string; quantity: number }>("SELECT sku, quantity::float8 AS quantity FROM stock WHERE quantity <> 0")).map((r) => [r.sku, r.quantity]));

  it("database trống chạy đủ, chạy lại không làm gì thêm", async () => {
    await prepare(db, {});
    await prepare(db, {});
    expect(await ids()).toEqual(["001-khoi-tao", "002-crm", "003-tai-khoan-chi-tieu", "004-cach-tra", "005-khoa-gui"]);
    expect(await tables()).toEqual(expect.arrayContaining(["content", "admin_users", "customers", "stock_moves", "invoices"]));
    expect(await stockMap()).toEqual({});
  });

  it("nâng từ M15 (chưa có phiếu nhập): dữ liệu còn nguyên, tồn không đổi", async () => {
    await lite.exec(M15_SCHEMA);
    await db.query("INSERT INTO customers (name, kind) VALUES ('Anh Hùng', 'si')");
    await db.query("INSERT INTO stock (sku, quantity) VALUES ('TH-BL03', 120), ('TH-TN01', -2.5), ('TH-PN01', 0)");
    await prepare(db, {});
    expect(await db.query("SELECT name, opening_debt::float8 AS debt FROM customers WHERE name = 'Anh Hùng'")).toEqual([{ name: "Anh Hùng", debt: 0 }]);
    expect(await db.query("SELECT sku, quantity::float8 AS quantity, kind FROM stock_moves ORDER BY sku")).toEqual([
      { sku: "TH-BL03", quantity: 120, kind: "dau-ky" },
      { sku: "TH-TN01", quantity: -2.5, kind: "dau-ky" },
    ]);
  });

  // TH-BL03: tồn 5 đặt từ thời chưa ghi lần đếm, nhập 20, nhập nhầm 4 rồi huỷ, bán 3, bán 2 rồi huỷ, đếm 22 còn 21
  const seedM16 = async () => {
    await lite.exec(M16_SCHEMA);
    await lite.exec(`
      INSERT INTO customers (id, name, kind) VALUES (7, 'Chị Lan', 'si');
      INSERT INTO stock_receipts (id, created_at, supplier, total, created_by, cancelled_at) VALUES
        (1, '2026-12-01T02:00:00Z', 'Đại lý Tôn Phát', 3000000, 'ba', NULL), (2, '2026-12-02T02:00:00Z', NULL, 0, 'ba', '2026-12-02T03:00:00Z');
      INSERT INTO stock_receipt_items VALUES (1, 1, 'TH-BL03', 'Bản lề cối 16 ly', 'cái', 20, 150000, 3000000), (1, 2, 'TH-TN01', 'Tôn phẳng 1 ly', 'tấm', 2.5, 0, 0),
        (2, 1, 'TH-BL03', 'Bản lề cối 16 ly', 'cái', 4, 0, 0);
      INSERT INTO orders (id, customer_id, created_at, subtotal, total, created_by, cancelled_at) VALUES
        (1, 7, '2026-12-03T02:00:00Z', 600000, 600000, 'me', NULL), (2, 7, '2026-12-04T02:00:00Z', 400000, 400000, 'me', '2026-12-04T05:00:00Z');
      INSERT INTO order_items VALUES (1, 1, 'TH-BL03', 'Bản lề cối 16 ly', 'cái', 3, 200000, 600000), (2, 1, 'TH-BL03', 'Bản lề cối 16 ly', 'cái', 2, 200000, 400000);
      INSERT INTO stock_counts (sku, quantity_before, quantity_after, created_at, created_by) VALUES ('TH-BL03', 22, 21, '2026-12-05T02:00:00Z', 'ba');
      INSERT INTO stock (sku, quantity) VALUES ('TH-BL03', 21), ('TH-TN01', 2.5), ('TH-PN01', 0), ('TH-CT01', 7);
    `);
  };

  it("nâng từ M16: tồn mọi mã không đổi, lịch sử dựng lại từ phiếu nhập, đơn, lần huỷ, lần đếm", async () => {
    await seedM16();
    const before = await oldStock();
    await prepare(db, {});
    expect(await stockMap()).toEqual(before);
    const moves = await movesOf("TH-BL03");
    expect(moves.map((m) => [m.kind, m.quantity, m.balance])).toEqual([
      ["dem-kho", -1, 21],
      ["huy-don", 2, 22],
      ["ban", -2, 20],
      ["ban", -3, 22],
      ["huy-nhap", -4, 25],
      ["mua-ve", 4, 29],
      ["mua-ve", 20, 25],
      ["dau-ky", 5, 5],
    ]);
    expect(moves[3]).toMatchObject({ orderId: 1, partner: "Chị Lan", user: "me" });
    expect(moves[6]).toMatchObject({ receiptId: 1, partner: "Đại lý Tôn Phát", user: "ba" });
    // mã có đủ lịch sử thì không cần dòng tồn ban đầu, mã không có lịch sử thì chỉ có dòng đó
    expect((await movesOf("TH-TN01")).map((m) => m.kind)).toEqual(["mua-ve"]);
    expect((await movesOf("TH-CT01")).map((m) => [m.kind, m.quantity])).toEqual([["dau-ky", 7]]);
    expect(await tables()).not.toEqual(expect.arrayContaining(["stock"]));

    await prepare(db, {});
    expect(await stockMap()).toEqual(before);
  });

  it("phiếu nhập, đơn có từ trước khi nâng cấp vẫn huỷ được, tồn trả lại đúng một lần", async () => {
    await seedM16();
    await prepare(db, {});
    expect(await getStockReceipt(1)).toMatchObject({ source: "mua-ve", supplier: "Đại lý Tôn Phát", total: 3_000_000 });
    expect(await cancelStockReceipt(1, "ba")).toBe(true);
    expect(await cancelStockReceipt(1, "ba")).toBe(false);
    expect(await cancelStockReceipt(2, "ba")).toBe(false); // đã huỷ từ trước
    expect(await stockMap()).toMatchObject({ "TH-BL03": 1, "TH-TN01": 0 });
    expect(await cancelOrder(1, "me")).toBe(true);
    expect((await stockMap())["TH-BL03"]).toBe(4);
  });

  it("một bước lỗi giữa chừng thì không để lại gì, lần sau chạy tiếp được", async () => {
    await seedM16();
    const before = await oldStock();
    const broken = [{ id: "001-khoi-tao", sql: KHOI_TAO }, { id: "002-crm", sql: CRM }, { id: "003-hong", sql: "CREATE TABLE thu (id int); SELECT khong_co_ham_nay()" }];
    await expect(db.transaction((tx) => runMigrations(tx, broken))).rejects.toThrow();
    expect(await oldStock()).toEqual(before); // bảng cũ còn nguyên
    expect(await tables()).not.toEqual(expect.arrayContaining(["thu"]));
    await prepare(db, {});
    expect(await ids()).toEqual(["001-khoi-tao", "002-crm", "003-tai-khoan-chi-tieu", "004-cach-tra", "005-khoa-gui"]);
    expect(await stockMap()).toEqual(before);
  });
});
