"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { LogoMark } from "catalogue/LogoMark";
import { BRAND } from "@/lib/brand";

const GROUPS = [
  {
    title: "Xưởng",
    links: [
      { href: "/", label: "Tổng quan" },
      { href: "/ban-hang", label: "Bán hàng" },
      { href: "/don-hang", label: "Đơn hàng" },
      { href: "/khach-hang", label: "Khách hàng" },
      { href: "/cong-no", label: "Công nợ" },
      { href: "/kho", label: "Kho" },
      { href: "/hoa-don", label: "Hoá đơn" },
      { href: "/chi-tieu", label: "Chi tiêu" },
      { href: "/tong-ket", label: "Tổng kết tháng" },
    ],
  },
  {
    title: "Trang khách",
    links: [
      { href: "/san-pham", label: "Sản phẩm" },
      { href: "/danh-muc", label: "Danh mục" },
      { href: "/chinh-sach", label: "Chính sách" },
      { href: "/xuong", label: "Thông tin xưởng" },
    ],
  },
  {
    title: "Người dùng",
    links: [
      { href: "/tai-khoan", label: "Tài khoản" },
      { href: "/nhat-ky", label: "Nhật ký" },
    ],
  },
];

/** Menu của trang quản lý: cột trái từ 1024px, dưới đó là thanh trên cùng với nút mở menu. children nằm cuối menu. */
export function AdminNav({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <header className="lg:side-rail border-b border-line bg-surface lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0 print:hidden">
      <div className="flex items-center justify-between px-4 py-3 lg:py-6">
        <Link href="/" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3">
          <LogoMark className="size-10" />
          <span className="flex flex-col">
            <span className="text-lead font-bold">{BRAND}</span>
            <span className="text-label text-ink-muted">Trang quản lý</span>
          </span>
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="menu-quan-ly"
          onClick={() => setOpen(!open)}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-btn border-2 border-ink px-4 font-bold lg:hidden"
        >
          {open ? "Đóng menu" : "Mở menu"}
        </button>
      </div>
      <div id="menu-quan-ly" className={cn("px-4 pb-6 lg:block", !open && "hidden")}>
        <nav aria-label="Khu quản trị">
          {GROUPS.map((group) => (
            <div key={group.title} className="mb-6">
              <p className="mb-1 px-3 text-label text-ink-muted">{group.title}</p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active(link.href) ? "page" : undefined}
                      className={cn("flex min-h-11 items-center rounded-btn px-3 text-sale", active(link.href) ? "bg-ink font-semibold text-on-ink" : "hover:bg-line")}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-line px-3 pt-4">{children}</div>
      </div>
    </header>
  );
}
