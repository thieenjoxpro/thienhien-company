import { describe, expect, it } from "vitest";
import { customerFilterFrom, debtFilterFrom, debtsBack, filterCustomers, filterDebtors, fromDebts, withFilter } from "../../src/lib/sales/list-filter";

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

  it("công nợ: tuổi nợ, ngày hẹn, tên hoặc số điện thoại; mục lạ thì về tất cả", () => {
    const debtor = (name: string, phone: string, [fresh, late, old]: [number, number, number], remindOn: string | null = null) => ({ customer: person(name, { phone }), fresh, late, old, oldestDays: 0, remindOn });
    const debtors = [debtor("Thợ Bình", "0900 000 001", [1, 0, 0], "2026-12-31"), debtor("Đại lý An", "0900 000 002", [0, 1, 0]), debtor("Đại lý Yên", "0900 000 003", [0, 0, 1])];
    const found = (query: string) => filterDebtors(debtors, debtFilterFrom(Object.fromEntries(new URLSearchParams(query)))).map((d) => d.customer.name);
    expect(["", "loc=30", "loc=60", "loc=hen", "loc=bay"].map((query) => found(query).length)).toEqual([3, 2, 1, 1, 3]);
    expect(found("q=dai+ly")).toEqual(["Đại lý An", "Đại lý Yên"]);
    expect(found("q=dai+ly&loc=60")).toEqual(["Đại lý Yên"]);
    expect(found("q=000.001")).toEqual(["Thợ Bình"]);
  });

  it("mở khách từ Công nợ rồi quay lại: về đúng bộ lọc; địa chỉ lạ thì bỏ qua", () => {
    const back = (href: string) => debtsBack(new URL(href, "http://may").searchParams.get("tu") ?? undefined);
    expect(back(fromDebts(7, { q: "an phú", loc: "60", dong: "100" }))).toBe("/cong-no?q=an+ph%C3%BA&loc=60&dong=100");
    expect(back(fromDebts(7, { q: "", loc: "" }))).toBe("/cong-no");
    expect(["https://lua-dao.vn/cong-no", "//lua-dao.vn", "/tai-khoan", "", undefined].map(debtsBack)).toEqual([null, null, null, null, null]);
    expect(debtsBack("/cong-no?loc=bay&dong=abc&khac=1")).toBe("/cong-no");
  });

  it("đường dẫn bỏ ô trống", () => {
    expect(withFilter("/cong-no", { loc: "" })).toBe("/cong-no");
    expect(withFilter("/khach-hang", { q: "an", loai: "" })).toBe("/khach-hang?q=an");
  });
});
