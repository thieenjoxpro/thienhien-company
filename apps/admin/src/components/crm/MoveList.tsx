import Link from "next/link";
import { formatNumber } from "@thien-hien/shared";
import { dateTimeVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import { SOURCE_LABEL, stockReceiptCode } from "@/lib/sales/stock-receipt";
import type { MoveKind, StockMove } from "@/lib/server/sales/stock-moves";

const LABEL: Record<MoveKind, string> = {
  ...SOURCE_LABEL,
  "dau-ky": "Tồn ban đầu",
  "huy-nhap": "Huỷ phiếu nhập",
  ban: "Bán",
  "huy-don": "Trả về do huỷ đơn",
  "dem-kho": "Đếm lại kho",
};

/** Phiếu nhập hoặc đơn hàng gây ra phát sinh này. */
const source = (m: StockMove) =>
  m.receiptId ? { href: `/kho/phieu-nhap/${m.receiptId}`, code: stockReceiptCode(m.receiptId) } : m.orderId ? { href: `/don-hang/${m.orderId}`, code: receiptCode(m.orderId) } : null;

/** Lịch sử tồn của một mặt hàng: mới trước, kèm số còn lại sau mỗi lần. */
export function MoveList({ moves, unit }: { moves: StockMove[]; unit: string }) {
  if (!moves.length) return <p>Chưa nhập, chưa bán lần nào.</p>;
  return (
    <ul className="max-w-3xl border-t border-line">
      {moves.map((m) => {
        const from = source(m);
        return (
          <li key={m.id} className="flex items-start justify-between gap-4 border-b border-line py-3">
            <div>
              <p>
                <span className="font-semibold">{LABEL[m.kind]}</span>{" "}
                {from ? (
                  <Link href={from.href} className="underline underline-offset-4">
                    {from.code}
                  </Link>
                ) : null}
                {[m.partner, m.note].map((text) => (text ? `, ${text}` : "")).join("")}
              </p>
              <p className="text-ink-soft">
                {dateTimeVN(m.at)}
                {m.user ? `, ${m.user}` : ""}
              </p>
            </div>
            <div className="shrink-0 text-end tabular-nums">
              <p className="font-semibold">
                {m.quantity > 0 ? "+" : ""}
                {formatNumber(m.quantity)}
              </p>
              <p className="text-ink-soft">
                Còn {formatNumber(m.balance)} {unit}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
