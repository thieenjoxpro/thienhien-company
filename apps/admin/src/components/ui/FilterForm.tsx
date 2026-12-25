import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Button } from "./Button";

export const filterBox = "h-field w-full min-w-0 rounded-input border border-ink-subtle bg-ground px-3 text-field";

/** wide: chiếm cả hàng trên điện thoại (ô tìm); các ô còn lại hai ô một hàng. */
export function FilterField({ id, label, wide = false, children }: { id: string; label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 sm:grow sm:basis-40", wide && "col-span-2 sm:basis-64")}>
      <label htmlFor={id} className="mb-1 block text-meta font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

/** Bộ lọc gửi bằng GET: địa chỉ trang giữ bộ lọc, tải lại hay gửi cho người khác vẫn đúng. reset: có khi đang lọc. */
export function FilterForm({ reset, children }: { reset?: string | false; children: ReactNode }) {
  return (
    <form className="grid grid-cols-2 gap-4 rounded-card bg-ground p-4 lift-card sm:flex sm:flex-wrap sm:items-end">
      {children}
      <div className="action-row col-span-2">
        <Button variant="secondary" type="submit">
          Lọc danh sách
        </Button>
        {reset ? (
          <Button variant="secondary" icon="x" asChild>
            <Link href={reset}>Bỏ lọc</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
