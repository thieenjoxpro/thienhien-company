import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import { receiptTotal, stockReceiptCode, validateReceipt } from "../../src/lib/sales/stock-receipt";
import { connect, type Db } from "../../src/lib/server/db";
import { createCustomer } from "../../src/lib/server/sales/customers";
import { cancelOrder, createOrder } from "../../src/lib/server/sales/orders";
import { setStock, stockMap } from "../../src/lib/server/sales/stock";
import {
  cancelStockReceipt,
  createStockReceipt,
  getStockReceipt,
  lastCosts,
  listStockReceipts,
  recentReceiptSkus,
} from "../../src/lib/server/sales/stock-receipts";
import { stockHistory } from "../../src/lib/server/sales/stock-history";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const [a, b] = products as [(typeof products)[number], (typeof products)[number]];

describe("kiểm phiếu nhập (dùng chung client và máy chủ)", () => {
  it("báo lỗi theo ô", () => {
    expect(validateReceipt({ supplier: "", note: "", lines: [] })).toEqual({ lines: expect.any(String) });
    expect(
      validateReceipt({
        supplier: "x".repeat(121),
        note: "",
        lines: [
          { sku: a.sku, quantity: 0, unitCost: 0 },
          { sku: b.sku, quantity: 1.2345, unitCost: -1 },
          { sku: b.sku, quantity: Number.NaN, unitCost: 1.5 },
        ],
      }),
    ).toEqual({
      supplier: expect.any(String),
      "line-0-quantity": "Số lượng nhập phải lớn hơn 0.",
      "line-1-quantity": expect.stringContaining("12,5"),
      "line-1-cost": "Giá nhập chưa đúng.",
      "line-2-quantity": "Số lượng nhập phải lớn hơn 0.",
      "line-2-cost": "Giá nhập chưa đúng.",
    });
  });

  it("giá nhập để trống là hợp lệ, tổng chỉ cộng dòng có giá", () => {
    const lines = [
      { sku: a.sku, quantity: 12.5, unitCost: 10_001 },
      { sku: b.sku, quantity: 3, unitCost: 0 },
    ];
    expect(validateReceipt({ supplier: "", note: "", lines })).toEqual({});
    expect(receiptTotal(lines)).toBe(125_013);
    expect(stockReceiptCode(12)).toBe("PN000012");
  });
});

describe("phiếu nhập kho trên database (PGlite)", () => {
  let db: Db;
  let khach: number;
  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    db = await connect("pglite://memory");
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
    khach = await createCustomer({ name: "Chị Lan", phone: null, address: null, kind: "si" });
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    delete process.env.DATABASE_URL;
    await db.close();
  });

  it("lưu phiếu: cộng tồn, tên và đơn vị lấy từ catalogue, máy chủ tự tính tổng", async () => {
    await setStock(a.sku, 5, "chu-xuong");
    const result = await createStockReceipt(
      {
        supplier: " Đại lý Tôn Phát ",
        note: "",
        lines: [
          { sku: a.sku, quantity: 20, unitCost: 150_000 },
          { sku: b.sku, quantity: 2.5, unitCost: 0 },
        ],
      },
      products,
      "chu-xuong",
      new Date("2026-11-20T02:00:00Z"),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await stockMap()).toMatchObject({ [a.sku]: 25, [b.sku]: 2.5 });
    const receipt = await getStockReceipt(result.id);
    expect(receipt).toMatchObject({ supplier: "Đại lý Tôn Phát", note: null, total: 3_000_000, createdBy: "chu-xuong", cancelledAt: null });
    expect(receipt?.lines.map((l) => [l.name, l.unit, l.quantity, l.unitCost, l.amount])).toEqual([
      [a.name, a.unit, 20, 150_000, 3_000_000],
      [b.name, b.unit, 2.5, 0, 0],
    ]);
    expect(await lastCosts()).toEqual({ [a.sku]: 150_000 });
    expect(await recentReceiptSkus()).toEqual(expect.arrayContaining([a.sku, b.sku]));
  });

  it("mặt hàng không có trong catalogue thì không lưu gì", async () => {
    const before = await listStockReceipts();
    const result = await createStockReceipt({ supplier: "", note: "", lines: [{ sku: "TH-XX99", quantity: 1, unitCost: 0 }] }, products, null);
    expect(result).toEqual({ ok: false, errors: { "line-0-quantity": expect.any(String) } });
    expect(await listStockReceipts()).toHaveLength(before.length);
  });

  it("huỷ phiếu nhập trừ lại tồn đúng một lần", async () => {
    const result = await createStockReceipt({ supplier: "", note: "nhầm", lines: [{ sku: a.sku, quantity: 4, unitCost: 0 }] }, products, null, new Date("2026-11-21T02:00:00Z"));
    if (!result.ok) throw new Error("không lưu được");
    expect((await stockMap())[a.sku]).toBe(29);
    expect(await cancelStockReceipt(result.id)).toBe(true);
    expect(await cancelStockReceipt(result.id)).toBe(false);
    expect((await stockMap())[a.sku]).toBe(25);
    const [latest] = await listStockReceipts();
    expect(latest).toMatchObject({ id: result.id, cancelled: true, lineCount: 1 });
  });

  it("đếm kho chỉ ghi lịch sử khi số đổi", async () => {
    await setStock(b.sku, 2.5, "chu-xuong");
    await setStock(b.sku, 2, "chu-xuong");
    const counts = (await stockHistory(b.sku)).filter((m) => m.kind === "dem");
    expect(counts).toEqual([expect.objectContaining({ delta: -0.5, text: expect.stringContaining("đặt lại thành 2") })]);
  });

  it("lịch sử mặt hàng gồm nhập, bán, huỷ đơn, huỷ phiếu nhập, đếm kho; mới trước", async () => {
    const order = await createOrder({ customerId: khach, lines: [{ sku: a.sku, quantity: 3, unitPrice: 200_000 }], discount: 0, paid: 0 }, products, null, new Date("2026-11-22T02:00:00Z"));
    if (!order.ok) throw new Error("không lưu được đơn");
    await cancelOrder(order.id);
    const history = await stockHistory(a.sku);
    // phiếu, đơn ghi ngày 20 đến 22/11; huỷ và đếm kho ghi giờ thật (now()) nên đứng trên cùng
    expect(history.map((m) => [m.kind, m.delta])).toEqual([
      ["huy-don", 3],
      ["huy-nhap", -4],
      ["dem", 5],
      ["ban", -3],
      ["nhap", 4],
      ["nhap", 20],
    ]);
    expect(history[3]).toMatchObject({ text: expect.stringContaining("Chị Lan"), href: `/don-hang/${order.id}` });
    expect(history[5]).toMatchObject({ text: expect.stringContaining("Đại lý Tôn Phát"), href: expect.stringMatching(/^\/kho\/phieu-nhap\/\d+$/) });
    expect((await stockMap())[a.sku]).toBe(25);
  });
});
