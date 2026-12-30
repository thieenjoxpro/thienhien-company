import { describe, expect, it } from "vitest";
import { ageDebt, debtMessage } from "../../src/lib/sales/aging";
import { shortage, stockStatus } from "../../src/lib/sales/stock-status";

const now = new Date("2026-12-24T05:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

describe("tuổi nợ", () => {
  const charges = [
    { at: daysAgo(5), amount: 300 },
    { at: daysAgo(90), amount: 1000 },
    { at: daysAgo(45), amount: 500 },
  ];

  it("chia theo 30, 60 ngày; ranh giới 30 và 60 tính vào nhóm nhẹ hơn", () => {
    expect(ageDebt(charges, 0, now)).toEqual({ fresh: 300, late: 500, old: 1000, oldestDays: 90 });
    expect(ageDebt([{ at: daysAgo(30), amount: 1 }, { at: daysAgo(31), amount: 2 }, { at: daysAgo(60), amount: 4 }, { at: daysAgo(61), amount: 8 }], 0, now)).toMatchObject({ fresh: 1, late: 6, old: 8 });
  });

  it("đếm theo ngày trên lịch Việt Nam: mua chiều hôm qua thì sáng nay là 1 ngày", () => {
    const morning = new Date("2026-12-31T01:00:00Z"); // 8 giờ sáng 31/12
    const days = (at: string) => ageDebt([{ at, amount: 1 }], 0, morning).oldestDays;
    expect([days("2026-12-31T00:30:00Z"), days("2026-12-30T10:00:00Z"), days("2026-12-28T15:00:00Z")]).toEqual([0, 1, 3]);
    expect(days("2026-12-30T17:30:00Z")).toBe(0); // 0 giờ 30 ngày 31/12 giờ Việt Nam, dù UTC còn là hôm trước
  });

  it("tiền trả trừ vào khoản cũ nhất trước, không phụ thuộc thứ tự truyền vào", () => {
    expect(ageDebt(charges, 1200, now)).toEqual({ fresh: 300, late: 300, old: 0, oldestDays: 45 });
    expect(ageDebt(charges, 1800, now)).toEqual({ fresh: 0, late: 0, old: 0, oldestDays: 0 });
    expect(ageDebt(charges, 5000, now)).toEqual({ fresh: 0, late: 0, old: 0, oldestDays: 0 });
  });

  it("tin nhắc nợ chỉ có dòng chuyển khoản khi đủ tài khoản", () => {
    const input = { customer: "Anh Hùng", debt: "2.000.000 đ", shop: "Thiện Hiền", bank: null, account: null, accountName: null };
    expect(debtMessage(input)).not.toContain("Chuyển khoản");
    expect(debtMessage({ ...input, bank: "Vietcombank", account: "0123456789", accountName: "NGUYEN VAN A" })).toContain("Chuyển khoản: Vietcombank, số 0123456789, NGUYEN VAN A.");
  });
});

describe("tình trạng tồn", () => {
  it("âm, thiếu, đủ và số cần làm thêm", () => {
    expect([stockStatus({ quantity: -2, minimum: 0 }), shortage({ quantity: -2, minimum: 0 })]).toEqual(["am", 2]);
    expect([stockStatus({ quantity: 8, minimum: 20 }), shortage({ quantity: 8, minimum: 20 })]).toEqual(["thieu", 12]);
    expect([stockStatus({ quantity: 20, minimum: 20 }), shortage({ quantity: 20, minimum: 20 })]).toEqual(["du", 0]);
    expect([stockStatus({ quantity: 0, minimum: 0 }), shortage({ quantity: 0, minimum: 0 })]).toEqual(["du", 0]);
  });
});
