import type { ReactNode } from "react";
import { Container } from "catalogue/ui/Container";
import { temporaryDb } from "catalogue/server/db";
import { serverMode } from "catalogue/server/mode";
import { signOut } from "@/app/dang-nhap/actions";
import { AdminShell } from "@/components/admin/AdminShell";
import { Icon } from "@/components/ui/Icon";
import { Alert } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { publicUrl } from "@/lib/brand";

export const dynamic = "force-dynamic";

const LINK = "flex min-h-11 items-center gap-2 font-semibold hover:underline";

// pnpm dev ghi thẳng vào src/data và public/ của apps/catalogue; chế độ máy chủ ghi database và phải đăng nhập.
// Trang trả về các khối nằm liền nhau (fragment): khoảng cách giữa các khối đặt ở đây, một chỗ cho mọi trang.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const links = (
    <>
      <a href={publicUrl()} className={LINK}>
        <Icon name="external-link" className="size-5" />
        Xem trang khách
      </a>
      {serverMode() ? (
        <form action={signOut}>
          <button type="submit" className={LINK}>
            <Icon name="log-out" className="size-5" />
            Đăng xuất
          </button>
        </form>
      ) : null}
    </>
  );
  return (
    <AdminShell links={links}>
      <Container className="flex flex-col gap-6 py-6 lg:gap-8 lg:py-8 print:block print:p-0">
        {temporaryDb() ? (
          <Alert tone="warning" className="print:hidden">
            Bản xem thử: dữ liệu nhập ở đây sẽ mất khi máy chủ khởi động lại. Đừng ghi đơn thật.
          </Alert>
        ) : null}
        {children}
      </Container>
    </AdminShell>
  );
}
