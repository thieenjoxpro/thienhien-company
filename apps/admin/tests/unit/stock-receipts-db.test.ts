import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import { cleanReceipt, receiptTotal, stockReceiptCode, validateReceipt } from "../../src/lib/sales/stock-receipt";
import { connect, type Db } from "../../src/lib/server/db";
import { createCustomer } from "../../src/lib/server/sales/customer-save";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { cancelOrder } from "../../src/lib/server/sales/orders";
import { stockMap } from "../../src/lib/server/sales/stock";
import { countStock, movesOf } from "../../src/lib/server/sales/stock-moves";
import {
  cancelStockReceipt,
  getStockReceipt,
  lastCosts,
  countStockReceipts,
  listStockReceipts,
  recentReceiptSkus,
} from "../../src/lib/server/sales/stock-receipts";
import { createStockReceipt } from "../../src/lib/server/sales/stock-receipt-save";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const [a, b] = products as [(typeof products)[number], (typeof products)[number]];

describe("kiểm phiếu nhập (dùng chung client và máy chủ)", () => {
  it("báo lỗi theo ô", () => {
    expect(validateReceipt({ source: "mua-ve", supplier: "", note: "", lines: [] })).toEqual({ lines: expect.any(String) });
    expect(
      validateReceipt({
        source: "mua-ve",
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
    expect(validateReceipt({ source: "mua-ve", supplier: "", note: "", lines })).toEqual({});
    expect(receiptTotal(lines)).toBe(125_013);
    expect(stockReceiptCode(12)).toBe("PN000012");
  });

  it("hàng xưởng làm ra: bỏ nơi nhập và giá đã lỡ gõ, hàng mua về thì giữ", () => {
    const typed = { supplier: "Đại lý", note: "Ca sáng", lines: [{ sku: a.sku, quantity: 2, unitCost: 10_000 }] };
    expect(cleanReceipt({ source: "xuong-lam", ...typed })).toEqual({ source: "xuong-lam", supplier: "", note: "Ca sáng", lines: [{ sku: a.sku, quantity: 2, unitCost: 0 }] });
    expect(cleanReceipt({ source: "mua-ve", ...typed })).toEqual({ source: "mua-ve", ...typed });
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
    await countStock(a.sku, 5, "chu-xuong");
    const result = await createStockReceipt(
      {
        source: "mua-ve",
        supplier: " Đại lý Tôn Phát ",
        note: "",
        lines: [
          { sku: a.sku, quantity: 20, unitCost: 150_000 },
          { sku: b.sku, quantity: 2.5, unitCost: 0 },
        ],
      },
      products,
      "chu-xuong",
      { now: new Date("2026-11-20T02:00:00Z") },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await stockMap()).toMatchObject({ [a.sku]: 25, [b.sku]: 2.5 });
    const receipt = await getStockReceipt(result.id);
    expect(receipt).toMatchObject({ source: "mua-ve", supplier: "Đại lý Tôn Phát", note: null, total: 3_000_000, createdBy: "chu-xuong", cancelledAt: null });
    expect(receipt?.lines.map((l) => [l.name, l.unit, l.quantity, l.unitCost, l.amount])).toEqual([
      [a.name, a.unit, 20, 150_000, 3_000_000],
      [b.name, b.unit, 2.5, 0, 0],
    ]);
    expect(await lastCosts()).toEqual({ [a.sku]: 150_000 });
    expect(await recentReceiptSkus()).toEqual(expect.arrayContaining([a.sku, b.sku]));
  });

  it("mặt hàng không có trong catalogue thì không lưu gì", async () => {
    const before = await listStockReceipts();
    const result = await createStockReceipt({ source: "mua-ve", supplier: "", note: "", lines: [{ sku: "TH-XX99", quantity: 1, unitCost: 0 }] }, products, null);
    expect(result).toEqual({ ok: false, errors: { "line-0-quantity": expect.any(String) } });
    expect(await listStockReceipts()).toHaveLength(before.length);
  });

  it("phiếu xưởng làm ra: máy chủ không ghi nơi nhập, giá nhập; giá nhập lần trước vẫn là của lần mua về", async () => {
    const lines = [{ sku: b.sku, quantity: 1, unitCost: 9_000 }];
    const result = await createStockReceipt({ source: "xuong-lam", supplier: "Đại lý", note: "Ca sáng", lines }, products, "ba", { now: new Date("2026-11-20T03:00:00Z") });
    if (!result.ok) throw new Error("không lưu được");
    expect(await getStockReceipt(result.id)).toMatchObject({ source: "xuong-lam", supplier: null, note: "Ca sáng", total: 0 });
    expect(await lastCosts()).toEqual({ [a.sku]: 150_000 });
    expect((await movesOf(b.sku))[0]).toMatchObject({ kind: "xuong-lam", receiptId: result.id, quantity: 1, balance: 3.5, user: "ba" });
    await cancelStockReceipt(result.id, "ba");
  });

  it("huỷ phiếu nhập trừ lại tồn đúng một lần", async () => {
    const result = await createStockReceipt({ source: "mua-ve", supplier: "", note: "nhầm", lines: [{ sku: a.sku, quantity: 4, unitCost: 0 }] }, products, null, { now: new Date("2026-11-21T02:00:00Z") });
    if (!result.ok) throw new Error("không lưu được");
    expect((await stockMap())[a.sku]).toBe(29);
    expect(await cancelStockReceipt(result.id, "ba")).toBe(true);
    expect(await cancelStockReceipt(result.id, "ba")).toBe(false);
    expect((await stockMap())[a.sku]).toBe(25);
    expect(await getStockReceipt(result.id)).toMatchObject({ cancelledAt: expect.any(String), cancelledBy: "ba" });
    const [latest] = await listStockReceipts(1);
    expect(await countStockReceipts()).toBe((await listStockReceipts()).length);
    expect(latest).toMatchObject({ id: result.id, cancelled: true, lineCount: 1 });
  });

  it("đếm kho chỉ ghi lịch sử khi số đổi", async () => {
    await countStock(b.sku, 2.5, "chu-xuong");
    await countStock(b.sku, 2, "chu-xuong");
    const counts = (await movesOf(b.sku)).filter((m) => m.kind === "dem-kho");
    expect(counts).toEqual([expect.objectContaining({ quantity: -0.5, user: "chu-xuong" })]);
    expect((await stockMap())[b.sku]).toBe(2);
  });

  it("lịch sử mặt hàng gồm nhập, bán, huỷ đơn, huỷ phiếu nhập, đếm kho; mới trước", async () => {
    const order = await createOrder({ customerId: khach, lines: [{ sku: a.sku, quantity: 3, unitPrice: 200_000 }], discount: 0, paid: 0 }, products, null, new Date("2026-11-22T02:00:00Z"));
    if (!order.ok) throw new Error("không lưu được đơn");
    await cancelOrder(order.id);
    const history = await movesOf(a.sku);
    // phiếu, đơn ghi ngày 20 đến 22/11; huỷ và đếm kho ghi giờ thật (now()) nên đứng trên cùng
    expect(history.map((m) => [m.kind, m.quantity])).toEqual([
      ["huy-don", 3],
      ["huy-nhap", -4],
      ["dem-kho", 5],
      ["ban", -3],
      ["mua-ve", 4],
      ["mua-ve", 20],
    ]);
    expect(history[3]).toMatchObject({ partner: "Chị Lan", orderId: order.id });
    expect(history[5]).toMatchObject({ partner: "Đại lý Tôn Phát", receiptId: expect.any(Number) });
    expect(history[0]?.balance).toBe(25);
    expect((await stockMap())[a.sku]).toBe(25);
  });
});
