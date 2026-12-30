// Tiêu đề, mô tả, canonical và thẻ xem trước khi dán link vào Zalo, Facebook của một trang công khai.
// Trang nào cũng phải gọi: openGraph khai ở trang thay cả khối của layout chứ không gộp, thiếu ở trang là mất hẳn.
import type { Metadata } from "next";
import { site } from "./site.config";

/** Dựng bằng `pnpm share:image`. Nền đặc: ảnh nền trong bị ứng dụng nhắn tin đổ nền đen. */
const SHARE_IMAGE = { url: "/brand/chia-se.png", width: 1200, height: 630, alt: `Xưởng ${site.name}, pano, bản lề, tôn, mâm cầu thang giá sỉ` };

interface SharePage {
  title: string;
  description: string;
  path: string;
  /** Ảnh riêng của trang (ảnh sản phẩm); không có thì dùng ảnh chung. */
  image?: { src: string; alt: string };
}

export function shareMeta({ title, description, path, image }: SharePage): Metadata {
  // Thẻ xem trước không có đuôi "| Thiện Hiền" của layout: tự ghép, để link "Liên hệ", "Pano" còn biết của xưởng nào
  const cardTitle = title.includes(site.name) ? title : `${title} | ${site.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: site.name,
      title: cardTitle,
      description,
      url: path,
      images: [image ? { url: image.src, alt: image.alt } : SHARE_IMAGE],
    },
  };
}

const MAX_DESCRIPTION = 160;

/** Mô tả lấy từ chữ có sẵn trên trang: nối các đoạn, giữ trọn câu, dừng trước khi quá 160 ký tự. */
export function leadText(parts: string[]): string {
  const text = parts.map((part) => (/[.!?]$/.test(part) ? part : `${part}.`)).join(" ");
  const [first = "", ...rest] = text.split(/(?<=[.!?])\s+/);
  let lead = first;
  for (const sentence of rest) {
    if (lead.length + 1 + sentence.length > MAX_DESCRIPTION) break;
    lead += ` ${sentence}`;
  }
  return lead;
}
