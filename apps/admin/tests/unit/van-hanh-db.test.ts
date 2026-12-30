import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { ProductSchema } from "catalogue/schema";
import { monthRange, monthVN, shiftDay, todayVN } from "../../src/lib/sales/dates";
import { listLog, logAction, logUsers } from "../../src/lib/server/audit";
import { connect, prepare, type Db } from "../../src/lib/server/db";
import { verifyPassword } from "../../src/lib/server/password";
import { createCustomer } from "../../src/lib/server/sales/customer-save";
import { dailyTotals, dayPayments } from "../../src/lib/server/sales/daybook";
import { addExpense, cancelExpense, listExpenses } from "../../src/lib/server/sales/expenses";
import { addPayment, ledger } from "../../src/lib/server/sales/ledger";
import { createOrder } from "../../src/lib/server/sales/order-save";
import { cancelOrder } from "../../src/lib/server/sales/orders";
import { monthReport } from "../../src/lib/server/sales/report";
import { checkLogin, sessionOf } from "../../src/lib/server/session";
import { throttled } from "../../src/lib/server/throttle";
import { accountName, createUser, listUsers, setDisabled, setPassword } from "../../src/lib/server/users";
import fixtureProducts from "../../../catalogue/tests/fixtures/products.json";

const products = z.array(ProductSchema).parse(fixtureProducts);
const [a, b] = products as [(typeof products)[number], (typeof products)[number]];

describe("tháng theo giờ Việt Nam", () => {
  it("đầu tháng, cuối năm, tháng sai thì lấy tháng này", () => {
    expect(monthRange("2026-12")).toEqual({ month: "2026-12", from: "2026-12-01", to: "2027-01-01" });
    expect(monthRange("2026-02")).toEqual({ month: "2026-02", from: "2026-02-01", to: "2026-03-01" });
    // 17 giờ UTC ngày 30/11 đã là 0 giờ ngày 1/12 ở Việt Nam
    for (const wrong of ["", "2026-13", "12/2026", "2026-1"]) expect(monthRange(wrong, new Date("2026-11-30T17:00:00Z")).month).toBe("2026-12");
    expect(monthVN("2026-12")).toBe("12/2026");
    expect([shiftDay("2026-12-31", 1), shiftDay("2028-03-01", -1)]).toEqual(["2027-01-01", "2028-02-29"]);
  });
});

describe("vận hành trên database (PGlite)", () => {
  let db: Db;
  const id = async (name: string) => (await listUsers()).find((u) => u.username === name)?.id ?? 0;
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

  it("tổng kết tháng: đúng ranh giới tháng, bỏ đơn huỷ và khoản chi huỷ", async () => {
    const khach = await createCustomer({ name: "Anh Tư", phone: null, address: null, kind: "si" });
    const sell = async (sku: string, price: number, paid: number, at: string) => {
      const result = await createOrder({ customerId: khach, lines: [{ sku, quantity: 2, unitPrice: price }], discount: 0, paid }, products, "me", new Date(at));
      if (!result.ok) throw new Error(JSON.stringify(result.errors));
      return result.id;
    };
    await sell(a.sku, 1_000, 0, "2026-11-30T16:59:59Z"); // 23:59:59 ngày 30/11: tháng trước
    await sell(a.sku, 10_000, 5_000, "2026-11-30T17:00:00Z"); // 0 giờ ngày 1/12
    await sell(b.sku, 100_000, 0, "2026-12-31T16:59:59Z"); // 23:59:59 ngày 31/12
    await sell(b.sku, 7, 0, "2026-12-31T17:00:00Z"); // sang tháng 1
    await cancelOrder(await sell(a.sku, 9_000_000, 9_000_000, "2026-12-10T03:00:00Z"), "me");
    await addPayment(khach, 50_000, null, new Date("2026-12-15T03:00:00Z"), "me");
    await addExpense({ on: "2026-11-30", category: "khac", amount: 1, note: null }, "me");
    await addExpense({ on: "2026-12-01", category: "vat-tu", amount: 30_000, note: "Sắt hộp" }, "me");
    await addExpense({ on: "2026-12-31", category: "dien-nuoc", amount: 12_000, note: null }, "me");
    await addExpense({ on: "2026-12-20", category: "sua-may", amount: 900_000, note: "Ghi nhầm" }, "me");
    const wrong = (await listExpenses("2026-12-01", "2027-01-01")).find((e) => e.note === "Ghi nhầm");
    expect(await cancelExpense(wrong?.id ?? 0, "me")).toBe(900_000);
    expect(await cancelExpense(wrong?.id ?? 0, "me")).toBeNull();

    const report = await monthReport("2026-12-01", "2027-01-01");
    expect(report).toMatchObject({ sold: 220_000, orders: 2, paid: 55_000, spent: 42_000 });
    expect(report.top.map((p) => [p.sku, p.quantity, p.amount])).toEqual([
      [b.sku, 2, 200_000],
      [a.sku, 2, 20_000],
    ]);
    expect((await listExpenses("2026-12-01", "2027-01-01")).map((e) => [e.on, e.cancelled])).toEqual([
      ["2026-12-31", false],
      ["2026-12-20", true],
      ["2026-12-01", false],
    ]);
    expect(await monthReport("2025-01-01", "2025-02-01")).toEqual({ sold: 0, orders: 0, paid: 0, spent: 0, cancelledLater: { count: 0, total: 0 }, paidCancelledLater: { count: 0, total: 0 }, top: [] });
  });

  it("sổ tiền: chia theo cách trả, đúng nửa đêm giờ Việt Nam, khoản không ghi cách trả đứng riêng", async () => {
    const khach = await createCustomer({ name: "Chị Sáu", phone: null, address: null, kind: "si" });
    const sell = async (paid: number, method: "tien-mat" | "chuyen-khoan", at: string) => {
      const result = await createOrder({ customerId: khach, lines: [{ sku: a.sku, quantity: 1, unitPrice: 500 }], discount: 0, paid, method }, products, "me", new Date(at));
      return result.ok ? result.id : 0;
    };
    await sell(100, "tien-mat", "2027-03-04T16:59:59Z"); // 23:59:59 ngày 4
    await sell(200, "tien-mat", "2027-03-04T17:00:00Z"); // 0 giờ ngày 5
    await sell(300, "chuyen-khoan", "2027-03-05T16:59:59Z"); // 23:59:59 ngày 5
    await cancelOrder(await sell(500, "tien-mat", "2027-03-05T05:00:00Z"), "me");
    await addPayment(khach, 40, "Trả nợ", new Date("2027-03-05T04:00:00Z"), "me", "tien-mat");
    await addPayment(khach, 7, null, new Date("2027-03-05T06:00:00Z"), "me");
    await addExpense({ on: "2027-03-05", category: "khac", amount: 11, note: null }, "me");
    await addExpense({ on: "2027-03-07", category: "khac", amount: 9, note: null }, "me");

    expect((await dayPayments("2027-03-05")).map((p) => [p.customer, p.amount, p.method, p.orderId !== null])).toEqual([
      ["Chị Sáu", 300, "chuyen-khoan", true],
      ["Chị Sáu", 7, null, false],
      ["Chị Sáu", 40, "tien-mat", false],
      ["Chị Sáu", 200, "tien-mat", true],
    ]);
    const days = await dailyTotals("2027-03-01", "2027-04-01");
    expect(days).toEqual([
      { day: "2027-03-04", orders: 1, sold: 500, cash: 100, transfer: 0, unknown: 0, spent: 0 },
      { day: "2027-03-05", orders: 2, sold: 1_000, cash: 240, transfer: 300, unknown: 7, spent: 11 },
      { day: "2027-03-07", orders: 0, sold: 0, cash: 0, transfer: 0, unknown: 0, spent: 9 },
    ]);
    // cộng từng ngày phải ra đúng số của trang tổng kết tháng
    const month = await monthReport("2027-03-01", "2027-04-01");
    const add = (pick: (d: (typeof days)[number]) => number) => days.reduce((sum, d) => sum + pick(d), 0);
    expect([add((d) => d.orders), add((d) => d.sold), add((d) => d.cash + d.transfer + d.unknown), add((d) => d.spent)]).toEqual([month.orders, month.sold, month.paid, month.spent]);
    expect((await ledger(khach)).map((r) => r.text)).toEqual(expect.arrayContaining(["Trả nợ, tiền mặt", "Trả nợ", expect.stringMatching(/^Trả khi mua, phiếu PH\d+, chuyển khoản$/)]));
  });

  it("tài khoản: kiểm tên và mật khẩu, không trùng tên, đăng nhập không phân biệt hoa thường", async () => {
    expect(await createUser("Chị Lan", "ngan")).toEqual({ username: expect.any(String), password: expect.any(String) });
    expect(await createUser("chi.lan", "mat-khau-lan")).toBeNull();
    expect(await createUser("chi.lan", "mat-khau-khac")).toHaveProperty("username");
    expect(await checkLogin("Chi.Lan", "mat-khau-lan")).toBe(await id("chi.lan"));
    expect(await accountName("CHI.LAN")).toBe("chi.lan");
    expect(await accountName("mat-khau-go-nham-o")).toBeNull();
    // đổi hoa thường không lách được giới hạn 5 lần sai
    for (const name of ["chi.lan", "Chi.lan", "cHi.lan", "chI.lan"]) expect(await checkLogin(name, "sai-mat-khau")).toBeNull();
    expect(throttled("chi.lan")).toBe(false);
    expect(await checkLogin("CHI.LAN", "sai-mat-khau")).toBeNull();
    expect(["chi.lan", "CHI.lan"].map((name) => throttled(name))).toEqual([true, true]);
    expect(await checkLogin("chi.LAN", "mat-khau-lan")).toBe(await id("chi.lan"));
    expect(throttled("chi.lan")).toBe(false);
  });

  it("đổi mật khẩu đăng xuất máy khác; tắt thì đăng xuất hết và không đăng nhập được; luôn còn một tài khoản bật", async () => {
    await createUser("ba", "mat-khau-ba");
    const [ba, lan] = [await id("ba"), await id("chi.lan")];
    const open = (token: string) => db.query("INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 day')", [token, ba]);
    const sessions = async () => (await db.query<{ t: string }>("SELECT token_hash AS t FROM admin_sessions WHERE user_id = $1", [ba])).map((r) => r.t);
    await open("may-nay");
    await open("may-khac");
    await setPassword(ba, "mat-khau-moi", "may-nay");
    expect(await sessions()).toEqual(["may-nay"]);
    expect(await checkLogin("ba", "mat-khau-moi")).toBe(ba);

    expect(await setDisabled(ba, true)).toBe(true);
    expect(await sessions()).toEqual([]);
    expect(await checkLogin("ba", "mat-khau-moi")).toBeNull();
    expect(await setDisabled(lan, true)).toBe(false);
    expect((await listUsers()).find((u) => u.id === lan)?.disabledAt).toBeNull();
    await setDisabled(ba, false);
    expect(await checkLogin("ba", "mat-khau-moi")).toBe(ba);
  });

  it("gửi nhiều mật khẩu cùng lúc: lần nào cũng được đếm trước khi so", async () => {
    const tries = Array.from({ length: 5 }, () => checkLogin("ba-khac", "do-mo"));
    expect(throttled("ba-khac")).toBe(true);
    expect(await Promise.all(tries)).toEqual([null, null, null, null, null]);
  });

  it("phiên còn dưới 60 ngày thì tự gia hạn đủ 90 ngày; phiên mới, phiên hết hạn thì không đụng tới", async () => {
    const ba = await id("ba");
    const daysLeft = async (token: string) => (await db.query<{ d: number }>("SELECT round(extract(epoch FROM expires_at - now()) / 86400)::int AS d FROM admin_sessions WHERE token_hash = $1", [token]))[0]?.d;
    for (const [token, days] of [["sap-het", 59], ["con-lau", 61], ["het-han", -1]] as const) {
      await db.query("INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [token, ba, days]);
    }
    expect(await sessionOf("sap-het")).toEqual({ userId: ba, username: "ba", tokenHash: "sap-het" });
    expect(await sessionOf("con-lau")).toMatchObject({ username: "ba" });
    expect(await sessionOf("het-han")).toBeNull();
    expect([await daysLeft("sap-het"), await daysLeft("con-lau"), await daysLeft("het-han")]).toEqual([90, 61, -1]);
  });

  it("ADMIN_RESET đặt lại mật khẩu (mật khẩu có dấu hai chấm), bật lại tài khoản; sai dạng thì bỏ qua", async () => {
    await setDisabled(await id("ba"), true);
    await prepare(db, { ADMIN_RESET: "ba:mat:khau:moi-nua" });
    expect(await checkLogin("ba", "mat:khau:moi-nua")).toBe(await id("ba"));
    await prepare(db, { ADMIN_RESET: "BA:mat:khau:moi-nua" });
    expect((await listUsers()).filter((u) => u.username.toLowerCase() === "ba")).toHaveLength(1);
    await prepare(db, { ADMIN_RESET: "ba:ngan" });
    await prepare(db, { ADMIN_RESET: "khong-co-dau-hai-cham" });
    expect(await checkLogin("ba", "mat:khau:moi-nua")).toBe(await id("ba"));
    const [row] = await db.query<{ h: string }>("SELECT password_hash AS h FROM admin_users WHERE username = 'ba'");
    expect(await verifyPassword("mat:khau:moi-nua", row?.h ?? "")).toBe(true);
  });

  it("nhật ký: mới nhất trước, lọc theo người và việc, báo còn dòng nữa; lỗi ghi không làm hỏng việc chính", async () => {
    await logAction("don.tao", { target: "PH000001", detail: "20.000 đ", user: "ba" });
    await logAction("no.thu", { target: "Anh Tư", user: "chi.lan" });
    await logAction("kho.dem", { target: a.sku }); // không có đăng nhập (pnpm dev)
    expect((await listLog({}, 2)).rows.map((r) => r.action)).toEqual(["kho.dem", "no.thu"]);
    expect((await listLog({}, 2)).total).toBeGreaterThan(2);
    const today = todayVN();
    expect((await listLog({ group: "no", day: today }, 10)).total).toBe(1);
    expect(await listLog({ day: "2020-01-01" }, 10)).toEqual({ rows: [], total: 0 });
    expect((await listLog({ day: "2026-02-31" }, 10)).total).toBeGreaterThan(2); // ngày không có thật: coi như không lọc
    expect((await listLog({ user: "ba" }, 10)).rows).toMatchObject([{ user: "ba", action: "don.tao", target: "PH000001", detail: "20.000 đ" }]);
    expect((await listLog({ group: "no" }, 10)).rows.map((r) => r.target)).toEqual(["Anh Tư"]);
    expect(await logUsers()).toEqual(["ba", "chi.lan", "may-nay"]);
  });
});
