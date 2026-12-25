import type { ShowcaseSet } from "catalogue/showcase-schema";
import { describe, expect, it } from "vitest";
import { replaceSku, showcaseFromForm } from "../../src/lib/admin/showcase-form";

const known = ["TH-PN01", "TH-PN02", "TH-BL03"];
const set = (over: Partial<ShowcaseSet> = {}): ShowcaseSet => ({ slug: "cong-hai-canh", title: "Cổng hai cánh", note: "", skus: ["TH-PN01"], ...over });

describe("form bộ trưng bày", () => {
  it("địa chỉ lấy từ tên, trùng thì thêm số; sửa tên thì địa chỉ cũ giữ nguyên", () => {
    const values = { title: " Cổng hai cánh ", note: "", skus: "TH-PN02,TH-PN01" };
    expect(showcaseFromForm(values, [set()], known, null)).toEqual({ ok: true, data: { slug: "cong-hai-canh-2", title: "Cổng hai cánh", note: "", skus: ["TH-PN02", "TH-PN01"] } });
    expect(showcaseFromForm({ ...values, title: "Tên khác" }, [set()], known, "cong-hai-canh")).toMatchObject({ ok: true, data: { slug: "cong-hai-canh", title: "Tên khác" } });
  });

  it("bỏ mã lạ và mã lặp; không còn mẫu nào, tên quá ngắn thì báo lỗi đúng ô", () => {
    expect(showcaseFromForm({ title: "Bộ một", skus: "TH-BL03,TH-XX99,TH-BL03" }, [], known, null)).toMatchObject({ data: { skus: ["TH-BL03"] } });
    const bad = showcaseFromForm({ title: "B", skus: "TH-XX99" }, [], known, null);
    expect(bad).toEqual({ ok: false, errors: { title: "Tên bộ dài từ 2 đến 60 ký tự.", skus: "Chọn ít nhất một mẫu." } });
  });

  it("đổi mã, xoá sản phẩm thì các bộ đi theo; không liên quan thì trả đúng mảng cũ", () => {
    const sets = [set({ skus: ["TH-PN01", "TH-BL03"] }), set({ slug: "b", skus: ["TH-BL03"] })];
    expect(replaceSku(sets, "TH-BL03", "TH-BL33").map((s) => s.skus)).toEqual([["TH-PN01", "TH-BL33"], ["TH-BL33"]]);
    expect(replaceSku(sets, "TH-BL03", null).map((s) => s.skus)).toEqual([["TH-PN01"], []]);
    expect(replaceSku(sets, "TH-PN02", null)).toBe(sets);
  });
});
