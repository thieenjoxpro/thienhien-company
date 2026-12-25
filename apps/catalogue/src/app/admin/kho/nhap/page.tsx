import type { Metadata } from "next";
import { BackLink } from "@/components/admin/AdminList";
import { PageHead } from "@/components/crm/PageHead";
import { ReceiveMany } from "@/components/crm/ReceiveMany";
import { SalesOff } from "@/components/sales/SalesOff";
import { requireAdmin } from "@/lib/admin/guard";
import { loadCategories, loadProducts } from "@/lib/admin/repo";
import { stockLevels } from "@/lib/sales/stock-status";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { minimumMap } from "@/lib/server/sales/stock-moves";

export const metadata: Metadata = { title: "Nhập kho" };

export default async function ReceivePage() {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const [products, categories, stock, minimums] = await Promise.all([loadProducts(), loadCategories(), stockMap(), minimumMap()]);
  const groups = categories
    .toSorted((a, b) => a.order - b.order)
    .map((c) => ({ name: c.name, items: stockLevels(products.filter((p) => p.categorySlug === c.slug), stock, minimums) }))
    .filter((g) => g.items.length);
  return (
    <div className="flex flex-col gap-6 text-sale">
      <div>
        <BackLink href="/admin/kho">Kho</BackLink>
        <PageHead title="Nhập kho" />
      </div>
      <p className="max-w-prose">Gõ số lượng vào mặt hàng vừa làm xong hoặc vừa mua về, rồi bấm lưu một lần ở cuối trang.</p>
      {groups.length ? <ReceiveMany groups={groups} /> : <p>Chưa có mặt hàng nào. Thêm ở trang Sản phẩm.</p>}
    </div>
  );
}
