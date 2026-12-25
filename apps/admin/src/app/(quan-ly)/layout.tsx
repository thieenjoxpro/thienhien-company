import type { ReactNode } from "react";
import { Container } from "catalogue/ui/Container";
import { AdminLinks, TemporaryNotice } from "@/components/admin/AdminFrame";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin/guard";
import { largeType } from "@/lib/server/display";

export const dynamic = "force-dynamic";

// pnpm dev ghi thẳng vào src/data và public/ của apps/catalogue; chế độ máy chủ ghi database và phải đăng nhập.
// Trang trả về các khối nằm liền nhau (fragment): khoảng cách giữa các khối đặt ở đây, một chỗ cho mọi trang.
// Màn bán hàng nằm ở (quay) vì có khung riêng, không có menu trái.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <AdminShell large={await largeType()} links={<AdminLinks />}>
      <Container className="flex flex-col gap-6 py-6 lg:gap-8 lg:py-8 print:block print:p-0">
        <TemporaryNotice />
        {children}
      </Container>
    </AdminShell>
  );
}
