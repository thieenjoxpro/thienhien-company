"use client";

import "./globals.css";
import { BrokenPage } from "@/components/admin/BrokenPage";

/** Khung gốc hỏng: Next bỏ cả layout nên trang này tự dựng html và body. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="vi">
      <body className="bg-surface text-ink">
        <title>Trang này chưa mở được</title>
        <main id="noi-dung" className="flex min-h-dvh flex-col justify-center px-4 py-8 text-sale">
          <BrokenPage {...props} />
        </main>
      </body>
    </html>
  );
}
