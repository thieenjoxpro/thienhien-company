import { formatPrice } from "@thien-hien/shared";
import { Cell, List, Row } from "@/components/ui/List";
import { Chip } from "@/components/ui/Status";
import { dayMonthVN, timeVN, todayVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import type { OrderRow } from "@/lib/server/sales/order-list";

/** Trạng thái tiền của một đơn lúc bán: đã huỷ, mua thiếu, hay trả đủ. Tiền trả nợ sau này trừ vào nợ chung, không trừ vào từng đơn. */
export function OrderChip({ total, paid, cancelled }: Pick<OrderRow, "total" | "paid" | "cancelled">) {
  if (cancelled)
    return (
      <Chip tone="danger" icon="ban">
        Đã huỷ
      </Chip>
    );
  return total > paid ? <Chip tone="warning">Mua thiếu {formatPrice(total - paid)}</Chip> : <Chip tone="success">Trả đủ</Chip>;
}

/** Các dòng đơn: dùng ở danh sách đơn, Tổng quan và trang khách (ẩn tên vì đang ở trang của khách đó). */
export function OrderRows({ orders, hideCustomer = false }: { orders: OrderRow[]; hideCustomer?: boolean }) {
  const today = todayVN();
  return (
    <List head={["Đơn", "Số món", "Tổng tiền", "Tình trạng"]}>
      {orders.map((o) => {
        const code = `${receiptCode(o.id)}, ${timeVN(o.createdAt)} ${dayMonthVN(o.createdAt, today)}`;
        return (
          <Row key={o.id} href={`/don-hang/${o.id}`} title={hideCustomer ? code : o.customerName} meta={hideCustomer ? undefined : code}>
            <Cell wideOnly>{o.lineCount} món</Cell>
            <Cell strong>{formatPrice(o.total)}</Cell>
            <Cell>
              <OrderChip total={o.total} paid={o.paid} cancelled={o.cancelled} />
            </Cell>
          </Row>
        );
      })}
    </List>
  );
}
