import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import { connect, type Db } from "../../src/lib/server/db";
import { checkCustomer, createCustomer, updateCustomer } from "../../src/lib/server/sales/customer-save";
import { debtOf, getCustomer, listCustomers } from "../../src/lib/server/sales/customers";
import { listDebtors } from "../../src/lib/server/sales/debts";
import { loadInvoicePdf, readInvoicePdf, storeInvoicePdf } from "../../src/lib/server/sales/invoice-files";
import { countInvoices, invoiceFile, invoiceOfOrder, listInvoices, removeInvoice, saveInvoice, setInvoiceWanted, waitingInvoices } from "../../src/lib/server/sales/invoices";
import { addPayment, ledger } from "../../src/lib/server/sales/ledger";
import { addNote, dueReminders, notesOf, setNoteDone } from "../../src/lib/server/sales/notes";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { cancelOrder, getOrder } from "../../src/lib/server/sales/orders";
import { salesTotals } from "../../src/lib/server/sales/overview";
import { stockMap } from "../../src/lib/server/sales/stock";
import { countMoves, countStock, minimumMap, movesOf, setMinimum, skuInUse } from "../../src/lib/server/sales/stock-moves";
import { createStockReceipt } from "../../src/lib/server/sales/stock-receipt-save";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const [a, b, c] = products as [(typeof products)[number], (typeof products)[number], (typeof products)[number]];
const profile = { name: "Cô Lan", phone: "0903 111 222", address: "12 Lê Văn Quới", kind: "si" as const, company: "Công ty TNHH Lan Phát", taxCode: "0312345678", area: "Bình Tân", email: "ketoan@lanphat.vn", note: "Giao sau 17 giờ" };

describe("CRM trên database (PGlite)", () => {
  let db: Db;
  let uploads: string;
  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    uploads = await mkdtemp(join(tmpdir(), "th-crm-"));
    process.env.UPLOAD_DIR = uploads;
    db = await connect("pglite://memory");
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    delete process.env.DATABASE_URL;
    delete process.env.UPLOAD_DIR;
    await db.close();
    await rm(uploads, { recursive: true, force: true });
  });

  const sell = async (customerId: number, sku: string, total: number, paid: number, at?: Date) => {
    const result = await createOrder({ customerId, lines: [{ sku, quantity: 1, unitPrice: total }], discount: 0, paid }, products, "me", at);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.id;
  };

  it("hồ sơ khách: kiểm mã số thuế, email, ngày chốt nợ cũ", () => {
    expect(checkCustomer(profile)).toEqual({});
    for (const taxCode of ["0312345678-001", "079123456789"]) expect(checkCustomer({ ...profile, taxCode })).toEqual({});
    expect(checkCustomer({ ...profile, taxCode: "12345" })).toHaveProperty("taxCode");
    expect(checkCustomer({ ...profile, email: "lan" })).toHaveProperty("email");
    expect(checkCustomer({ ...profile, openingDebt: 1000 })).toHaveProperty("openingOn");
    expect(checkCustomer({ ...profile, openingDebt: 1000, openingOn: "2026-02-31" })).toHaveProperty("openingOn");
  });

  it("nợ cũ chuyển từ sổ tay vào nợ, sổ nợ, phiếu và tuổi nợ; đơn trước ngày chốt không cộng nó", async () => {
    const id = await createCustomer({ ...profile, openingDebt: 2_000_000, openingOn: "2026-10-01" });
    expect(await getCustomer(id)).toMatchObject({ company: profile.company, taxCode: profile.taxCode, openingDebt: 2_000_000, openingOn: "2026-10-01" });
    const early = await sell(id, a.sku, 100_000, 0, new Date("2026-09-20T03:00:00Z"));
    const later = await sell(id, a.sku, 500_000, 200_000, new Date("2026-12-20T03:00:00Z"));
    await addPayment(id, 600_000, "Chuyển khoản", new Date("2026-12-21T03:00:00Z"), "me");
    expect((await getOrder(early))?.debtBefore).toBe(0);
    expect((await getOrder(later))?.debtBefore).toBe(2_100_000);
    expect(await debtOf(id)).toBe(1_800_000);
    expect((await listCustomers()).find((x) => x.id === id)).toMatchObject({ debt: 1_800_000, orderCount: 2, bought: 600_000 });
    const rows = await ledger(id);
    expect(rows.map((r) => r.balance)).toEqual([100_000, 2_100_000, 2_600_000, 2_400_000, 1_800_000]);
    expect(rows[1]?.text).toContain("sổ tay");
    const [debtor] = (await listDebtors(new Date("2026-12-24T03:00:00Z"))).filter((d) => d.customer.id === id);
    // 600 nghìn trả nợ: hết đơn 100 nghìn cũ nhất, còn 500 nghìn trừ vào nợ sổ tay
    expect(debtor).toMatchObject({ fresh: 300_000, late: 0, old: 1_500_000, oldestDays: 84 });
    expect(debtor?.lastPaidAt).toBe("2026-12-21T03:00:00.000Z");
    expect((debtor?.fresh ?? 0) + (debtor?.late ?? 0) + (debtor?.old ?? 0)).toBe(debtor?.customer.debt);
    // sửa lại số chốt sổ thì nợ đổi theo; bỏ nợ cũ thì bỏ luôn ngày
    await updateCustomer(id, { ...profile, openingDebt: 0, openingOn: "2026-10-01" });
    expect(await debtOf(id)).toBe(-200_000);
    expect(await getCustomer(id)).toMatchObject({ openingDebt: 0, openingOn: null });
  });

  it("khách vãng lai không sửa được hồ sơ", async () => {
    const [walkIn] = (await listCustomers()).filter((x) => x.walkIn);
    await updateCustomer(walkIn?.id ?? 0, { ...profile, openingDebt: 9, openingOn: "2026-01-01" });
    expect(await getCustomer(walkIn?.id ?? 0)).toMatchObject({ name: "Khách lẻ", openingDebt: 0 });
  });

  it("ghi chú có ngày hẹn hiện khi tới ngày, xong thì hết nhắc; ngày hẹn lên sổ công nợ", async () => {
    const id = await createCustomer({ ...profile, name: "Chú Ba", openingDebt: 50_000, openingOn: "2026-12-01" });
    await addNote(id, "Hẹn trả hết", "2026-12-25", "me");
    await addNote(id, "Thích pano hoa văn", null, "me");
    expect(await dueReminders("2026-12-24")).toEqual([]);
    const [due] = await dueReminders("2026-12-25");
    expect(due).toMatchObject({ customerName: "Chú Ba", remindOn: "2026-12-25" });
    expect((await listDebtors()).find((d) => d.customer.id === id)?.remindOn).toBe("2026-12-25");
    await setNoteDone(due?.id ?? 0, true);
    expect(await dueReminders("2026-12-31")).toEqual([]);
    await setNoteDone(due?.id ?? 0, false); // bấm nhầm, lấy lại
    expect(await dueReminders("2026-12-31")).toEqual([due]);
    await setNoteDone(due?.id ?? 0, true);
    expect((await notesOf(id)).map((n) => [n.body, n.done])).toEqual([["Thích pano hoa văn", false], ["Hẹn trả hết", true]]);
  });

  it("sổ kho: nhập, bán, huỷ, đếm lại đều thành phát sinh; tồn là tổng phát sinh", async () => {
    const id = await createCustomer({ ...profile, name: "Anh Tư" });
    const lines = [{ sku: b.sku, quantity: 100, unitCost: 0 }, { sku: c.sku, quantity: 12.5, unitCost: 0 }];
    await createStockReceipt({ source: "xuong-lam", supplier: "", note: "Ca sáng", lines }, products, "ba");
    const order = await sell(id, b.sku, 10_000, 10_000);
    expect((await stockMap())[b.sku]).toBe(99);
    await cancelOrder(order, "me");
    expect(await getOrder(order)).toMatchObject({ cancelledBy: "me" });
    expect(await countStock(b.sku, 97, "ba")).toBe(-3);
    expect(await countStock(b.sku, 97, "ba")).toBe(0); // đã khớp: không ghi thêm dòng
    expect(await stockMap()).toMatchObject({ [b.sku]: 97, [c.sku]: 12.5 });
    const moves = await movesOf(b.sku);
    expect(await countMoves(b.sku)).toBe(moves.length);
    expect(await movesOf(b.sku, 1)).toEqual(moves.slice(0, 1)); // cắt bớt dòng không làm đổi số còn lại
    expect(moves.map((m) => [m.kind, m.quantity, m.balance, m.user])).toEqual([
      ["dem-kho", -3, 97, "ba"],
      ["huy-don", 1, 100, "me"],
      ["ban", -1, 99, "me"],
      ["xuong-lam", 100, 100, "ba"],
    ]);
    expect(moves[1]?.orderId).toBe(order);
    expect([await skuInUse(b.sku), await skuInUse("TH-ZZ99")]).toEqual([true, false]);
  });

  it("mức tồn tối thiểu: đặt, sửa, bỏ", async () => {
    await setMinimum(b.sku, 50);
    await setMinimum(b.sku, 60);
    expect(await minimumMap()).toEqual({ [b.sku]: 60 });
    await setMinimum(b.sku, 0);
    expect(await minimumMap()).toEqual({});
  });

  it("hoá đơn: chờ xuất, ghi số, một đơn một hoá đơn, bỏ thì chờ lại, huỷ đơn thì cảnh báo", async () => {
    const id = await createCustomer({ ...profile, name: "Cô Năm" });
    const order = await sell(id, c.sku, 1_000_000, 1_000_000);
    expect(await waitingInvoices()).toEqual([]);
    await setInvoiceWanted(order, true);
    expect((await waitingInvoices()).map((w) => [w.orderId, w.company, w.taxCode, w.total])).toEqual([[order, profile.company, profile.taxCode, 1_000_000]]);
    const file = await storeInvoicePdf(order, Buffer.from("%PDF-1.7 thu"));
    const invoice = { orderId: order, number: "1C26TTH 00000001", issuedOn: "2026-12-24", amount: 1_080_000, file };
    expect(await saveInvoice(invoice, "me")).toBe(true);
    expect(await saveInvoice({ ...invoice, number: "khác" }, "me")).toBe(false);
    expect(await waitingInvoices()).toEqual([]);
    expect(await listInvoices("2026-12")).toMatchObject([{ number: invoice.number, issuedOn: "2026-12-24", amount: 1_080_000, hasFile: true, orderCancelled: false }]);
    expect(await listInvoices("2026-11")).toEqual([]);
    expect([await countInvoices(), await countInvoices("2026-12"), await countInvoices("2026-11")]).toEqual([1, 1, 0]);
    const saved = await invoiceOfOrder(order);
    expect(await invoiceFile(saved?.id ?? 0)).toEqual({ file, number: invoice.number });
    expect((await loadInvoicePdf(file))?.toString()).toBe("%PDF-1.7 thu");
    await removeInvoice(saved?.id ?? 0, "me");
    expect(await invoiceFile(saved?.id ?? 0)).toBeNull();
    expect(await waitingInvoices()).toHaveLength(1);
    expect(await saveInvoice(invoice, "me")).toBe(true);
    await cancelOrder(order, "me");
    expect((await listInvoices())[0]?.orderCancelled).toBe(true);
    const cancelled = await sell(id, c.sku, 1000, 1000);
    await cancelOrder(cancelled, "me");
    expect(await saveInvoice({ ...invoice, orderId: cancelled }, "me")).toBe(false);
  });

  it("file hoá đơn phải là PDF thật, không quá 8 MB; bỏ trống được", async () => {
    expect(await readInvoicePdf(null)).toEqual({ body: null });
    expect((await readInvoicePdf(new File(["%PDF-1.4"], "a.pdf"))).body?.toString()).toBe("%PDF-1.4");
    expect((await readInvoicePdf(new File(["<html>"], "a.pdf"))).error).toContain("PDF");
    expect((await readInvoicePdf(new File([new Uint8Array(8 * 1024 * 1024 + 1)], "a.pdf"))).error).toContain("8 MB");
  });

  it("tổng quan: tính theo ngày Việt Nam, không tính đơn huỷ, tiền thu gồm cả trả nợ", async () => {
    const id = await createCustomer({ ...profile, name: "Chị Sáu" });
    const at = (iso: string) => new Date(iso);
    await sell(id, a.sku, 100, 100, at("2027-02-09T16:59:00Z")); // 23:59 ngày 9 giờ Việt Nam
    await sell(id, a.sku, 1_000, 400, at("2027-02-09T17:01:00Z")); // 0:01 ngày 10
    await cancelOrder(await sell(id, a.sku, 50_000, 50_000, at("2027-02-10T02:00:00Z")), "me");
    await addPayment(id, 30, "", at("2027-02-10T03:00:00Z"), "me");
    expect(await salesTotals(at("2027-02-10T05:00:00Z"))).toEqual({ soldToday: 1_000, soldMonth: 1_100, paidToday: 430, paidMonth: 530, ordersToday: 1 });
  });
});
