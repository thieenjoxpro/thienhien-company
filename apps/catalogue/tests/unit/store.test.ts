import { afterAll, beforeAll, expect, it } from "vitest";
import { connect, prepare, readContent, writeContent, type Db } from "../../src/lib/server/db";
import { ensureStore, syncStore } from "../../src/lib/server/store";

const shared = globalThis as { __thDb?: Promise<Db>; __thStore?: unknown };
let db: Db;
beforeAll(async () => {
  process.env.DATABASE_URL = "pglite://memory";
  db = await connect("pglite://memory");
  shared.__thDb = Promise.resolve(db);
});
afterAll(async () => {
  delete shared.__thDb;
  delete shared.__thStore;
  delete process.env.DATABASE_URL;
  await db.close();
});

it("trang quản lý ghi thẳng vào database thì trang khách nạp lại; không ai ghi thì giữ bản cũ", async () => {
  const before = await ensureStore();
  expect(await syncStore()).toBe(false);
  await writeContent(db, "site.json", { ...before.site, phone: "0900 000 001" });
  expect(await syncStore()).toBe(true);
  expect((await ensureStore()).site.phone).toBe("0900 000 001");
  expect(await syncStore()).toBe(false);
});

it("dữ liệu ghi sai schema: báo lỗi, trang khách vẫn giữ bản đang có", async () => {
  const good = await readContent(db, "site.json");
  await writeContent(db, "site.json", { phone: 1 });
  await expect(syncStore()).rejects.toThrow();
  expect((await ensureStore()).site.phone).toBe("0900 000 001");
  await writeContent(db, "site.json", good);
  expect(await syncStore()).toBe(true);
});

it("database của trang khách không có bảng tài khoản, bán hàng; prepare chạy lại không ghi đè", async () => {
  await prepare(db);
  expect((await ensureStore()).site.phone).toBe("0900 000 001");
  const tables = await db.query<{ name: string }>("SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public'");
  expect(tables.map((t) => t.name)).toEqual(["content"]);
});
