import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/guard";
import { Notice, noticeFrom } from "@/components/admin/Notice";
import { SalesOff } from "@/components/sales/SalesOff";
import { StockRow } from "@/components/sales/StockRow";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { loadProducts } from "@/lib/admin/repo";
import { dateTimeVN } from "@/lib/sales/dates";
import { stockReceiptCode } from "@/lib/sales/stock-receipt";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { listStockReceipts } from "@/lib/server/sales/stock-receipts";

export const metadata: Metadata = { title: "Kho" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Tồn kho theo mặt hàng của catalogue. Nhập hàng thì ghi phiếu nhập; bán tự trừ, huỷ đơn cộng lại; đếm kho xong thì đặt lại số ở đây.
export default async function StockPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const [products, stock, receipts] = await Promise.all([loadProducts(), stockMap(), listStockReceipts(10)]);
  return (
    <div className="flex flex-col gap-6 text-sale">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-h2">Kho</h1>
        <Button variant="dark" size="sale" asChild>
          <Link href="/admin/kho/nhap">Nhập hàng vào kho</Link>
        </Button>
      </div>
      <Notice text={await noticeFrom(searchParams)} />
      <p className="max-w-prose">
        Hàng về thì bấm &ldquo;Nhập hàng vào kho&rdquo;, số tồn tự cộng. Bán hàng tự trừ, huỷ đơn thì cộng lại. Đếm kho thấy lệch thì sửa số tồn rồi bấm lưu ở dòng đó.
      </p>

      <section aria-labelledby="kho-phieu" className="flex flex-col gap-3">
        <h2 id="kho-phieu" className="text-sale-lg font-semibold">
          Phiếu nhập gần đây
        </h2>
        {receipts.length ? (
          <ul className="flex flex-col">
            {receipts.map((r) => (
              <li key={r.id} className="border-b border-line">
                <Link href={`/admin/kho/phieu-nhap/${r.id}`} className="flex min-h-14 flex-col gap-1 py-3 hover:bg-surface sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span className="font-semibold">{stockReceiptCode(r.id)}</span> · {dateTimeVN(r.createdAt)}
                    {r.supplier ? ` · ${r.supplier}` : ""}
                    {r.cancelled ? <span className="font-semibold text-danger"> · Đã huỷ</span> : null}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {r.lineCount} mặt hàng{r.total ? ` · ${formatPrice(r.total)}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa có phiếu nhập nào.</p>
        )}
      </section>

      <section aria-labelledby="kho-ton" className="flex flex-col gap-3">
        <h2 id="kho-ton" className="text-sale-lg font-semibold">
          Số tồn từng mặt hàng
        </h2>
        {products.length ? (
          <ul className="flex flex-col">
            {products
              .toSorted((a, b) => a.name.localeCompare(b.name, "vi"))
              .map((p) => (
                <StockRow key={p.sku} sku={p.sku} name={p.name} unit={p.unit} quantity={stock[p.sku] ?? 0} />
              ))}
          </ul>
        ) : (
          <p>Chưa có mặt hàng nào. Thêm ở trang Sản phẩm.</p>
        )}
      </section>
    </div>
  );
}
