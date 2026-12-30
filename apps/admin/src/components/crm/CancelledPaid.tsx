import { formatPrice } from "@thien-hien/shared";
import Link from "next/link";
import { Alert } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import { PAY_METHOD, receiptCode } from "@/lib/sales/order";
import type { CancelledOrder } from "@/lib/server/sales/daybook";

/** Nhắc ở chỗ đếm két: trong ngày có huỷ đơn đã thu tiền từ hôm trước. Người đếm két tự biết đã trả lại tiền hay chưa. */
export function CancelledPaid({ orders }: { orders: CancelledOrder[] }) {
  return (
    <Alert tone="warning">
      {orders.map((o) => (
        <p key={o.orderId}>
          Ngày này huỷ đơn{" "}
          <Link href={`/don-hang/${o.orderId}`} className="underline">
            {receiptCode(o.orderId)}
          </Link>{" "}
          của {o.customer}, bán ngày {dateVN(o.soldOn)}, đã ghi thu {formatPrice(o.amount)}
          {o.method ? ` ${PAY_METHOD[o.method].toLowerCase()}` : ""}.
        </p>
      ))}
      <p>Nếu đã trả lại tiền mặt cho khách thì cộng vào ô Đã chi bằng tiền mặt.</p>
    </Alert>
  );
}
