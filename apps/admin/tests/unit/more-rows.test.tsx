import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MoreRows } from "../../src/components/ui/MoreRows";
import { moreHref, rowsFrom } from "../../src/lib/admin/more";

describe("danh sách dài hiện dần", () => {
  it("số dòng đọc từ địa chỉ trang, gõ bậy thì về đoạn đầu, quá lớn thì chặn", () => {
    expect([undefined, "", "abc", "-5", "10", ["100"]].map((v) => rowsFrom(v))).toEqual([50, 50, 50, 50, 50, 50]);
    expect([rowsFrom("150"), rowsFrom("150.7"), rowsFrom("999999")]).toEqual([150, 150, 2000]);
  });

  it("link hiện thêm giữ bộ lọc, bỏ ô trống; hiện hết hoặc quá nhiều thì không còn link", () => {
    expect(moreHref("/don-hang", { q: "an phú", from: "" }, "dong", 50, 120)).toBe("/don-hang?q=an+ph%C3%BA&dong=100");
    expect(moreHref("/don-hang", {}, "dong", 120, 120)).toBeNull();
    expect(moreHref("/don-hang", {}, "dong", 2000, 9000)).toBeNull();
  });

  it("nói rõ đang hiện bao nhiêu trên tổng số; hiện hết rồi thì không vẽ gì", () => {
    const html = renderToStaticMarkup(<MoreRows path="/don-hang" shown={50} total={1520} unit="đơn" />);
    expect(html).toContain("Đang hiện 50 trong 1.520 đơn.");
    expect(html).toContain("Hiện thêm 50 đơn");
    expect(renderToStaticMarkup(<MoreRows path="/don-hang" shown={100} total={120} unit="đơn" />)).toContain("Hiện thêm 20 đơn");
    expect(renderToStaticMarkup(<MoreRows path="/don-hang" shown={2000} total={2100} unit="đơn" />)).toContain("Lọc bớt để xem phần còn lại.");
    expect(renderToStaticMarkup(<MoreRows path="/don-hang" shown={7} total={7} unit="đơn" />)).toBe("");
  });
});
