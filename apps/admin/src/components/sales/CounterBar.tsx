"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cn } from "catalogue/cn";
import { LogoMark } from "catalogue/LogoMark";
import { AdminNav } from "@/components/admin/AdminNav";
import { TypeSwitch } from "@/components/admin/TypeSwitch";
import { Icon } from "@/components/ui/Icon";
import { BRAND } from "@/lib/brand";

interface Props {
  large: boolean;
  search: ReactNode;
  tabs: ReactNode;
  /** Xem trang khách, đăng xuất: nằm cuối menu. */
  links: ReactNode;
}

/** Đầu màn bán hàng: menu gọn lại thành một nút, chỗ còn lại cho ô tìm hàng và các đơn đang mở. */
export function CounterBar({ large, search, tabs, links }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="flex flex-wrap items-center gap-x-4 bg-brand-navy px-4 text-on-ink counter-bar lg:head-bar lg:h-16 lg:flex-nowrap">
        <div className="flex h-16 grow items-center gap-3 lg:grow-0">
          <Link href="/" aria-label={`${BRAND}, về trang Tổng quan`} className="flex size-11 items-center justify-center">
            <LogoMark tone="dark" className="size-10" />
          </Link>
          <h1 className="font-bold">Bán hàng</h1>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="menu-quan-ly"
          onClick={() => setOpen(!open)}
          className="flex min-h-12 shrink-0 items-center gap-2 rounded-input border border-on-ink px-4 font-semibold hover:bg-booked"
        >
          <Icon name={open ? "x" : "menu"} className="size-5" />
          {open ? "Đóng menu" : "Mở menu"}
        </button>
        <div className="order-last w-full py-3 lg:order-none lg:w-auto lg:min-w-0 lg:grow lg:py-0">{search}</div>
        <div className="w-full lg:w-auto lg:shrink-0">{tabs}</div>
      </header>
      <div id="menu-quan-ly" className={cn("border-line bg-ground px-3 py-4 lg:w-64 lg:border-r lg:counter-menu", !open && "hidden")}>
        <TypeSwitch large={large} className="mb-4 border-b border-line px-3 pb-4" />
        <AdminNav large={large} />
        <div className="mt-4 border-t border-line px-3 pt-2">{links}</div>
      </div>
    </>
  );
}
