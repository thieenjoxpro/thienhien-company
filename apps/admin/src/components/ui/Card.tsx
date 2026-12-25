import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "catalogue/cn";

/** Thẻ trắng trên nền xám: mọi nội dung của trang nằm trong thẻ. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-card bg-ground p-4 lift-card lg:p-5", className)} {...rest} />;
}

interface SectionProps {
  /** Dùng làm #muc trên địa chỉ và để nối tiêu đề với khối. */
  id: string;
  title: ReactNode;
  note?: ReactNode;
  /** Nút hoặc bộ lọc cùng hàng với tiêu đề. */
  aside?: ReactNode;
  /** Bọc cả tiêu đề và nội dung trong một thẻ. Tắt khi nội dung đã là danh sách (List tự là thẻ). */
  card?: boolean;
  className?: string;
  children: ReactNode;
}

/** Một khối có tiêu đề trong trang. */
export function Section({ id, title, note, aside, card = false, className, children }: SectionProps) {
  const body = (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id={id} className="text-heading">
            {title}
          </h2>
          {note ? <p className="mt-1 max-w-prose text-meta text-ink-muted">{note}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </>
  );
  return (
    <section aria-labelledby={id} className={cn("min-w-0", !card && "flex flex-col gap-4", className)}>
      {card ? <Card className="flex h-full flex-col gap-4">{body}</Card> : body}
    </section>
  );
}

/** Việc khó lấy lại (huỷ, xoá, tắt): một khối riêng ở cuối trang, nói rõ hậu quả trước nút. */
export function DangerZone({ id, title, note, children }: { id: string; title: string; note: ReactNode; children?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-card border border-line bg-ground p-4 lg:p-5 print:hidden">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div>
          <h2 id={id} className="text-heading">
            {title}
          </h2>
          <p className="mt-1 max-w-prose text-ink-muted">{note}</p>
        </div>
        {children ? <div className="lg:shrink-0">{children}</div> : null}
      </div>
    </section>
  );
}
