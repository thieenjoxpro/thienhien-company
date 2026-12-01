import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/guard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { loadProducts } from "@/lib/admin/repo";
import { dateTimeVN } from "@/lib/sales/dates";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { stockHistory } from "@/lib/server/sales/stock-history";

export const metadata: Metadata = { title: "Lịch sử kho" };

type Props = { params: Promise<{ sku: string }> };

// Lịch sử nhập, bán, huỷ, đếm kho của một mặt hàng, mới trước.
export default async function StockHistoryPage({ params }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const sku = decodeURIComponent((await params).sku);
  const product = (await loadProducts()).find((p) => p.sku === sku);
  if (!product) notFound();
  const [stock, moves] = await Promise.all([stockMap(), stockHistory(sku)]);
  return (
    <div className="flex flex-col gap-6 text-sale">
      <div className="flex flex-col gap-2">
        <h1 className="text-h2">{product.name}</h1>
        <p>
          {sku} · đang có <span className="font-semibold tabular-nums">{formatNumber(stock[sku] ?? 0)}</span> {product.unit}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="dark" size="sale" asChild>
          <Link href="/admin/kho/nhap">Nhập hàng vào kho</Link>
        </Button>
        <Button variant="outline" size="sale" asChild>
          <Link href={`/admin/kho#${sku}`}>Về trang Kho</Link>
        </Button>
      </div>
      <h2 className="text-sale-lg font-semibold">Lịch sử nhập, xuất</h2>
      {moves.length ? (
        <ul className="flex flex-col">
          {moves.map((m, i) => {
            const body = (
              <>
                <span>
                  <span className="text-ink-soft">{dateTimeVN(m.at)}</span> · {m.text}
                </span>
                <span className={cn("font-semibold tabular-nums", m.delta < 0 ? "text-danger" : "text-success")}>
                  {m.delta > 0 ? "+" : m.delta < 0 ? "−" : ""}
                  {formatNumber(Math.abs(m.delta))} {product.unit}
                </span>
              </>
            );
            const row = "flex min-h-14 flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between";
            return (
              <li key={`${m.kind}-${m.at}-${i}`} className="border-b border-line">
                {m.href ? (
                  <Link href={m.href} className={cn(row, "hover:bg-surface")}>
                    {body}
                  </Link>
                ) : (
                  <div className={row}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p>Mặt hàng này chưa có lần nhập, bán hay đếm kho nào.</p>
      )}
    </div>
  );
}
