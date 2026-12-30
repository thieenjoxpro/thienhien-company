import type { Metadata } from "next";
import { importStockAction } from "@/actions/import";
import { ImportForm } from "@/components/crm/ImportForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";

export const metadata: Metadata = { title: "Ghi số hàng đang có" };

export default async function OpeningStock() {
  await requireAdmin();
  if (!salesEnabled()) return <SalesOff />;
  const [products, stock] = await Promise.all([loadProducts(), stockMap()]);
  const left = products.filter((p) => !(p.sku in stock)).length;
  return (
    <>
      <PageHead title="Ghi số hàng đang có" back={{ href: "/kho", label: "Kho" }} />
      {left ? (
        <>
          <Section id="tai-file" title="1. Tải file và ghi số đếm được" card>
            <div className="flex max-w-prose flex-col gap-3">
              <p>Dùng một lần khi bắt đầu ghi kho bằng phần mềm. File điền sẵn {left} mặt hàng chưa có trong sổ kho, chỉ cần ghi số đếm được vào cột Tồn đầu kỳ.</p>
              <p className="text-ink-muted">Mặt hàng đã có nhập, bán hoặc đếm kho thì không nhập ở đây. Số chưa đúng thì mở mặt hàng đó ở trang Kho rồi đếm lại.</p>
            </div>
            <div className="action-row">
              <Button variant="secondary" icon="download" asChild>
                <a href="/api/export/ton-dau-ky.xlsx">Tải file để điền</a>
              </Button>
            </div>
          </Section>
          <ImportForm action={importStockAction} noun="mặt hàng" fresh="Sẽ ghi vào sổ kho" />
        </>
      ) : (
        <Empty icon="warehouse">Mọi mặt hàng đều đã có trong sổ kho. Cần sửa số thì mở mặt hàng ở trang Kho rồi đếm lại.</Empty>
      )}
    </>
  );
}
