import type { Metadata } from "next";
import { BackLink } from "@/components/admin/AdminList";
import { PageHead } from "@/components/crm/PageHead";
import { requireAdmin } from "@/lib/admin/guard";
import { SalesOff } from "@/components/sales/SalesOff";
import { StockReceiptForm } from "@/components/sales/StockReceiptForm";
import { loadProducts } from "@/lib/admin/repo";
import type { SaleProduct } from "@/lib/sales/types";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { lastCosts, recentReceiptSkus } from "@/lib/server/sales/stock-receipts";

export const metadata: Metadata = { title: "Nhập kho" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Phiếu nhập kho: hàng xưởng làm xong hoặc mua về thì ghi ở đây, lưu là cộng tồn ngay. ?sku= chọn sẵn một mặt hàng.
export default async function NewStockReceiptPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const [catalogue, stock, recent, costs] = await Promise.all([loadProducts(), stockMap(), recentReceiptSkus(8), lastCosts()]);
  const products: SaleProduct[] = catalogue
    .map((p) => ({ sku: p.sku, name: p.name, unit: p.unit, price: p.priceFrom, stock: stock[p.sku] ?? 0 }))
    .toSorted((a, b) => a.name.localeCompare(b.name, "vi"));
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const first = bySku.get(String((await searchParams).sku));
  // nhập gần đây trước, chưa đủ 8 thì thêm mẫu nổi bật
  const featured = catalogue.filter((p) => p.isFeatured).map((p) => p.sku);
  const top = [...new Set([...recent, ...featured, ...products.map((p) => p.sku)])].flatMap((sku) => bySku.get(sku) ?? []).slice(0, 8);
  return (
    <div className="flex flex-col gap-6 text-sale">
      <div>
        <BackLink href="/kho">Kho</BackLink>
        <PageHead title="Nhập kho" />
      </div>
      {products.length ? <StockReceiptForm products={products} top={top} lastCosts={costs} first={first} /> : <p>Chưa có mặt hàng nào. Thêm ở trang Sản phẩm.</p>}
    </div>
  );
}
