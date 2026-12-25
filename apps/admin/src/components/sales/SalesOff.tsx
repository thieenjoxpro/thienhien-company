import { Card } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";

// Khi chưa có database: khu xưởng không chạy được, nói rõ cách bật thay vì lỗi.
export function SalesOff() {
  return (
    <>
      <PageHead title="Phần này cần database" />
      <Card className="flex flex-col gap-3">
        <p>Bán hàng, khách, công nợ, kho, hoá đơn và chi tiêu cần database để lưu.</p>
        <p>
          Trên máy, <code>pnpm dev</code> tự đặt sẵn database (apps/admin/.env.development); nếu vẫn thấy trang này thì đặt lại <code>DATABASE_URL</code>. Trên VPS: chạy bằng Docker như trong docs/DEPLOY.md.
        </p>
      </Card>
    </>
  );
}
