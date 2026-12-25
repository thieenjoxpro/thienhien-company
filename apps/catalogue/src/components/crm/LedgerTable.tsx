import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { dateVN } from "@/lib/sales/dates";
import type { LedgerRow } from "@/lib/server/sales/ledger";

function What({ row }: { row: LedgerRow }) {
  if (!row.orderId) return row.text;
  return (
    <Link href={`/admin/don-hang/${row.orderId}`} className="underline underline-offset-4">
      {row.text}
    </Link>
  );
}

/** Sổ nợ luỹ kế: cũ trước mới sau, như cuốn sổ tay. Điện thoại không đủ chỗ cho năm cột nên xếp thành dòng. */
export function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  if (!rows.length) return <p>Khách chưa mua đơn nào.</p>;
  return (
    <>
      <ul className="border-t border-line sm:hidden">
        {rows.map((r, i) => (
          <li key={i} className="flex items-start justify-between gap-4 border-b border-line py-3">
            <div>
              <p>
                <What row={r} />
              </p>
              <p className="text-ink-soft">{dateVN(r.date)}</p>
            </div>
            <div className="shrink-0 text-end tabular-nums">
              <p>{r.debit ? `Nợ thêm ${formatPrice(r.debit)}` : `Trả ${formatPrice(r.credit)}`}</p>
              <p className="font-semibold">Còn {formatPrice(r.balance)}</p>
            </div>
          </li>
        ))}
      </ul>
      <table className="hidden w-full border-collapse sm:table">
        <thead>
          <tr className="border-b-2 border-ink text-left">
            <th scope="col" className="py-2 pr-3 font-semibold">Ngày</th>
            <th scope="col" className="py-2 pr-3 font-semibold">Diễn giải</th>
            <th scope="col" className="num-end py-2 pr-3 font-semibold">Phát sinh nợ</th>
            <th scope="col" className="num-end py-2 pr-3 font-semibold">Đã trả</th>
            <th scope="col" className="num-end py-2 font-semibold">Số dư</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line">
              <td className="py-2 pr-3">{dateVN(r.date)}</td>
              <td className="py-2 pr-3">
                <What row={r} />
              </td>
              <td className="num-end py-2 pr-3">{r.debit ? formatPrice(r.debit) : ""}</td>
              <td className="num-end py-2 pr-3">{r.credit ? formatPrice(r.credit) : ""}</td>
              <td className="num-end py-2 font-semibold">{formatPrice(r.balance)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
