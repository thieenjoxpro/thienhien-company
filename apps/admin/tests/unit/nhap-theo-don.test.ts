// Hỏi nhập kho sau khi bán: phần thiếu của đơn, và phiếu nhập lập theo đó.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import { connect, type Db } from "../../src/lib/server/db";
import { createCustomer } from "../../src/lib/server/sales/customer-save";
import { receiveForOrder, shortOfOrder } from "../../src/lib/server/sales/order-stock";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { cancelOrder } from "../../src/lib/server/sales/orders";
import { stockMap } from "../../src/lib/server/sales/stock";
import { countStock } from "../../src/lib/server/sales/stock-moves";
import { cancelStockReceipt, getStockReceipt, listStockReceipts } from "../../src/lib/server/sales/stock-receipts";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const sku = (i: number) => products[i]?.sku ?? "";

describe("nhập kho theo đơn (PGlite)", () => {
  let db: Db;
  let customerId = 0;
  const sell = async (...lines: [string, number][]) => {
    const order = await createOrder({ customerId, lines: lines.map(([code, quantity]) => ({ sku: code, quantity, unitPrice: 1_000 })), discount: 0, paid: 0 }, products, "me");
    if (!order.ok) throw new Error(JSON.stringify(order.errors));
    return order.id;
  };
  const short = async (id: number) => (await shortOfOrder(id)).map((line) => [line.sku, line.quantity]);
  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", "pglite://memory");
    db = await connect("pglite://memory");
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
    customerId = await createCustomer({ name: "Anh Tư", phone: null, address: null, kind: "si" });
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    vi.unstubAllEnvs();
    await db.close();
  });

  it("chưa nhập kho lần nào thì thiếu đúng số trên đơn; còn một phần thì chỉ thiếu phần vượt; đủ hàng thì không hỏi", async () => {
    await countStock(sku(1), 100, "me");
    await countStock(sku(2), 100, "me");
    const id = await sell([sku(0), 12.5], [sku(1), 152], [sku(2), 100]);
    expect(await short(id)).toEqual([[sku(0), 12.5], [sku(1), 52]]);
    expect((await shortOfOrder(id))[0]).toMatchObject({ name: products[0]?.name, unit: products[0]?.unit });

    const receipt = await receiveForOrder(id, products, "me");
    expect(receipt?.count).toBe(2);
    expect(await getStockReceipt(receipt?.id ?? 0)).toMatchObject({ source: "xuong-lam", total: 0, createdBy: "me", note: expect.stringMatching(/^Theo đơn PH\d{6}$/), lines: [{ sku: sku(0), quantity: 12.5 }, { sku: sku(1), quantity: 52 }] });
    const stock = await stockMap();
    expect([stock[sku(0)], stock[sku(1)], stock[sku(2)]]).toEqual([0, 0, 0]);
    expect(await short(id)).toEqual([]);
  });

  it("món đã âm từ đơn trước: chỉ nhập phần của đơn này", async () => {
    const before = await sell([sku(3), 10]);
    const id = await sell([sku(3), 5]);
    expect(await short(id)).toEqual([[sku(3), 5]]);
    await receiveForOrder(id, products, "me");
    expect((await stockMap())[sku(3)]).toBe(-10);
    expect(await short(before)).toEqual([[sku(3), 10]]);
  });

  it("bấm hai lần cùng lúc chỉ có một phiếu; huỷ phiếu thì kho về như cũ", async () => {
    const id = await sell([sku(4), 7]);
    const count = (await listStockReceipts()).length;
    const results = await Promise.all([receiveForOrder(id, products, "me"), receiveForOrder(id, products, "me")]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await listStockReceipts()).toHaveLength(count + 1);
    expect((await stockMap())[sku(4)]).toBe(0);
    await cancelStockReceipt(results.find(Boolean)?.id ?? 0, "me");
    expect((await stockMap())[sku(4)]).toBe(-7);
  });

  it("đơn đã huỷ, số đơn lạ: không có gì để nhập", async () => {
    const id = await sell([sku(5), 3]);
    await cancelOrder(id, "me");
    expect(await receiveForOrder(id, products, "me")).toBeNull();
    for (const odd of [0, -1, 1.5, Number.NaN, 999_999, 9_999_999_999]) expect(await short(odd)).toEqual([]);
  });
});
