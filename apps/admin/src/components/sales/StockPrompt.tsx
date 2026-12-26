import Link from "next/link";
import { receiveForOrderAction } from "@/actions/stock";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { quantityText } from "@/lib/sales/money";
import type { ShortLine } from "@/lib/server/sales/order-stock";

/** Nhiều món hơn mức này thì gấp danh sách lại, để nút trả lời và nút in không bị đẩy xuống xa. */
const OPEN_LINES = 4;

/** Hỏi nhập kho ngay sau khi chốt đơn bán nhiều hơn số đang có. Không trả lời cũng được: phiếu vẫn in, gửi như thường. */
export function StockPrompt({ orderId, lines }: { orderId: number; lines: ShortLine[] }) {
  const list = (
    <ul className="max-w-prose divide-y divide-line-soft">
      {lines.map((line) => (
        <li key={line.sku} className="flex items-baseline justify-between gap-4 py-2">
          <span className="min-w-0 wrap-anywhere">{line.name}</span>
          <span className="shrink-0 font-semibold tabular-nums">
            {quantityText(line.quantity)} {line.unit}
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="print:hidden">
      <Section id="nhap-theo-don" title="Nhập kho luôn cho đơn này?" note="Kho đang thiếu số hàng này. Nhập vào thì tồn không bị âm." card>
        {lines.length > OPEN_LINES ? (
          <details>
            <summary className="flex min-h-11 w-fit cursor-pointer items-center font-semibold text-brand-navy underline">Xem {lines.length} món sẽ nhập</summary>
            {list}
          </details>
        ) : (
          list
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <form action={receiveForOrderAction}>
            <input type="hidden" name="id" value={orderId} />
            <Button variant="secondary" icon="check" type="submit">
              Nhập hàng xưởng làm
            </Button>
          </form>
          <Button variant="secondary" icon="check" asChild>
            <Link href={`/kho/nhap?don=${orderId}`}>Nhập hàng mua về</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href={`/don-hang/${orderId}?moi=1&nhap=khong`}>Bỏ qua</Link>
          </Button>
        </div>
      </Section>
    </div>
  );
}
