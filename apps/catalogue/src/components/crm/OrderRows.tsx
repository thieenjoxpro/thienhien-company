import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { dateTimeVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import type { OrderRow } from "@/lib/server/sales/order-list";

/** Các dòng đơn: dùng ở danh sách đơn, Tổng quan và trang khách (ẩn tên vì đang ở trang của khách đó). */
export function OrderRows({ orders, hideCustomer = false }: { orders: OrderRow[]; hideCustomer?: boolean }) {
  return (
    <ul className="flex flex-col">
      {orders.map((o) => (
        <li key={o.id} className="border-b border-line">
          <Link href={`/admin/don-hang/${o.id}`} className="flex min-h-16 flex-col gap-1 py-3 hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <span>
              {hideCustomer ? null : <span className="block font-semibold">{o.customerName}</span>}
              <span className={hideCustomer ? undefined : "text-ink-soft"}>
                {receiptCode(o.id)} · {dateTimeVN(o.createdAt)}
              </span>
              {o.cancelled ? <span className="font-semibold text-danger"> · Đã huỷ</span> : null}
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {hideCustomer ? "" : `${o.lineCount} món · `}
              {formatPrice(o.total)}
              {o.total > o.paid && !o.cancelled ? ` · nợ ${formatPrice(o.total - o.paid)}` : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
