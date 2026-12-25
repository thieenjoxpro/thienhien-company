"use client";

import { cn } from "catalogue/cn";
import { Icon } from "@/components/ui/Icon";
import { MAX_TABS, type SaleBook } from "@/lib/sales/sale-book";

interface Props {
  book: SaleBook;
  /** Đang lưu một đơn thì chưa cho sang đơn khác. */
  locked: boolean;
  onSwitch: (id: number) => void;
  onOpen: () => void;
}

const TAB = "flex min-h-12 items-center gap-2 rounded-input border px-3 font-semibold whitespace-nowrap disabled:opacity-60";

/** Các đơn đang mở: khách này chưa xong thì mở đơn khác bán trước. Trên nền navy, đơn đang mở là ô trắng. */
export function SaleTabs({ book, locked, onSwitch, onOpen }: Props) {
  return (
    <div role="group" aria-label="Các đơn đang mở" className="flex flex-wrap gap-2">
      {book.tabs.map(({ id }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === book.active}
          disabled={locked}
          onClick={() => onSwitch(id)}
          className={cn(TAB, id === book.active ? "border-ground bg-ground text-brand-navy" : "border-on-ink hover:bg-booked")}
        >
          Đơn {id}
        </button>
      ))}
      {book.tabs.length < MAX_TABS ? (
        <button type="button" disabled={locked} onClick={onOpen} className={cn(TAB, "border-on-ink hover:bg-booked")}>
          <Icon name="plus" className="size-5 max-sm:hidden" />
          Thêm đơn
        </button>
      ) : null}
    </div>
  );
}
