import type { Metadata } from "next";
import { importCustomersAction } from "@/actions/import";
import { ImportForm } from "@/components/crm/ImportForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { requireAdmin } from "@/lib/admin/guard";
import { salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Nhập khách từ Excel" };

export default async function ImportCustomers() {
  await requireAdmin();
  if (!salesEnabled()) return <SalesOff />;
  return (
    <>
      <PageHead title="Nhập khách từ Excel" back={{ href: "/khach-hang", label: "Khách hàng" }} />
      <Section id="tai-file" title="1. Tải file mẫu và điền" card>
        <div className="flex max-w-prose flex-col gap-3">
          <p>Mỗi khách một dòng, kèm số nợ chép từ sổ tay sang. Điền xong thì chọn file ở bước 2. Máy cho xem trước từng dòng, bấm nhập mới ghi.</p>
          <p className="text-ink-muted">
            Khách trùng tên và số điện thoại thì được cập nhật, không sinh thêm người mới. Ô trống giữ như cũ. Cách ghi từng cột nằm ở trang Hướng dẫn trong file.
          </p>
        </div>
        <div className="action-row">
          <Button variant="secondary" icon="download" asChild>
            <a href="/api/export/khach-hang.xlsx?mau=1">Tải file mẫu trống</a>
          </Button>
        </div>
      </Section>
      <ImportForm action={importCustomersAction} noun="khách" fresh="Khách mới" changed="Khách được sửa" />
    </>
  );
}
