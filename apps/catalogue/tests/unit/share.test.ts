import { describe, expect, it } from "vitest";
import { leadText, shareMeta } from "../../src/lib/share";

describe("leadText", () => {
  it("nối các đoạn thành câu, thêm dấu chấm cho dòng danh sách", () => {
    expect(leadText(["Xưởng giao trong nội thành.", "Đơn sỉ: hẹn ngày khi báo giá", "Đơn lẻ: khách lấy tại xưởng"])).toBe("Xưởng giao trong nội thành. Đơn sỉ: hẹn ngày khi báo giá. Đơn lẻ: khách lấy tại xưởng.");
  });

  it("dừng trước khi quá 160 ký tự, không cắt giữa câu; câu đầu dài thì vẫn giữ trọn", () => {
    const sentence = `${"chữ ".repeat(24)}hết.`; // 100 ký tự
    expect(leadText([sentence, sentence])).toBe(sentence);
    const long = `${"chữ ".repeat(50)}hết.`;
    expect(leadText([`${long} Câu sau.`])).toBe(long);
    expect(leadText([])).toBe("");
  });

  it("dấu chấm trong TP.HCM và số đo không bị coi là hết câu", () => {
    expect(leadText(["Xưởng ở Bình Tân, TP.HCM", "Mở cửa 7:30 đến 17:00"])).toBe("Xưởng ở Bình Tân, TP.HCM. Mở cửa 7:30 đến 17:00.");
  });
});

describe("shareMeta", () => {
  const page = { title: "Pano", description: "Pano cửa sắt dập.", path: "/danh-muc/pano" };

  it("đủ thẻ og và canonical; không có ảnh riêng thì dùng ảnh chung kèm kích thước", () => {
    expect(shareMeta(page)).toEqual({
      title: "Pano",
      description: "Pano cửa sắt dập.",
      alternates: { canonical: "/danh-muc/pano" },
      openGraph: {
        type: "website",
        locale: "vi_VN",
        siteName: "Thiện Hiền",
        title: "Pano | Thiện Hiền",
        description: "Pano cửa sắt dập.",
        url: "/danh-muc/pano",
        images: [expect.objectContaining({ url: "/brand/chia-se.png", width: 1200, height: 630 })],
      },
    });
  });

  it("tiêu đề đã có tên xưởng thì không ghép lần nữa", () => {
    expect(shareMeta({ ...page, title: "Xưởng Thiện Hiền ở Bình Tân" }).openGraph?.title).toBe("Xưởng Thiện Hiền ở Bình Tân");
  });

  it("trang sản phẩm dùng ảnh gốc của sản phẩm", () => {
    expect(shareMeta({ ...page, image: { src: "/products/TH-PN01-1.webp", alt: "Pano dập ô vuông" } }).openGraph?.images).toEqual([{ url: "/products/TH-PN01-1.webp", alt: "Pano dập ô vuông" }]);
  });
});
