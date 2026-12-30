import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VisitWorkshop } from "../../src/components/home/VisitWorkshop";
import { MobileNav } from "../../src/components/layout/MobileNav";
import { site as fixture } from "../fixtures/site.config";

type Facts = { -readonly [K in keyof typeof fixture]: (typeof fixture)[K] };
const none: Facts["photos"] = { warehouse: null, workshop: null, storefront: null };
const state = vi.hoisted(() => ({ site: {} as Record<string, unknown> }));

vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }));
vi.mock("@/lib/site.config", () => ({ site: new Proxy({}, { get: (_, key: string) => state.site[key] }) }));

const render = (change: Partial<Facts> = {}) => {
  state.site = { ...fixture, ...change };
  return renderToStaticMarkup(<VisitWorkshop />);
};
/** Nút chỉ đường đứng trước danh sách người nghe máy: nó nằm ở cột địa chỉ, danh sách nằm cột sau. */
const directionsFirst = (html: string) => html.indexOf("Chỉ đường tới xưởng") < html.indexOf("<ul");

describe("Khối Ghé xưởng", () => {
  beforeEach(() => {
    state.site = { ...fixture };
  });

  it("có ảnh: ảnh một cột, địa chỉ và người nghe máy một cột", () => {
    const html = render();
    expect(html.match(/<img /g)).toHaveLength(3);
    expect(directionsFirst(html)).toBe(false);
    expect(html).toContain("lg:grid-cols-2");
  });

  it("chỉ một ảnh, ở ô nào cũng vậy: ảnh đứng một mình, không nằm trong lưới hai ô để trống một nửa", () => {
    for (const slot of ["storefront", "workshop", "warehouse"] as const) {
      const html = render({ photos: { ...none, [slot]: { src: "/workshop/mot-anh.jpg", alt: "Mặt tiền xưởng" } } });
      expect(html.match(/<img /g), slot).toHaveLength(1);
      expect(html, slot).toContain("aspect-4/5");
      expect(html, slot).not.toContain("grid grid-cols-2 gap-3");
    }
    const two = render({ photos: { ...none, workshop: { src: "/a.jpg", alt: "Máy dập" }, warehouse: { src: "/b.jpg", alt: "Kho hàng" } } });
    expect(two.match(/<img /g)).toHaveLength(2);
    expect(two).toContain("grid grid-cols-2 gap-3");
  });

  it("chưa có ảnh nào: vẫn đủ hai cột, người nghe máy sang cột riêng, chỉ đường nằm cùng địa chỉ", () => {
    const html = render({ photos: none });
    expect(html).not.toContain("<img ");
    expect(directionsFirst(html)).toBe(true);
    expect(html).toContain("lg:grid-cols-2");
    for (const fact of ["12 đường số 7, Bình Tân, TP.HCM", "7:00 đến 17:30", "0900 000 000", "0900 000 001"]) expect(html).toContain(fact);
  });

  it("chưa có ảnh lẫn người nghe máy: một cột, không để nửa trang trống", () => {
    const html = render({ photos: none, contacts: [] });
    expect(html).not.toContain("lg:grid-cols-2");
    expect(html).not.toContain('m-reveal"></div>'); // cột người nghe máy rỗng vẫn chiếm một khoảng gap
  });

  it("chưa có địa chỉ lẫn quận thì bỏ cả khối", () => {
    expect(render({ street: null, district: null })).toBe("");
  });
});

describe("Menu điện thoại", () => {
  const nav = (hasAbout: boolean) => renderToStaticMarkup(<MobileNav groups={[]} phone={null} zaloWholesale={null} hasAbout={hasAbout} />);

  it("trang giới thiệu chưa có chữ lẫn ảnh thì không có link tới đó", () => {
    expect(nav(true)).toContain('href="/gioi-thieu"');
    expect(nav(false)).not.toContain("/gioi-thieu");
  });
});
