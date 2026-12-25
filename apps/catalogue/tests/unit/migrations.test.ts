import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Db } from "../../src/lib/server/db";
import { KHOI_TAO } from "../../src/lib/server/migrations/001-khoi-tao";
import { CRM } from "../../src/lib/server/migrations/002-crm";
import { runMigrations } from "../../src/lib/server/migrations/run";

const V1 = [{ id: "001-khoi-tao", sql: KHOI_TAO }];

describe("migration", () => {
  let lite: PGlite;
  let db: Db;
  beforeEach(() => {
    lite = new PGlite();
    const wrap = (q: Pick<PGlite, "query">) => ({ query: async (text: string, params?: unknown[]) => (await q.query(text, params)).rows });
    db = { ...wrap(lite), transaction: (fn: (tx: unknown) => Promise<unknown>) => lite.transaction((tx) => fn(wrap(tx as unknown as PGlite))), close: () => lite.close() } as unknown as Db;
  });
  afterEach(() => lite.close());
  const ids = async () => (await db.query<{ id: string }>("SELECT id FROM schema_migrations ORDER BY id")).map((r) => r.id);

  it("database trống chạy đủ, chạy lại không làm gì thêm", async () => {
    await runMigrations(db);
    await runMigrations(db);
    expect(await ids()).toEqual(["001-khoi-tao", "002-crm"]);
  });

  it("database cũ (chưa có bảng schema_migrations) giữ nguyên dữ liệu; số tồn cũ thành tồn ban đầu", async () => {
    for (const statement of KHOI_TAO.split(";").map((s) => s.trim()).filter(Boolean)) await db.query(statement);
    await db.query("INSERT INTO customers (name, kind) VALUES ('Anh Hùng', 'si')");
    await db.query("INSERT INTO stock (sku, quantity) VALUES ('TH-BL03', 120), ('TH-TN01', -2.5), ('TH-PN01', 0)");
    await runMigrations(db);
    expect(await db.query("SELECT name, opening_debt::float8 AS debt FROM customers WHERE name = 'Anh Hùng'")).toEqual([{ name: "Anh Hùng", debt: 0 }]);
    expect(await db.query("SELECT sku, quantity::float8 AS quantity, kind FROM stock_moves ORDER BY sku")).toEqual([
      { sku: "TH-BL03", quantity: 120, kind: "dau-ky" },
      { sku: "TH-TN01", quantity: -2.5, kind: "dau-ky" },
    ]);
  });

  it("một bước lỗi giữa chừng thì bước đó không để lại gì, không ghi là đã chạy", async () => {
    await runMigrations(db, V1);
    await expect(runMigrations(db, [...V1, { id: "002-hong", sql: "CREATE TABLE thu (id int); SELECT khong_co_ham_nay()" }])).rejects.toThrow();
    expect(await ids()).toEqual(["001-khoi-tao"]);
    await expect(db.query("SELECT * FROM thu")).rejects.toThrow();
    await runMigrations(db, [...V1, { id: "002-crm", sql: CRM }]);
    expect(await ids()).toEqual(["001-khoi-tao", "002-crm"]);
  });
});
