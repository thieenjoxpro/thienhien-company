"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { LogoMark } from "catalogue/LogoMark";
import { Icon } from "@/components/ui/Icon";
import { BRAND } from "@/lib/brand";
import { AdminNav } from "./AdminNav";
import { TypeSwitch, TypeToggle } from "./TypeSwitch";

/**
 * Khung của trang quản lý: đầu trang navy, menu trắng bên trái từ 1024px, dưới đó menu mở ra từ đầu trang.
 * large: máy đang bật chữ lớn. links (xem trang khách, đăng xuất) nằm ở đầu trang trên máy tính, cuối menu trên điện thoại.
 */
export function AdminShell({ large, links, children }: { large: boolean; links: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("min-h-dvh bg-surface text-sale print:min-h-0 print:bg-ground", large && "large-type")}>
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
        <div className="hidden items-center gap-6 lg:flex">
          <TypeToggle large={large} />
          {links}
        </div>
      </header>
      <div className="lg:flex">
        <div id="menu-quan-ly" className={cn("border-line bg-ground px-3 py-4 lg:side-rail lg:block lg:w-64 lg:shrink-0 lg:border-r print:hidden", !open && "hidden")}>
          <TypeSwitch large={large} className="mb-4 border-b border-line px-3 pb-4 lg:hidden" />
          <AdminNav large={large} onPick={() => setOpen(false)} />
          <div className="mt-4 border-t border-line px-3 pt-2 lg:hidden">{links}</div>
        </div>
        <main id="noi-dung" className="min-w-0 grow">
          {children}
        </main>
      </div>
    </div>
  );
}
