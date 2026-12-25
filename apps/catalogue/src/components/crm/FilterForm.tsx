import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export const filterBox = "h-12 w-full rounded-btn border-2 border-ink-muted bg-ground px-3 text-sale";

export function FilterField({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 sm:grow sm:basis-48">
      <label htmlFor={id} className="mb-2 block font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

/** Bộ lọc gửi bằng GET: địa chỉ trang giữ bộ lọc, tải lại hay gửi cho người khác vẫn đúng. */
export function FilterForm({ children }: { children: ReactNode }) {
  return (
    <form className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
      {children}
      <Button variant="outline" size="sale" type="submit">
        Lọc danh sách
      </Button>
    </form>
  );
}
