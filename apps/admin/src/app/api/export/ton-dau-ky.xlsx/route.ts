import { loadProducts } from "@/lib/admin/repo";
import { xlsxResponse } from "@/lib/server/sales/excel";
import { stockTemplate } from "@/lib/server/sales/import-stock";
import { stockMap } from "@/lib/server/sales/stock";

export const dynamic = "force-dynamic";

// File mẫu nhập tồn đầu kỳ: điền sẵn các mặt hàng chưa có phát sinh kho
export function GET() {
  return xlsxResponse("ton-dau-ky", async () => {
    const [products, stock] = await Promise.all([loadProducts(), stockMap()]);
    return stockTemplate(products.filter((p) => !(p.sku in stock)));
  });
}
