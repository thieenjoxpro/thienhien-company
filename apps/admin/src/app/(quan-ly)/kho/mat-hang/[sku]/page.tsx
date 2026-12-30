import { formatNumber } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MoveList } from "@/components/crm/MoveList";
import { CountForm, MinimumForm } from "@/components/crm/StockForms";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Card, Section } from "@/components/ui/Card";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Alert } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { noticeFrom } from "@/lib/admin/notice";
import { loadProducts } from "@/lib/admin/repo";
import { shortage } from "@/lib/sales/stock-status";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { countMoves, minimumMap, movesOf } from "@/lib/server/sales/stock-moves";

export const metadata: Metadata = { title: "Kho" };

type Props = { params: Promise<{ sku: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function StockItemPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const sku = decodeURIComponent((await params).sku);
  const product = (await loadProducts()).find((p) => p.sku === sku);
  if (!product) notFound();
  const [stock, minimums, moves, total] = await Promise.all([stockMap(), minimumMap(), movesOf(sku, rowsFrom((await searchParams).dong)), countMoves(sku)]);
  const quantity = stock[sku] ?? 0;
  const minimum = minimums[sku] ?? 0;
  const missing = shortage({ quantity, minimum });
  const { unit } = product;
  return (
    <>
      <PageHead title={product.name} back={{ href: "/kho", label: "Kho" }} meta={sku} notice={await noticeFrom(searchParams)}>
        <Button variant="primary" icon="plus" asChild>
          <Link href={`/kho/nhap?sku=${encodeURIComponent(sku)}`}>Nhập thêm</Link>
        </Button>
        <Button variant="secondary" icon="package" asChild>
          <Link href={`/san-pham/${sku}`}>Xem thông tin sản phẩm</Link>
        </Button>
      </PageHead>
      <Card className="flex flex-col gap-3">
        <p className={missing > 0 ? "text-sale-total font-bold text-danger tabular-nums" : "text-sale-total font-bold tabular-nums"}>
          Đang có {formatNumber(quantity)} {unit}
        </p>
        {missing > 0 ? (
          <Alert tone={quantity < 0 ? "danger" : "warning"}>
            {quantity < 0 ? "Đã bán nhiều hơn số ghi nhập kho. Có thể còn phiếu nhập chưa ghi. " : ""}
            Cần thêm {formatNumber(missing)} {unit} để đủ {minimum > 0 ? "mức tối thiểu" : "hàng đã bán"}.
          </Alert>
        ) : null}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <Section id="dem-kho" title="Đếm lại kho" card>
          <CountForm sku={sku} unit={unit} />
        </Section>
        <Section id="muc-ton" title="Mức tối thiểu" card>
          <MinimumForm key={minimum} sku={sku} unit={unit} minimum={minimum} />
        </Section>
      </div>
      <Section id="lich-su" title="Lịch sử nhập, bán">
        <MoveList moves={moves} unit={unit} />
        <MoreRows path={`/kho/mat-hang/${encodeURIComponent(sku)}`} shown={moves.length} total={total} unit="dòng" />
      </Section>
    </>
  );
}
