"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { LogoMark } from "catalogue/LogoMark";
import { Icon, type IconName } from "@/components/ui/Icon";
import { BRAND } from "@/lib/brand";

const GROUPS: { title: string; links: { href: string; label: string; icon: IconName }[] }[] = [
  {
    title: "Xưởng",
    links: [
      { href: "/", label: "Tổng quan", icon: "layout-dashboard" },
      { href: "/ban-hang", label: "Bán hàng", icon: "shopping-cart" },
      { href: "/don-hang", label: "Đơn hàng", icon: "receipt-text" },
      { href: "/khach-hang", label: "Khách hàng", icon: "users" },
      { href: "/cong-no", label: "Công nợ", icon: "wallet" },
      { href: "/kho", label: "Kho", icon: "warehouse" },
      { href: "/hoa-don", label: "Hoá đơn", icon: "file-text" },
      { href: "/chi-tieu", label: "Chi tiêu", icon: "banknote" },
      { href: "/tong-ket", label: "Tổng kết tháng", icon: "chart-column" },
    ],
  },
  {
    title: "Trang khách",
    links: [
      { href: "/san-pham", label: "Sản phẩm", icon: "package" },
      { href: "/danh-muc", label: "Danh mục", icon: "folder-tree" },
      { href: "/chinh-sach", label: "Chính sách", icon: "scroll-text" },
      { href: "/xuong", label: "Thông tin xưởng", icon: "store" },
    ],
  },
  {
    title: "Người dùng",
    links: [
      { href: "/tai-khoan", label: "Tài khoản", icon: "user-cog" },
      { href: "/nhat-ky", label: "Nhật ký", icon: "history" },
    ],
  },
];

/**
 * Khung của trang quản lý: đầu trang navy, menu trắng bên trái từ 1024px, dưới đó menu mở ra từ đầu trang.
 * links (xem trang khách, đăng xuất) nằm ở đầu trang trên máy tính, cuối menu trên điện thoại.
 */
export function AdminShell({ links, children }: { links: ReactNode; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <div className="min-h-dvh bg-surface text-sale print:min-h-0 print:bg-ground">
      <header className="flex h-16 items-center justify-between gap-4 bg-brand-navy px-4 text-on-ink lg:head-bar lg:px-6 print:hidden">
        <Link href="/" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3">
          <LogoMark tone="dark" className="size-10" />
          <span className="flex flex-col">
            <span className="font-bold">{BRAND}</span>
            <span className="text-label">Trang quản lý</span>
          </span>
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="menu-quan-ly"
          onClick={() => setOpen(!open)}
          className="flex min-h-12 items-center gap-2 rounded-input border border-on-ink px-4 font-semibold lg:hidden"
        >
          <Icon name={open ? "x" : "menu"} className="size-5" />
          {open ? "Đóng menu" : "Mở menu"}
        </button>
        <div className="hidden items-center gap-6 lg:flex">{links}</div>
      </header>
      <div className="lg:flex">
        <div id="menu-quan-ly" className={cn("border-line bg-ground px-3 py-4 lg:side-rail lg:block lg:w-64 lg:shrink-0 lg:border-r print:hidden", !open && "hidden")}>
          <nav aria-label="Khu quản trị" className="flex flex-col gap-4">
            {GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-3 pb-1 text-body font-semibold text-ink-muted">{group.title}</p>
                <ul>
                  {group.links.map(({ href, label, icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setOpen(false)}
                        aria-current={active(href) ? "page" : undefined}
                        className={cn("flex min-h-11 items-center gap-3 rounded-input px-3", active(href) ? "bg-brand-red font-semibold text-on-ink" : "hover:bg-surface")}
                      >
                        <Icon name={icon} />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="mt-4 border-t border-line px-3 pt-2 lg:hidden">{links}</div>
        </div>
        <main id="noi-dung" className="min-w-0 grow">
          {children}
        </main>
      </div>
    </div>
  );
}
