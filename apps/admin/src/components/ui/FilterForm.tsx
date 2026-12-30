import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Button } from "./Button";

export const filterBox = "h-field w-full min-w-0 rounded-input border border-ink-subtle bg-ground px-3 text-field";

/** wide: ô tìm, chiếm cả hàng trên điện thoại. Trang chỉ có một ô thì để thường, nút sẽ đứng cùng hàng với ô khi vừa chỗ. */
export function FilterField({ id, label, wide = false, children }: { id: string; label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn("min-w-0", wide ? "w-full sm:w-auto sm:grow sm:basis-56" : "max-sm:filter-field sm:grow sm:basis-40")}>
      <label htmlFor={id} className="mb-1 block text-meta font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

interface Props {
  /** Có khi đang lọc: địa chỉ trang không lọc. */
  reset?: string | false;
  /** Chữ trên hai nút, cho trang chọn ngày, chọn tháng. */
  submitLabel?: string;
  resetLabel?: string;
  /** Các ô ít dùng: điện thoại giấu sau nút "Lọc thêm", từ 640px luôn hiện. */
  more?: ReactNode;
  /** Đang lọc bằng một ô trong `more`: mở sẵn, không thì người xem không biết vì sao danh sách ngắn đi. */
  moreOpen?: boolean;
  /** Ô tìm và các ô luôn hiện. */
  children: ReactNode;
}

/** Bộ lọc gửi bằng GET: địa chỉ trang giữ bộ lọc, tải lại hay gửi cho người khác vẫn đúng. Tắt JS vẫn dùng được. */
export function FilterForm({ reset, submitLabel, resetLabel = "Bỏ lọc", more, moreOpen = false, children }: Props) {
  return (
    <form className="flex flex-wrap items-end gap-x-2 gap-y-4 rounded-card bg-ground p-4 lift-card sm:gap-x-4">
      {children}
      {more ? (
        <details open={moreOpen} className="filter-more">
          <Button variant="secondary" fit className="grow" asChild>
            <summary>Lọc thêm</summary>
          </Button>
          <div>{more}</div>
        </details>
      ) : null}
      <div className="action-row max-sm:contents">
        <Button variant="secondary" type="submit">
          {submitLabel ?? (
            // Điện thoại: đứng cạnh ô tìm, hoặc chung hàng với Lọc thêm và Bỏ lọc, thì rút chữ cho vừa chỗ
            <span>
              Lọc<span className={reset || !more ? "max-sm:sr-only" : undefined}> danh sách</span>
            </span>
          )}
        </Button>
        {reset ? (
          <Button variant="secondary" className="max-sm:order-2" asChild>
            <Link href={reset}>{resetLabel}</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
