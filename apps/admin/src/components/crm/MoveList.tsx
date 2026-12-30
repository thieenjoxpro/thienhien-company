import { formatNumber } from "@thien-hien/shared";
import { Cell, List, Row } from "@/components/ui/List";
import { Empty } from "@/components/ui/Status";
import { dateTimeVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import { SOURCE_LABEL, stockReceiptCode } from "@/lib/sales/stock-receipt";
import type { MoveKind, StockMove } from "@/lib/server/sales/stock-moves";

const LABEL: Record<MoveKind, string> = {
  ...SOURCE_LABEL,
  "dau-ky": "Số hàng có sẵn",
  "huy-nhap": "Huỷ phiếu nhập",
  ban: "Bán",
  "huy-don": "Trả về do huỷ đơn",
  "dem-kho": "Đếm lại kho",
};

/** Phiếu nhập hoặc đơn hàng của dòng này. */
const source = (m: StockMove) =>
  m.receiptId ? { href: `/kho/phieu-nhap/${m.receiptId}`, code: stockReceiptCode(m.receiptId) } : m.orderId ? { href: `/don-hang/${m.orderId}`, code: receiptCode(m.orderId) } : null;

/** Lịch sử tồn của một mặt hàng: mới trước, kèm số còn lại sau mỗi lần. Có phiếu hoặc đơn thì bấm vào là mở. */
export function MoveList({ moves, unit }: { moves: StockMove[]; unit: string }) {
  if (!moves.length) return <Empty icon="history">Chưa nhập, chưa bán lần nào.</Empty>;
  return (
    <List head={["Việc", "Tăng, giảm", "Còn lại"]}>
      {moves.map((m) => {
        const from = source(m);
        return (
          <Row
            key={m.id}
            href={from?.href}
            title={from ? `${LABEL[m.kind]} ${from.code}` : LABEL[m.kind]}
            meta={
              <>
                {[m.partner, m.note].filter(Boolean).map((text) => `${text}, `)}
                <span className="whitespace-nowrap">{dateTimeVN(m.at)}</span>
                {m.user ? `, ${m.user}` : ""}
              </>
            }
          >
            <Cell strong>
              {m.quantity > 0 ? "+" : ""}
              {formatNumber(m.quantity)}
            </Cell>
            <Cell>
              Còn {formatNumber(m.balance)} {unit}
            </Cell>
          </Row>
        );
      })}
    </List>
  );
}
