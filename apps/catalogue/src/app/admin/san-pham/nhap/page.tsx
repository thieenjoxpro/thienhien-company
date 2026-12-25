import type { Metadata } from "next";
import Link from "next/link";
import { ImportForm } from "@/components/crm/ImportForm";
import { PageHead } from "@/components/crm/PageHead";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { serverMode } from "@/lib/server/mode";

export const metadata: Metadata = { title: "Nhập từ Excel" };

export default async function ImportProducts() {
  await requireAdmin();
  const products = await loadProducts();
  return (
    <div className="flex flex-col gap-8 text-sale">
      <div>
        <Link href="/admin/san-pham" className="flex min-h-11 items-center text-ink-soft underline underline-offset-4">
          Sản phẩm
        </Link>
        <PageHead title="Nhập từ Excel" />
      </div>
      <div className="flex max-w-3xl flex-col gap-3">
        <p>Tải file về, điền hoặc sửa trong Excel, rồi chọn lại file đó ở dưới. Máy cho xem trước từng dòng, bấm nhập mới ghi.</p>
        <p>Mặt hàng nhận theo mã, không ghi mã thì theo tên. Ô trống giữ như cũ, riêng kích thước thì ghi lại đủ các ô. Mẫu không có trong file thì để yên. Cách ghi từng cột nằm ở trang Hướng dẫn trong file.</p>
        {serverMode() ? null : <p className="font-semibold">Đang chạy trên máy phát triển: nhập xong là ghi vào src/data/products.json, file này được đưa lên GitHub công khai.</p>}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button variant="outline" size="sale" asChild>
            <a href="/api/export/san-pham.xlsx?mau=1">Tải file mẫu trống</a>
          </Button>
          {products.length ? (
            <Button variant="outline" size="sale" asChild>
              <a href="/api/export/san-pham.xlsx">Tải danh sách đang có</a>
            </Button>
          ) : null}
        </div>
      </div>
      <ImportForm />
    </div>
  );
}
