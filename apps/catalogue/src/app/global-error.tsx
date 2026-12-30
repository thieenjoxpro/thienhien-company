"use client";

import "./globals.css";
import { useState } from "react";

/**
 * Hỏng cả khung site: file này thay luôn layout gốc nên tự khai <html> và tiêu đề trang. Mọi trang đều phải tải nó từ
 * lượt đầu, nên dùng chữ của máy và nút viết tay: kéo font, Button vào là vượt trần JS của lighthouserc.json.
 * Số gọi lấy từ link còn trên trang ngay trước khi bị thay; số trong site.config chỉ là số lúc build.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const [tel] = useState(() => (typeof document === "undefined" ? null : document.querySelector<HTMLAnchorElement>('a[href^="tel:"]')?.href));
  return (
    <html lang="vi">
      <body className="bg-ground p-4 font-sans text-body text-ink lg:p-8">
        <title>Trang này chưa mở được</title>
        <h1 className="mb-4 text-h2 font-bold">Trang này chưa mở được</h1>
        <p className="mb-6">Kiểm tra mạng rồi tải lại trang. Danh sách hỏi giá đã chọn vẫn còn trên máy.</p>
        <button type="button" onClick={retry} className="h-13 rounded-btn bg-ink px-6 font-bold text-on-ink">
          Tải lại trang
        </button>
        {tel ? (
          <a href={tel} className="ml-6 inline-flex min-h-11 items-center underline underline-offset-4">
            Gọi xưởng
          </a>
        ) : null}
      </body>
    </html>
  );
}
