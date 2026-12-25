import Link from "next/link";
import { formatNumber, formatPrice } from "@/lib/format";
import { dateVN } from "@/lib/sales/dates";
import { shortage, type StockLevel } from "@/lib/sales/stock-status";
import type { Reminder } from "@/lib/server/sales/notes";
import { FinishNote } from "./FinishNote";

interface Props {
  reminders: Reminder[];
  oldDebt: { count: number; amount: number };
  short: StockLevel[];
  waitingInvoices: number;
}

const link = "flex min-h-14 flex-col justify-center py-3 hover:bg-surface";

/** Việc cần làm hôm nay, gom từ hẹn khách, công nợ, kho và hoá đơn. Không có gì thì nói rõ. */
export function TodoList({ reminders, oldDebt, short, waitingInvoices }: Props) {
  if (!reminders.length && !oldDebt.count && !short.length && !waitingInvoices) return <p>Hôm nay không có việc nào cần nhắc.</p>;
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {reminders.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Link href={`/admin/khach-hang/${r.customerId}#ghi-chu`} className="flex min-h-11 flex-col justify-center hover:underline">
            <span className="font-semibold">
              {r.customerName}, hẹn {dateVN(r.remindOn)}
            </span>
            <span>{r.body}</span>
          </Link>
          <FinishNote id={r.id} />
        </li>
      ))}
      {oldDebt.count ? (
        <li>
          <Link href="/admin/cong-no?loc=60" className={link}>
            <span className="font-semibold">Nhắc nợ trên 60 ngày</span>
            <span className="tabular-nums">
              {oldDebt.count} người, {formatPrice(oldDebt.amount)}
            </span>
          </Link>
        </li>
      ) : null}
      {short.length ? (
        <li>
          <Link href="/admin/kho?loc=thieu" className={link}>
            <span className="font-semibold">Làm thêm hàng: {short.length} mặt hàng thiếu</span>
            <span>
              {short
                .slice(0, 3)
                .map((s) => `${s.name} (thiếu ${formatNumber(shortage(s))} ${s.unit})`)
                .join(", ")}
            </span>
          </Link>
        </li>
      ) : null}
      {waitingInvoices ? (
        <li>
          <Link href="/admin/hoa-don" className={link}>
            <span className="font-semibold">Xuất hoá đơn</span>
            <span>{waitingInvoices} đơn đang chờ</span>
          </Link>
        </li>
      ) : null}
    </ul>
  );
}
