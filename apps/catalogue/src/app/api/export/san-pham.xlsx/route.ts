import { adminAllowed } from "@/lib/admin/guard";
import { loadCategories, loadProducts } from "@/lib/admin/repo";
import { productSheet } from "@/lib/server/product-sheet";
import { xlsxResponse } from "@/lib/server/sales/excel";

export const dynamic = "force-dynamic";

// Danh sách mặt hàng đúng các cột nhập được: sửa trong Excel rồi nhập lại. ?mau=1 là file trống để điền.
// Chạy được cả khi chưa có database bán hàng, nên kiểm quyền theo khu quản trị.
export function GET(request: Request) {
  const blank = new URL(request.url).searchParams.get("mau") === "1";
  return xlsxResponse(
    blank ? "mau-nhap-hang" : "san-pham",
    async () => {
      const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
      return productSheet(blank ? [] : products, products, categories);
    },
    adminAllowed,
  );
}
