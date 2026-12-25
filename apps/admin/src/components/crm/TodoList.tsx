import { formatNumber, formatPrice } from "@thien-hien/shared";
import { List, Row } from "@/components/ui/List";
import { Empty } from "@/components/ui/Status";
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

/** Việc cần làm hôm nay, gom từ hẹn khách, công nợ, kho và hoá đơn. Không có gì thì nói rõ. */
export function TodoList({ reminders, oldDebt, short, waitingInvoices }: Props) {
  if (!reminders.length && !oldDebt.count && !short.length && !waitingInvoices) return <Empty icon="check">Hôm nay không có việc nào cần nhắc.</Empty>;
  return (
    <List>
      {reminders.map((r) => (
        <Row key={r.id} icon="calendar-clock" href={`/khach-hang/${r.customerId}#ghi-chu`} title={`${r.customerName}, hẹn ${dateVN(r.remindOn)}`} meta={r.body} action={<FinishNote id={r.id} />} />
      ))}
      {oldDebt.count ? <Row icon="wallet" href="/cong-no?loc=60" title="Nhắc nợ trên 60 ngày" meta={`${oldDebt.count} người, ${formatPrice(oldDebt.amount)}`} /> : null}
      {short.length ? (
        <Row
          icon="warehouse"
          href="/kho?loc=thieu"
          title={`Làm thêm hàng: ${short.length} mặt hàng thiếu`}
          meta={short
            .slice(0, 3)
            .map((s) => `${s.name} (thiếu ${formatNumber(shortage(s))} ${s.unit})`)
            .join(", ")}
        />
      ) : null}
      {waitingInvoices ? <Row icon="file-text" href="/hoa-don" title="Xuất hoá đơn" meta={`${waitingInvoices} đơn đang chờ`} /> : null}
    </List>
  );
}
