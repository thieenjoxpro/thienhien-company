import type { Metadata } from "next";
import { importProducts } from "@/actions/import";
import { ImportForm } from "@/components/crm/ImportForm";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { Alert } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { serverMode } from "catalogue/server/mode";

export const metadata: Metadata = { title: "Nhập từ Excel" };

export default async function ImportProducts() {
  await requireAdmin();
  const products = await loadProducts();
  return (
    <>
      <PageHead title="Nhập từ Excel" back={{ href: "/san-pham", label: "Sản phẩm" }} />
      {serverMode() ? null : <Alert tone="warning">Đang chạy trên máy phát triển: nhập xong là ghi vào src/data/products.json, file này được đưa lên GitHub công khai.</Alert>}
      <Section id="tai-file" title="1. Tải file về và điền" card>
        <div className="flex max-w-prose flex-col gap-3">
          <p>Tải file về, điền hoặc sửa trong Excel, rồi chọn lại file đó ở bước 2. Máy cho xem trước từng dòng, bấm nhập mới ghi.</p>
          <p className="text-ink-muted">
            Mặt hàng nhận theo mã, không ghi mã thì theo tên. Ô trống giữ như cũ, riêng kích thước thì ghi lại đủ các ô. Mẫu không có trong file thì để yên. Cách ghi từng cột nằm ở trang Hướng dẫn trong file.
          </p>
        </div>
        <div className="action-row">
          {products.length ? (
            <Button variant="secondary" icon="download" asChild>
              <a href="/api/export/san-pham.xlsx">Tải danh sách đang có</a>
            </Button>
          ) : null}
          <Button variant="secondary" icon="download" asChild>
            <a href="/api/export/san-pham.xlsx?mau=1">Tải file mẫu trống</a>
          </Button>
        </div>
      </Section>
      <ImportForm action={importProducts} noun="mặt hàng" fresh="Mẫu mới" changed="Mẫu được sửa" />
    </>
  );
}
