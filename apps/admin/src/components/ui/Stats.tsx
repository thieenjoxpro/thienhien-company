import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "catalogue/cn";
import { Icon } from "./Icon";

interface StatProps {
  label: string;
  value: string;
  note?: ReactNode;
  /** Có thì cả ô là link tới trang chi tiết. */
  href?: string;
  /** Đỏ: chỉ cho nợ và tiền âm. */
  danger?: boolean;
}

const BOX =
  "flex min-h-12 flex-wrap items-baseline justify-between gap-x-3 px-4 py-2 sm:h-full sm:flex-col sm:flex-nowrap sm:justify-start sm:rounded-card sm:bg-ground sm:p-4 sm:lift-card";

function Stat({ label, value, note, href, danger = false }: StatProps) {
  const body = (
    <>
      <span className="flex min-h-5 min-w-0 items-center gap-1 text-meta text-ink-muted max-sm:grow sm:w-full sm:justify-between">
        {label}
        {href ? <Icon name="chevron-right" className="size-5" /> : null}
      </span>
      <span className={cn("ml-auto text-metric whitespace-nowrap tabular-nums sm:ml-0", danger && "text-danger")}>{value}</span>
      {note ? <span className="w-full text-meta text-pretty text-ink-muted">{note}</span> : null}
    </>
  );
  return href ? (
    <Link href={href} className={cn(BOX, "-outline-offset-2 hover:bg-booked-tint")}>
      {body}
    </Link>
  ) : (
    <div className={BOX}>{body}</div>
  );
}

/** Hàng số liệu đầu trang. Điện thoại: một thẻ như trang sổ, nhãn bên trái, số thẳng lề phải; từ 640px mỗi số một thẻ. */
export function Stats({ items }: { items: StatProps[] }) {
  return (
    <ul className="max-sm:divide-y max-sm:divide-line-soft max-sm:overflow-hidden max-sm:rounded-card max-sm:bg-ground max-sm:lift-card sm:grid sm:grid-cols-2 sm:gap-3 xl:stat-grid">
      {items.map((item) => (
        <li key={item.label}>
          <Stat {...item} />
        </li>
      ))}
    </ul>
  );
}
