import { formatPrice } from "@thien-hien/shared";
import { cancelPaymentAction } from "@/actions/sales-admin";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Cell, List, Row } from "@/components/ui/List";
import { Empty } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import type { LedgerRow } from "@/lib/server/sales/ledger";

interface Props {
  customerId: number;
  rows: LedgerRow[];
  /** Lối về Công nợ khi mở khách từ đó, giữ lại sau khi huỷ. */
  from: string | null;
}

/** Sổ nợ luỹ kế: cũ trước mới sau, như cuốn sổ tay. Dòng mua hàng bấm vào là mở đơn, khoản trả ghi nhầm thì huỷ tại chỗ. */
export function LedgerTable({ customerId, rows, from }: Props) {
  if (!rows.length) return <Empty icon="wallet">Sổ nợ còn trống.</Empty>;
  return (
    <List head={["Việc", "Mua thêm hoặc trả", "Còn nợ"]}>
      {rows.map((r, i) => (
        <Row
          key={i}
          title={r.text}
          meta={dateVN(r.date)}
          href={r.orderId ? `/don-hang/${r.orderId}` : undefined}
          action={
            r.paymentId ? (
              <form action={cancelPaymentAction}>
                <input type="hidden" name="customerId" value={customerId} />
                <input type="hidden" name="tu" value={from ?? ""} />
                <ConfirmButton icon="ban" label="Huỷ khoản này" name="id" value={String(r.paymentId)} question={`Huỷ khoản trả ${formatPrice(r.credit)} ngày ${dateVN(r.date)}? Nợ của khách tăng lại đúng số đó.`}>
                  Huỷ
                </ConfirmButton>
              </form>
            ) : undefined
          }
        >
          <Cell>{r.debit ? `Nợ thêm ${formatPrice(r.debit)}` : `Trả ${formatPrice(r.credit)}`}</Cell>
          <Cell strong>{r.balance < 0 ? `Trả dư ${formatPrice(-r.balance)}` : `Còn ${formatPrice(r.balance)}`}</Cell>
        </Row>
      ))}
    </List>
  );
}
