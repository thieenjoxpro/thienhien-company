import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** h1 của trang phụ (design 3): condensed viết hoa, vạch vàng 56×4 bên dưới. `tight`: nội dung sát tiêu đề, cho trang cần hàng hiện ngay màn hình đầu. */
export function PageTitle({ children, tight = false }: { children: ReactNode; tight?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-2", tight ? "mb-4" : "mb-8 lg:mb-10")}>
      <h1 className="font-display text-h1 text-balance uppercase">{children}</h1>
      <span aria-hidden className="block h-1 w-14 bg-accent" />
    </div>
  );
}
