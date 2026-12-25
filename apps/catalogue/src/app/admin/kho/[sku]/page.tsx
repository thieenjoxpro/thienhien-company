import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/admin/AdminList";
import { noticeFrom } from "@/components/admin/Notice";
import { MoveList } from "@/components/crm/MoveList";
import { PageHead } from "@/components/crm/PageHead";
import { CountForm, MinimumForm, ReceiveForm } from "@/components/crm/StockForms";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { formatNumber } from "@/lib/format";
import { shortage } from "@/lib/sales/stock-status";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { minimumMap, movesOf } from "@/lib/server/sales/stock-moves";

export const metadata: Metadata = { title: "Kho" };

type Props = { params: Promise<{ sku: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function StockItemPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const sku = decodeURIComponent((await params).sku);
  const product = (await loadProducts()).find((p) => p.sku === sku);
  if (!product) notFound();
  const [stock, minimums, moves] = await Promise.all([stockMap(), minimumMap(), movesOf(sku)]);
  const quantity = stock[sku] ?? 0;
  const minimum = minimums[sku] ?? 0;
  const missing = shortage({ quantity, minimum });
  const { unit } = product;
  return (
    <div className="flex flex-col gap-10 text-sale">
      <div>
        <BackLink href="/admin/kho">Kho</BackLink>
        <PageHead title={product.name} notice={await noticeFrom(searchParams)}>
          <Button variant="outline" size="sale" asChild>
            <Link href={`/admin/san-pham/${sku}`}>Xem thông tin sản phẩm</Link>
          </Button>
        </PageHead>
        <p className="mt-2 text-ink-soft">{sku}</p>
        <p className={missing > 0 ? "mt-2 text-sale-total font-bold text-danger tabular-nums" : "mt-2 text-sale-total font-bold tabular-nums"}>
          Đang có {formatNumber(quantity)} {unit}
        </p>
        {missing > 0 ? (
          <p className="text-danger">
            {quantity < 0 ? "Bán vượt tồn: có thể chưa ghi đủ phiếu nhập. " : ""}
            Cần thêm {formatNumber(missing)} {unit} để đủ {minimum > 0 ? "mức tối thiểu" : "hàng đã bán"}.
          </p>
        ) : null}
      </div>
      <div className="grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="nhap-kho" className="flex flex-col gap-4">
          <h2 id="nhap-kho" className="text-h3">
            Nhập thêm
          </h2>
          <ReceiveForm sku={sku} unit={unit} />
        </section>
        <section aria-labelledby="dem-kho" className="flex flex-col gap-4">
          <h2 id="dem-kho" className="text-h3">
            Đếm lại kho
          </h2>
          <CountForm sku={sku} unit={unit} />
        </section>
        <section aria-labelledby="muc-ton" className="flex flex-col gap-4">
          <h2 id="muc-ton" className="text-h3">
            Mức tối thiểu
          </h2>
          <MinimumForm key={minimum} sku={sku} unit={unit} minimum={minimum} />
        </section>
      </div>
      <section aria-labelledby="lich-su" className="flex flex-col gap-4">
        <h2 id="lich-su" className="text-h3">
          Lịch sử nhập, bán
        </h2>
        <MoveList moves={moves} unit={unit} />
      </section>
    </div>
  );
}
