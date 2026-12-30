// @vitest-environment node
import ExcelJS from "exceljs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import type { Table } from "../../src/lib/admin/import-columns";
import { connect, prepare, type Db } from "../../src/lib/server/db";
import { readTable } from "../../src/lib/server/import-sheet";
import { sentTable, toReview } from "../../src/lib/server/import-step";
import { customerTemplate, dayText, phoneKey, phoneText, taxText } from "../../src/lib/server/sales/customer-columns";
import { listCustomers } from "../../src/lib/server/sales/customers";
import { CUSTOMER_SHEET, importCustomers, planCustomers, type KnownCustomer } from "../../src/lib/server/sales/import-customers";
import { importStock, planStock, STOCK_SHEET, stockTemplate } from "../../src/lib/server/sales/import-stock";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { stockMap } from "../../src/lib/server/sales/stock";
import { countStock, movesOf } from "../../src/lib/server/sales/stock-moves";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const [a, b, c] = products as [(typeof products)[number], (typeof products)[number], (typeof products)[number]];
const TODAY = "2026-12-26";
const table = (headers: string[], ...rows: Table["rows"][number]["cells"][]): Table => ({ headers, rows: rows.map((cells, i) => ({ line: i + 2, cells })) });
const known = (id: number, name: string, phone: string | null, more: Partial<KnownCustomer> = {}): KnownCustomer => ({
  id, name, phone, address: null, kind: "si", walkIn: false, company: null, taxCode: null, area: null, email: null, note: null, openingDebt: 0, openingOn: null, busy: false, ...more,
});
const plan = (t: Table, list: KnownCustomer[] = []) => {
  const result = planCustomers(t, list, TODAY);
  if (!result.ok) throw new Error(result.message);
  return result;
};
/** Điền dòng vào đúng file mẫu rồi đọc lại, như người dùng làm trong Excel. */
async function filled(template: Buffer, kind: typeof CUSTOMER_SHEET, edit: (sheet: ExcelJS.Worksheet) => void): Promise<Table> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(template as unknown as ArrayBuffer);
  edit(book.worksheets[0] as ExcelJS.Worksheet);
  const result = await readTable(new File([new Uint8Array(await book.xlsx.writeBuffer())], "a.xlsx"), kind);
  if ("error" in result) throw new Error(result.error);
  return result.table;
}

describe("đọc ô Excel hay đổi dạng", () => {
  it("số điện thoại, mã số thuế mất số 0 đầu; ngày viết tay", () => {
    expect(["903123456", "0903 123 456", "+84 903 123 456", "84903123456", "0903-123-456", "0903.123.456"].map(phoneKey)).toEqual(Array(6).fill("0903123456"));
    expect(phoneText("1900 1234")).toBe("1900 1234");
    expect(["312345678", "0312345678", "79099123456", "0312345678-001"].map(taxText)).toEqual(["0312345678", "0312345678", "079099123456", "0312345678-001"]);
    expect(["5/2/2026", "05-02-26", "2026-02-05"].map(dayText)).toEqual(Array(3).fill("2026-02-05"));
  });
});

describe("tính trước file khách", () => {
  it("khách mới: loại, nợ cũ, ngày; cột nợ hiện tại thì không nhận và nói rõ", () => {
    const result = plan(table(["Tên khách", "SĐT", "Loại", "Nợ cũ", "Đang nợ"], ["Anh Ba", 903123456, "Lẻ", 1_250_000, 9], ["Chị Tư", null, null, "2.000.000 đ", null]));
    expect(result.writes).toEqual([
      { id: null, data: expect.objectContaining({ name: "Anh Ba", phone: "0903123456", kind: "le", openingDebt: 1_250_000, openingOn: TODAY }) },
      { id: null, data: expect.objectContaining({ name: "Chị Tư", phone: null, kind: "si", openingDebt: 2_000_000 }) },
    ]);
    expect(result.ignored).toEqual(["Đang nợ"]);
    expect(result.notes[0]).toContain("Nợ cũ");
  });

  it("nhận đúng người: tên có dấu, số viết khác kiểu, bổ sung số cho khách chưa có; không rõ thì báo lỗi", () => {
    const list = [known(1, "Khách lẻ", null, { walkIn: true }), known(2, "Hưng", "0903 123 456"), known(3, "Lan", null), known(4, "Minh", null), known(5, "Minh", "0911222333")];
    const head = ["Tên khách", "Số điện thoại", "Khu vực"];
    const one = (...cells: (string | number | null)[]) => plan(table(head, cells), list).rows[0];
    expect(one("Hùng", null, "Long An")).toMatchObject({ status: "moi" });
    expect(one("hưng", 903123456, null)).toMatchObject({ status: "nguyen" });
    expect(one("Hưng", null, "Long An")).toMatchObject({ status: "sua", details: ["Khu vực: trống thành Long An"] });
    expect(one("Hưng", "0988 777 666", null)).toMatchObject({ status: "moi", details: expect.arrayContaining(["Trùng tên với khách đang có, khác số điện thoại"]) });
    expect(one("Lan", "0977 111 222", null)).toMatchObject({ status: "sua", details: ["Số điện thoại: trống thành 0977 111 222"] });
    expect(one("Minh", null, null)).toMatchObject({ status: "loi", errors: [expect.stringContaining("2 khách tên này")] });
    expect(one("Minh", "0900000001", null)).toMatchObject({ status: "loi" });
    expect(one("Minh", "0911 222 333", null)).toMatchObject({ status: "nguyen" });
    expect(one("Tám", "0903123456", null)).toMatchObject({ status: "moi", details: expect.arrayContaining(["Trùng số điện thoại với khách Hưng đang có"]) });
    expect(one("Khách lẻ", null, "Long An")).toMatchObject({ status: "bo" });
  });

  it("dòng sai nói rõ cột nào; trùng trong file; hai người trùng tên phải có số", () => {
    const head = ["Tên khách", "Số điện thoại", "Loại", "Nợ cũ", "Nợ tính tới ngày", "Mã số thuế"];
    const { rows, writes } = plan(
      table(
        head,
        [null, "0903123456", null, null, null, null],
        ["Anh Ba", "09x", "Đại lý", -5, null, "123"],
        ["Chị Tư", null, null, "18.5", null, null],
        ["Chị Năm", null, null, 500_000, "31/02/2026", null],
        ["Chị Sáu", null, null, 500_000, "27/12/2026", null],
        ["Bảy", "0911000111", null, null, null, null],
        ["bảy", "0911 000 111", null, null, null, null],
        ["Tám", "0922000111", null, null, null, null],
        ["Tám", null, null, null, null, null],
      ),
    );
    expect(rows.map((row) => row.errors.map((text) => text.split(":")[0]))).toEqual([
      ["Tên khách"], ["Số điện thoại", "Mã số thuế", "Loại", "Nợ cũ"], ["Nợ cũ"], ["Nợ tính tới ngày"], ["Nợ tính tới ngày"], [], ["Tên khách"], ["Số điện thoại"], ["Số điện thoại"],
    ]);
    expect(writes).toHaveLength(1);
  });

  it("khách đã có đơn thì không sửa nợ cũ bằng Excel, nhưng vẫn sửa được thông tin khác", () => {
    const list = [known(2, "Hưng", "0903123456", { openingDebt: 900_000, openingOn: "2026-12-01", busy: true })];
    const head = ["Tên khách", "Số điện thoại", "Nợ cũ", "Khu vực"];
    expect(plan(table(head, ["Hưng", "0903123456", 500_000, null]), list).rows[0]).toMatchObject({ status: "loi", errors: [expect.stringContaining("900.000 đ")] });
    expect(plan(table(head, ["Hưng", "0903123456", 900_000, "Long An"]), list).rows[0]).toMatchObject({ status: "sua", details: ["Khu vực: trống thành Long An"] });
    const free = [{ ...(list[0] as KnownCustomer), busy: false }];
    expect(plan(table(head, ["Hưng", "0903123456", 500_000, null]), free).rows[0]).toMatchObject({ status: "sua", details: ["Nợ cũ: 900.000 đ thành 500.000 đ"] });
    expect(plan(table(head, ["Hưng", "0903123456", 0, null]), free).writes[0]?.data).toMatchObject({ openingDebt: 0, openingOn: null });
  });
});

describe("tính trước file tồn đầu kỳ", () => {
  const run = (t: Table, moved: Parameters<typeof planStock>[2] = []) => {
    const result = planStock(t, products, moved);
    if (!result.ok) throw new Error(result.message);
    return result;
  };
  it("chỉ nhận mã chưa có phát sinh, mã đã có thì bỏ qua kèm lý do; dòng trống không tính", () => {
    const { rows, writes, notes } = run(table(["Mã hàng", "Tồn đầu kỳ"], [a.sku.toLowerCase(), 120], [b.sku, 7], [c.sku, 5], ["TH-XX99", null]), [
      { sku: b.sku, quantity: 7, opening: true },
      { sku: c.sku, quantity: 5, opening: false },
    ]);
    expect(rows.map((row) => row.status)).toEqual(["moi", "nguyen", "bo"]);
    expect(writes).toEqual([{ sku: a.sku, quantity: 120 }]);
    expect(notes).toEqual(["1 dòng để trống số lượng, không nhập."]);
  });
  it("số khó hiểu, số âm, sai đơn vị, mã lạ, trùng dòng: báo lỗi", () => {
    const wrong = a.unit === "kg" ? "bộ" : "kg";
    const { rows } = run(table(["Mã hàng", "ĐVT", "SL"], [a.sku, null, "1.200"], [b.sku, null, -3], [c.sku, "khong ro", 3], ["TH-XX99", null, 1], [a.sku, wrong, "12,5"]));
    expect(rows.map((row) => row.status)).toEqual(["loi", "loi", "loi", "loi", "loi"]);
    expect(rows[4]?.errors).toHaveLength(2);
    expect(planStock(table(["Mã hàng", "Tên hàng"], [a.sku, a.name]), products, [])).toMatchObject({ ok: false });
  });
});

describe("ghi vào database (PGlite)", () => {
  let db: Db;
  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    db = await connect("pglite://memory");
    await prepare(db);
    (globalThis as { __thDb?: Promise<Db> }).__thDb = Promise.resolve(db);
  });
  afterAll(async () => {
    delete (globalThis as { __thDb?: Promise<Db> }).__thDb;
    delete process.env.DATABASE_URL;
    await db.close();
  });
  const yes = () => true;

  it("khách: xem trước thì chưa ghi, nhập hai lần không trùng, khách có đơn vẫn nhập lại được file cũ", async () => {
    const file = await filled(await customerTemplate(["Long An"]), CUSTOMER_SHEET, (sheet) => {
      sheet.getRow(2).values = ["Anh Ba", "0903123456", "Sỉ", 1_250_000, new Date(Date.UTC(2026, 11, 1)), "12 Đường A", "Long An", "Công ty Ba", "0312345678", "ba@congty.vn", "Trả cuối tháng"];
      sheet.getRow(3).values = ["Chị Tư", 911222333];
    });
    expect(await importCustomers(file, TODAY, () => false)).toMatchObject({ ok: true, rows: [{ status: "moi" }, { status: "moi" }] });
    expect((await listCustomers()).filter((x) => !x.walkIn)).toEqual([]);
    await importCustomers(file, TODAY, yes);
    const saved = (await listCustomers()).filter((x) => !x.walkIn);
    expect(saved).toMatchObject([
      { name: "Anh Ba", phone: "0903123456", debt: 1_250_000, openingOn: "2026-12-01", area: "Long An", taxCode: "0312345678", email: "ba@congty.vn", note: "Trả cuối tháng" },
      { name: "Chị Tư", phone: "0911222333", debt: 0, openingOn: null },
    ]);
    const order = await createOrder({ customerId: saved[0]?.id ?? 0, lines: [{ sku: c.sku, quantity: 1, unitPrice: 50_000 }], discount: 0, paid: 0 }, products, "me");
    expect(order.ok).toBe(true);
    // hai ngày sau nhập lại đúng file đó
    expect(await importCustomers(file, "2026-12-28", yes)).toMatchObject({ ok: true, rows: [{ status: "nguyen" }, { status: "nguyen" }], writes: [] });
    expect((await listCustomers()).filter((x) => !x.walkIn).map((x) => x.debt)).toEqual([1_300_000, 0]);
  });

  it("đang ghi mà một dòng hỏng thì không ghi dòng nào", async () => {
    const before = (await listCustomers()).length;
    const t = table(["Tên khách", "Khu vực"], ["Người thứ nhất", "A"], ["Người thứ hai", "B"]);
    await expect(
      importCustomers(t, TODAY, (ready) => {
        (ready.writes[1] as { data: { kind: string } }).data.kind = "sai"; // CHECK của bảng chặn lại
        return true;
      }),
    ).rejects.toThrow();
    expect(await listCustomers()).toHaveLength(before);
  });

  it("tồn đầu kỳ: file mẫu điền sẵn, nhập hai lần chỉ cộng một lần, mã đã đếm kho thì bỏ qua", async () => {
    await countStock(b.sku, 4, "me");
    const file = await filled(await stockTemplate([a, b]), STOCK_SHEET, (sheet) => {
      sheet.getCell("D2").value = 120.5;
      sheet.getCell("D3").value = 10;
    });
    expect(file.rows.map((row) => row.cells.slice(0, 3))).toEqual([[a.sku, a.name, a.unit], [b.sku, b.name, b.unit]]);
    for (let i = 0; i < 2; i += 1) await importStock(file, products, "me", yes);
    expect(await stockMap()).toMatchObject({ [a.sku]: 120.5, [b.sku]: 4 });
    expect(await movesOf(a.sku)).toMatchObject([{ kind: "dau-ky", quantity: 120.5, user: "me" }]);
  });

  it("chỉ ghi khi người dùng gửi lại đúng bản vừa xem", async () => {
    const t = table(["Tên khách", "Khu vực"], ["Người mới", "A"]);
    const form = (fields: Record<string, string>) => Object.entries(fields).reduce((data, [key, value]) => (data.set(key, value), data), new FormData());
    const ready = plan(t);
    const first = toReview(form({}), t, ready, "Danh sách khách");
    if (!first?.ok) throw new Error("thiếu màn xem trước");
    expect(first.message).toBeNull();
    const again = form({ table: first.table, seal: first.seal });
    expect(await sentTable(again, CUSTOMER_SHEET)).toEqual({ table: t });
    expect(toReview(again, t, ready, "Danh sách khách")).toBeNull();
    const [row] = ready.rows;
    if (!row) throw new Error("thiếu dòng");
    expect(toReview(again, t, { ...ready, rows: [{ ...row, details: ["khác rồi"] }] }, "Danh sách khách")).toMatchObject({ message: expect.stringContaining("vừa có người sửa") });
    expect(toReview(again, t, { ...ready, rows: [{ ...row, status: "bo" }] }, "Danh sách khách")).not.toBeNull();
    expect(await sentTable(form({ table: "{" }), CUSTOMER_SHEET)).toHaveProperty("error");
  });
});
