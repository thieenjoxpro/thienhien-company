import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import { cleanKey, newKey } from "../../src/lib/sales/client-key";
import type { OrderInput } from "../../src/lib/sales/order";
import { connect, type Db } from "../../src/lib/server/db";
import { addCustomerOnce, createCustomer } from "../../src/lib/server/sales/customer-save";
import { debtOf, listCustomers } from "../../src/lib/server/sales/customers";
import { cancelledPaid, dayPayments } from "../../src/lib/server/sales/daybook";
import { listDebtors } from "../../src/lib/server/sales/debts";
import { addExpense, listExpenses } from "../../src/lib/server/sales/expenses";
import { addPayment, cancelPayment, ledger } from "../../src/lib/server/sales/ledger";
import { addNote, notesOf } from "../../src/lib/server/sales/notes";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { cancelOrder } from "../../src/lib/server/sales/orders";
import { monthReport } from "../../src/lib/server/sales/report";
import { stockMap } from "../../src/lib/server/sales/stock";
import { addMove, countStock } from "../../src/lib/server/sales/stock-moves";
import { createStockReceipt } from "../../src/lib/server/sales/stock-receipt-save";
import { cancelStockReceipt, countStockReceipts } from "../../src/lib/server/sales/stock-receipts";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const [a, b] = products as [(typeof products)[number], (typeof products)[number]];

describe("khoá của một lần ghi", () => {
  it("mỗi lần một khác, đúng dạng máy chủ nhận", () => {
    const keys = Array.from({ length: 50 }, newKey);
    expect(new Set(keys).size).toBe(50);
    expect(keys.every((k) => cleanKey(k) === k)).toBe(true);
  });
  it("thứ gửi bậy thì coi như không có khoá", () => {
    for (const wrong of [undefined, null, 5, "", "abc", "z".repeat(32), "0".repeat(33)]) expect(cleanKey(wrong)).toBeNull();
  });
});

describe("mất mạng rồi bấm lại không ghi hai lần (PGlite)", () => {
  let db: Db;
  let khach: number;
  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    db = await connect("pglite://memory");
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
    khach = await createCustomer({ name: "Chị Tư", phone: null, address: null, kind: "si" });
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    delete process.env.DATABASE_URL;
    await db.close();
  });
  const count = async (table: "orders" | "payments") => (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`))[0]?.n;
  const order = (change: Partial<OrderInput> = {}): OrderInput => ({ customerId: khach, lines: [{ sku: a.sku, quantity: 1.5, unitPrice: 100_000 }], discount: 0, paid: 50_000, method: "tien-mat", note: " Giao chiều ", ...change });
  const save = (input: OrderInput, key: string | null) => createOrder(input, products, "me", new Date(), key);

  it("đơn: gửi lại cùng khoá thì trả về đơn cũ, kho và nợ chỉ tính một lần", async () => {
    const key = newKey();
    const first = await save(order(), key);
    const again = await save(order(), key);
    expect(first).toMatchObject({ ok: true });
    expect(again).toEqual({ ok: true, id: first.ok ? first.id : 0, warnings: [], again: true });
    expect([await count("orders"), await count("payments")]).toEqual([1, 1]);
    expect(await debtOf(khach)).toBe(100_000);
    expect((await stockMap())[a.sku]).toBe(-1.5);
  });

  it("đơn: hai lần gửi chạy cùng lúc cũng chỉ có một đơn", async () => {
    const key = newKey();
    const before = await count("orders");
    const results = await Promise.all([save(order(), key), save(order(), key), save(order(), key)]);
    expect(new Set(results.map((r) => (r.ok ? r.id : 0))).size).toBe(1);
    expect(await count("orders")).toBe((before ?? 0) + 1);
  });

  it("đơn: đã sửa sau lần bấm trước thì báo số phiếu đã lưu, không bỏ phần sửa cũng không ghi thêm", async () => {
    const key = newKey();
    const first = await save(order(), key);
    const before = await count("orders");
    for (const change of [{ paid: 60_000 }, { note: "Giao sáng" }, { method: "chuyen-khoan" as const }, { discount: 1 }, { lines: [{ sku: b.sku, quantity: 1.5, unitPrice: 100_000 }] }]) {
      const result = await save(order(change), key);
      expect(result.ok ? null : result.errors.saved).toMatch(new RegExp(`phiếu PH0*${first.ok ? first.id : ""}, chưa có phần sửa`));
    }
    await cancelOrder(first.ok ? first.id : 0, "me");
    const cancelled = await save(order(), key);
    expect(cancelled.ok ? null : cancelled.errors.saved).toMatch(/đã huỷ/);
    expect(await count("orders")).toBe(before);
  });

  it("đơn không có khoá (trang mở từ trước khi nâng cấp) vẫn lưu bình thường", async () => {
    const [x, y] = [await save(order(), null), await save(order(), null)];
    expect(x.ok && y.ok && x.id !== y.id).toBe(true);
  });

  it("phiếu nhập: gửi lại cùng khoá không cộng kho lần hai, đã sửa hay đã huỷ thì báo", async () => {
    const key = newKey();
    const receipt = { source: "xuong-lam" as const, supplier: "", note: "Ca sáng", lines: [{ sku: b.sku, quantity: 20, unitCost: 0 }] };
    const first = await createStockReceipt(receipt, products, "ba", { key });
    expect(await createStockReceipt({ ...receipt, supplier: "gõ nhầm rồi đổi nguồn" }, products, "ba", { key })).toEqual({ ok: true, id: first.ok ? first.id : 0, again: true });
    expect([await countStockReceipts(), (await stockMap())[b.sku]]).toEqual([1, 20]);
    const more = { ...receipt, lines: [{ sku: b.sku, quantity: 200, unitCost: 0 }] };
    expect(await createStockReceipt(more, products, "ba", { key })).toMatchObject({ ok: false, errors: { saved: expect.stringContaining("PN0") } });
    await cancelStockReceipt(first.ok ? first.id : 0, "ba");
    expect(await createStockReceipt(receipt, products, "ba", { key })).toMatchObject({ ok: false });
    expect((await stockMap())[b.sku]).toBe(0);
  });

  it("khoản thu, khoản chi: moi, da-ghi, khac", async () => {
    const [pay, spend] = [newKey(), newKey()];
    const thu = (amount: number) => addPayment(khach, amount, "Trả nợ", new Date(), "me", "tien-mat", pay);
    const chi = (amount: number) => addExpense({ on: "2026-12-05", category: "khac", amount, note: null }, "me", spend);
    const before = await debtOf(khach);
    const paid = [await thu(10_000), await thu(10_000), await thu(100_000)];
    expect(paid.map((p) => p.how)).toEqual(["moi", "da-ghi", "khac"]);
    expect(new Set(paid.map((p) => p.id)).size).toBe(1); // lần nào cũng chỉ đúng khoản đã ghi
    expect(await debtOf(khach)).toBe(before - 10_000);
    expect([await chi(7_000), await chi(7_000), await chi(8_000)].map((e) => e.how)).toEqual(["moi", "da-ghi", "khac"]);
    expect((await listExpenses("2026-12-05", "2026-12-06")).map((e) => e.amount)).toEqual([7_000]);
  });

  it("khách mới có nợ cũ: gửi lại, kể cả cùng lúc, vẫn một khách một lần nợ; đã sửa thì báo", async () => {
    const key = newKey();
    const moi = { name: " Anh Sáu ", phone: "", address: null, kind: "si" as const, openingDebt: 900_000, openingOn: "2026-12-01" };
    const results = await Promise.all([addCustomerOnce(moi, key), addCustomerOnce(moi, key), addCustomerOnce({ ...moi, name: "Anh Sáu", phone: null }, key)]);
    expect(results.map((r) => r.how).toSorted()).toEqual(["da-ghi", "da-ghi", "moi"]);
    expect(new Set(results.map((r) => r.id)).size).toBe(1);
    const mine = (await listCustomers()).filter((c) => c.name === "Anh Sáu");
    expect(mine.map((c) => [c.id, c.debt, c.openingOn])).toEqual([[results[0]?.id, 900_000, "2026-12-01"]]);
    expect(await addCustomerOnce({ ...moi, openingDebt: 800_000 }, key)).toEqual({ how: "khac", id: results[0]?.id });
    expect(await debtOf(results[0]?.id ?? 0)).toBe(900_000);
  });

  it("ghi chú của khách: gửi lại không thành hai việc hẹn", async () => {
    const key = newKey();
    const ghi = (body: string) => addNote(khach, body, "2026-12-20", "me", key);
    expect([await ghi("Hẹn trả"), await ghi("Hẹn trả "), await ghi("Hẹn trả hết")].map((r) => r.how)).toEqual(["moi", "da-ghi", "khac"]);
    expect((await notesOf(khach)).map((n) => [n.body, n.remindOn])).toEqual([["Hẹn trả", "2026-12-20"]]);
  });

  it("đếm kho: gửi lại sau khi đã bán thêm thì không cộng ngược phần vừa bán; gõ số khác thì ghi số mới", async () => {
    const sku = products[2]?.sku ?? "";
    const key = newKey();
    expect(await countStock(sku, 120, "ba", key)).toBe(120);
    await addMove(db, { sku, quantity: -5, kind: "ban", user: "me" });
    expect(await countStock(sku, 120, "ba", key)).toBeNull();
    expect((await stockMap())[sku]).toBe(115);
    expect(await countStock(sku, 110, "ba", key)).toBe(-5);
    expect((await stockMap())[sku]).toBe(110);
  });
});

describe("huỷ khoản thu ghi nhầm, huỷ tiền của ngày trước (PGlite)", () => {
  let db: Db;
  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    db = await connect("pglite://memory");
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    delete process.env.DATABASE_URL;
    await db.close();
  });
  const sell = async (customerId: number, paid: number, method: "tien-mat" | "chuyen-khoan", at: string) => {
    const result = await createOrder({ customerId, lines: [{ sku: a.sku, quantity: 1, unitPrice: 500_000 }], discount: 0, paid, method }, products, "me", new Date(at));
    return result.ok ? result.id : 0;
  };

  it("huỷ khoản trả nợ: nợ tăng lại, mất khỏi sổ nợ, sổ tiền, công nợ; huỷ lần hai thì thôi", async () => {
    const khach = await createCustomer({ name: "Anh Năm", phone: null, address: null, kind: "si" });
    await sell(khach, 100_000, "tien-mat", "2026-12-01T03:00:00Z");
    await addPayment(khach, 300_000, "Trả nợ", new Date("2026-12-02T03:00:00Z"), "me", "tien-mat");
    expect(await debtOf(khach)).toBe(100_000);
    const rows = await ledger(khach);
    const [atSale, separate] = [rows.find((r) => r.text.startsWith("Trả khi mua")), rows.find((r) => r.text.startsWith("Trả nợ"))];
    expect(atSale?.paymentId).toBeNull(); // khoản trả khi mua đi theo đơn, không huỷ riêng
    const wrong = separate?.paymentId ?? 0;
    expect(await cancelPayment(wrong, "me")).toEqual({ customerId: khach, amount: 300_000 });
    expect(await cancelPayment(wrong, "me")).toBeNull();
    const [other] = await db.query<{ id: number }>("SELECT id FROM payments WHERE order_id IS NOT NULL LIMIT 1");
    expect(await cancelPayment(other?.id ?? 0, "me")).toBeNull();
    expect(await debtOf(khach)).toBe(400_000);
    expect((await ledger(khach)).map((r) => r.balance)).toEqual([500_000, 400_000]);
    expect(await dayPayments("2026-12-02")).toEqual([]);
    expect((await listCustomers()).find((c) => c.id === khach)?.debt).toBe(400_000);
    const debtor = (await listDebtors(new Date("2026-12-20T03:00:00Z"))).find((d) => d.customer.id === khach);
    expect(debtor?.customer.debt).toBe(400_000);
    // tuổi nợ cũng không được trừ khoản đã huỷ
    expect(debtor?.lastPaidAt?.slice(0, 10)).toBe("2026-12-01");
  });

  it("huỷ đơn đã thu tiền của hôm trước thì ngày huỷ có lời nhắc; bán và huỷ cùng ngày thì không", async () => {
    const khach = await createCustomer({ name: "Cô Bảy", phone: null, address: null, kind: "si" });
    const cancelAt = async (order: number, at: string) => {
      await cancelOrder(order, "me");
      await db.query("UPDATE orders SET cancelled_at = $2 WHERE id = $1", [order, at]);
    };
    const old = await sell(khach, 200_000, "tien-mat", "2027-05-10T03:00:00Z");
    await cancelAt(old, "2027-05-11T17:30:00Z"); // 0 giờ 30 ngày 12 ở Việt Nam
    await cancelAt(await sell(khach, 90_000, "chuyen-khoan", "2027-05-12T02:00:00Z"), "2027-05-12T05:00:00Z");
    await cancelAt(await sell(khach, 0, "tien-mat", "2027-05-10T04:00:00Z"), "2027-05-12T05:00:00Z"); // chưa thu tiền thì không có gì để nhắc
    expect(await cancelledPaid("2027-05-11")).toEqual([]);
    expect(await cancelledPaid("2027-05-12")).toEqual([{ orderId: old, customerId: khach, customer: "Cô Bảy", amount: 200_000, method: "tien-mat", on: "2027-05-10" }]);
  });

  it("huỷ khoản trả nợ ghi từ hôm trước cũng có lời nhắc, và tổng kết của tháng đó nói đã trừ ra", async () => {
    const khach = await createCustomer({ name: "Dì Út", phone: null, address: null, kind: "si" });
    const cancelAt = async (amount: number, paidAt: string, at: string) => {
      const { id } = await addPayment(khach, amount, "Trả nợ", new Date(paidAt), "me", "tien-mat");
      await cancelPayment(id, "me");
      await db.query("UPDATE payments SET cancelled_at = $2 WHERE id = $1", [id, at]);
    };
    await cancelAt(300_000, "2027-08-31T03:00:00Z", "2027-09-01T02:00:00Z");
    await cancelAt(50_000, "2027-09-01T01:00:00Z", "2027-09-01T02:00:00Z"); // ghi và huỷ cùng ngày: két không lệch
    expect(await cancelledPaid("2027-09-01")).toEqual([{ orderId: null, customerId: khach, customer: "Dì Út", amount: 300_000, method: "tien-mat", on: "2027-08-31" }]);
    expect(await cancelledPaid("2027-08-31")).toEqual([]);
    expect(await monthReport("2027-08-01", "2027-09-01")).toMatchObject({ paid: 0, paidCancelledLater: { count: 1, total: 300_000 }, cancelledLater: { count: 0 } });
    expect((await monthReport("2027-09-01", "2027-10-01")).paidCancelledLater).toEqual({ count: 0, total: 0 });
  });

  it("tổng kết: đơn của tháng bị huỷ sau khi hết tháng được đếm riêng", async () => {
    const khach = await createCustomer({ name: "Chú Ba", phone: null, address: null, kind: "si" });
    const [late, soon] = [await sell(khach, 0, "tien-mat", "2027-07-31T16:59:00Z"), await sell(khach, 0, "tien-mat", "2027-07-02T03:00:00Z")];
    await cancelOrder(late, "me");
    await cancelOrder(soon, "me");
    await db.query("UPDATE orders SET cancelled_at = '2027-07-31T17:00:00Z' WHERE id = $1", [late]);
    await db.query("UPDATE orders SET cancelled_at = '2027-07-31T16:59:59Z' WHERE id = $1", [soon]);
    expect((await monthReport("2027-07-01", "2027-08-01")).cancelledLater).toEqual({ count: 1, total: 500_000 });
  });
});
