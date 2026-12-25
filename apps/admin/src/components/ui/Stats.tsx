import Link from "next/link";
import { cn } from "catalogue/cn";
import { Icon } from "./Icon";

interface StatProps {
  label: string;
  value: string;
  note?: string;
  /** Có thì cả ô là link tới trang chi tiết. */
  href?: string;
  /** Đỏ: chỉ cho nợ và tiền âm. */
  danger?: boolean;
}

function Stat({ label, value, note, href, danger = false }: StatProps) {
  const box = "flex h-full min-h-14 flex-wrap items-baseline justify-between gap-x-4 rounded-card bg-ground p-4 lift-card sm:flex-col sm:flex-nowrap sm:justify-start";
  const body = (
    <>
      <span className="flex min-h-5 items-center gap-1 text-meta text-ink-muted sm:w-full sm:justify-between">
        {label}
        {href ? <Icon name="chevron-right" className="size-5" /> : null}
      </span>
      <span className={cn("text-metric tabular-nums", danger && "text-danger")}>{value}</span>
      {note ? <span className="w-full text-meta text-ink-muted">{note}</span> : null}
    </>
  );
  return href ? (
    <Link href={href} className={cn(box, "hover:bg-booked-tint")}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

/** Hàng số liệu đầu trang. */
export function Stats({ items }: { items: StatProps[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <li key={item.label}>
          <Stat {...item} />
        </li>
      ))}
    </ul>
  );
}
