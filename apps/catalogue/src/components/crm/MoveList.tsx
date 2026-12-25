import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { dateTimeVN } from "@/lib/sales/dates";
import { receiptCode } from "@/lib/sales/order";
import type { MoveKind, StockMove } from "@/lib/server/sales/stock-moves";

const LABEL: Record<MoveKind, string> = {
  "dau-ky": "Tồn ban đầu",
  "xuong-lam": "Xưởng làm ra",
  "mua-ve": "Mua về",
  ban: "Bán",
  "huy-don": "Trả về do huỷ đơn",
  "dem-kho": "Đếm lại kho",
};

/** Lịch sử tồn của một mặt hàng: mới trước, kèm số còn lại sau mỗi lần. */
export function MoveList({ moves, unit }: { moves: StockMove[]; unit: string }) {
  if (!moves.length) return <p>Chưa nhập, chưa bán lần nào.</p>;
  return (
    <ul className="max-w-3xl border-t border-line">
      {moves.map((m) => (
        <li key={m.id} className="flex items-start justify-between gap-4 border-b border-line py-3">
          <div>
            <p>
              <span className="font-semibold">{LABEL[m.kind]}</span>
              {m.orderId ? (
                <>
                  {" "}
                  <Link href={`/admin/don-hang/${m.orderId}`} className="underline underline-offset-4">
                    {receiptCode(m.orderId)}
                  </Link>
                </>
              ) : null}
              {m.note ? `, ${m.note}` : ""}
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
      ))}
    </ul>
  );
}
