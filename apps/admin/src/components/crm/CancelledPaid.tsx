import { formatPrice } from "@thien-hien/shared";
import Link from "next/link";
import { Alert } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import { PAY_METHOD, receiptCode } from "@/lib/sales/order";
import type { CancelledMoney } from "@/lib/server/sales/daybook";

/** Nhắc ở chỗ đếm két: trong ngày có huỷ tiền đã ghi thu từ hôm trước. Người đếm két tự biết đã trả lại tiền hay chưa. */
export function CancelledPaid({ items }: { items: CancelledMoney[] }) {
  return (
    <Alert tone="warning">
      {items.map((item, i) => (
        <p key={i}>
          Ngày này huỷ {item.orderId ? "đơn" : "khoản trả nợ của"}{" "}
          <Link href={item.orderId ? `/don-hang/${item.orderId}` : `/khach-hang/${item.customerId}`} className="underline">
            {item.orderId ? receiptCode(item.orderId) : item.customer}
          </Link>
          {item.orderId ? ` của ${item.customer}, bán ngày` : ", ghi ngày"} {dateVN(item.on)}, đã ghi thu {formatPrice(item.amount)}
          {item.method ? ` ${PAY_METHOD[item.method].toLowerCase()}` : ""}.
        </p>
      ))}
      <p>Nếu đã trả lại tiền mặt cho khách thì cộng vào ô Đã chi bằng tiền mặt.</p>
    </Alert>
  );
}
