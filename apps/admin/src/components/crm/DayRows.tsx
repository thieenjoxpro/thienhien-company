import { formatPrice } from "@thien-hien/shared";
import { Cell, List, Row } from "@/components/ui/List";
import { Empty } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import type { DayTotal } from "@/lib/server/sales/daybook";

/** Màn hẹp không có tiêu đề cột nên số nào phải tự nói số đó. */
const Name = ({ children }: { children: string }) => <span className="font-normal text-ink-muted @4xl:hidden">{children} </span>;

/** Từng ngày trong tháng, ngày mới trước; chạm vào là mở Sổ tiền của ngày đó. */
export function DayRows({ days }: { days: DayTotal[] }) {
  if (!days.length) return <Empty icon="coins">Tháng này chưa có khoản nào.</Empty>;
  return (
    <List head={["Ngày", "Bán", "Thu", "Chi"]}>
      {days.toReversed().map((d) => (
        <Row key={d.day} href={`/so-tien?ngay=${d.day}`} title={dateVN(d.day)} meta={`${d.orders} đơn`}>
          <Cell>
            <Name>Bán</Name>
            {formatPrice(d.sold)}
          </Cell>
          <Cell strong>
            <Name>Thu</Name>
            {formatPrice(d.cash + d.transfer + d.unknown)}
          </Cell>
          <Cell wideOnly={d.spent === 0}>
            <Name>Chi</Name>
            {formatPrice(d.spent)}
          </Cell>
        </Row>
      ))}
    </List>
  );
}
