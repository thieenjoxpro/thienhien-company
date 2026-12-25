import type { ReactNode } from "react";
import { cn } from "catalogue/cn";

interface Props {
  id: string;
  title: string;
  /** Tiêu đề chỉ hiện trên điện thoại; máy tính thì khối tự nói rõ nó là gì. */
  quiet?: boolean;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Một phần của cột phải màn bán hàng: điện thoại là một thẻ riêng, máy tính nằm liền nhau trong cùng một thẻ. */
export function CounterPart({ id, title, quiet = false, aside, className, children }: Props) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-3 max-lg:rounded-card max-lg:bg-ground max-lg:p-4 max-lg:lift-card", className)}>
      <div className={cn("flex flex-wrap items-baseline justify-between gap-x-4", quiet && "lg:sr-only")}>
        <h2 id={id} className="text-heading">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
