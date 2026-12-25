import { formatPrice } from "@thien-hien/shared";
import { Cell, List, Row } from "@/components/ui/List";
import { Empty } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import type { LedgerRow } from "@/lib/server/sales/ledger";

/** Sổ nợ luỹ kế: cũ trước mới sau, như cuốn sổ tay. Dòng mua hàng bấm vào là mở đơn. */
export function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  if (!rows.length) return <Empty icon="wallet">Sổ nợ còn trống.</Empty>;
  return (
    <List head={["Diễn giải", "Phát sinh", "Số dư"]}>
      {rows.map((r, i) => (
        <Row key={i} title={r.text} meta={dateVN(r.date)} href={r.orderId ? `/don-hang/${r.orderId}` : undefined}>
          <Cell>{r.debit ? `Nợ thêm ${formatPrice(r.debit)}` : `Trả ${formatPrice(r.credit)}`}</Cell>
          <Cell strong>Còn {formatPrice(r.balance)}</Cell>
        </Row>
      ))}
    </List>
  );
}
