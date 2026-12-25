import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { fontVariables } from "catalogue/fonts";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: { default: `Quản lý ${BRAND}`, template: `%s | Quản lý ${BRAND}` },
  robots: { index: false, follow: false },
};

// Khung có menu nằm ở (quan-ly)/layout.tsx; trang đăng nhập và phiếu in (phieu/[id]) để trơn
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={fontVariables}>
      <body className="bg-ground font-sans text-body text-ink">{children}</body>
    </html>
  );
}
