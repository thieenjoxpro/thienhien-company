import Link from "next/link";
import { cn } from "catalogue/cn";

interface StatProps {
  label: string;
  value: string;
  note?: string;
  /** Có thì cả ô là link tới trang chi tiết. */
  href?: string;
  /** Đỏ: chỉ cho nợ và hết hàng. */
  danger?: boolean;
}

function Stat({ label, value, note, href, danger = false }: StatProps) {
  const box = "flex min-h-16 flex-wrap items-baseline justify-between gap-x-4 rounded-card border border-line p-4 sm:flex-col sm:justify-start";
  const body = (
    <>
      <span className="text-sale text-ink-soft">{label}</span>
      <span className={cn("text-sale-lg font-bold tabular-nums", danger && "text-danger")}>{value}</span>
      {note ? <span className="w-full text-sale text-ink-soft">{note}</span> : null}
    </>
  );
  return href ? (
    <Link href={href} className={cn(box, "h-full hover:bg-surface")}>
      {body}
    </Link>
  ) : (
    <div className={cn(box, "h-full")}>{body}</div>
  );
}

/** Hàng số liệu đầu trang. */
export function Stats({ items }: { items: StatProps[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.label}>
          <Stat {...item} />
        </li>
      ))}
    </ul>
  );
}
