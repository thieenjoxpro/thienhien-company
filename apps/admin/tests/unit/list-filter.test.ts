import { describe, expect, it } from "vitest";
import { customerFilterFrom, debtTabFrom, filterCustomers, filterDebtors, withFilter } from "../../src/lib/sales/list-filter";

const person = (name: string, over = {}) => ({ name, phone: "0900 000 001", company: null, area: null as string | null, kind: "si", walkIn: false, debt: 0, ...over });

describe("bộ lọc dùng chung cho trang và file Excel", () => {
  const people = [person("Khách lẻ", { kind: "le", walkIn: true }), person("Thợ Bình", { kind: "le", area: "Bình Tân" }), person("Đại lý An", { area: "Bình Tân", debt: 500 }), person("Đại lý Yên")];
  const names = (query: string) => filterCustomers(people, customerFilterFrom(Object.fromEntries(new URLSearchParams(query)))).map((p) => p.name);

  it("khách: chữ tìm không dấu, loại, khu vực; vãng lai không tính là khách lẻ", () => {
    expect(names("")).toHaveLength(4);
    expect(names("loai=le")).toEqual(["Thợ Bình"]);
    expect(names("loai=no")).toEqual(["Đại lý An"]);
    expect(names("q=dai+ly&khu=B%C3%ACnh+T%C3%A2n")).toEqual(["Đại lý An"]);
  });

  it("công nợ: theo tuổi nợ và ngày hẹn; mục lạ thì về tất cả", () => {
    const debtor = (fresh: number, late: number, old: number, remindOn: string | null = null) => ({ fresh, late, old, oldestDays: 0, remindOn });
    const debtors = [debtor(1, 0, 0, "2026-12-31"), debtor(0, 1, 0), debtor(0, 0, 1)];
    expect(["", "30", "60", "hen"].map((tab) => filterDebtors(debtors, tab).length)).toEqual([3, 2, 1, 1]);
    expect([debtTabFrom({ loc: "60" }), debtTabFrom({ loc: "bay" }), debtTabFrom({})]).toEqual(["60", "", ""]);
  });

  it("đường dẫn bỏ ô trống", () => {
    expect(withFilter("/cong-no", { loc: "" })).toBe("/cong-no");
    expect(withFilter("/khach-hang", { q: "an", loai: "" })).toBe("/khach-hang?q=an");
  });
});
