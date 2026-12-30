import { formatNumber } from "@thien-hien/shared";
import { Row } from "@/components/ui/List";
import { Money } from "@/components/ui/Money";
import { shortage, type StockLevel } from "@/lib/sales/stock-status";
import type { Reminder } from "@/lib/server/sales/notes";
import { ReminderRows } from "./ReminderRows";

interface Props {
  reminders: Reminder[];
  /** yyyy-mm-dd */
  today: string;
  oldDebt: { count: number; amount: number };
  short: StockLevel[];
  waitingInvoices: number;
}

/** Việc cần làm hôm nay: lời hẹn với khách, rồi nợ cũ, hàng thiếu và hoá đơn chờ, mỗi thứ một dòng tổng. */
export function TodoList({ reminders, today, oldDebt, short, waitingInvoices }: Props) {
  const names = short
    .slice(0, 3)
    .map((s) => `${s.name} (thiếu ${formatNumber(shortage(s))}\u00a0${s.unit})`)
    .join(", ");
  const totals = [
    oldDebt.count ? (
      <Row
        key="no"
        href="/cong-no?loc=60"
        title="Nhắc nợ trên 60 ngày"
        meta={
          <>
            {oldDebt.count} người, <Money value={oldDebt.amount} />
          </>
        }
      />
    ) : null,
    short.length ? <Row key="kho" href="/kho?loc=thieu" title={`Làm thêm hàng: ${short.length} mặt hàng thiếu`} meta={names} /> : null,
    waitingInvoices ? <Row key="hoa-don" href="/hoa-don" title="Xuất hoá đơn" meta={`${waitingInvoices} đơn đang chờ`} /> : null,
  ].filter((row) => row !== null);
  return <ReminderRows reminders={reminders} today={today} totals={totals} />;
}
