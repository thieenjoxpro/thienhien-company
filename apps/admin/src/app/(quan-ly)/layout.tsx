import type { ReactNode } from "react";
import { Container } from "catalogue/ui/Container";
import { serverMode } from "catalogue/server/mode";
import { signOut } from "@/app/dang-nhap/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin/guard";
import { publicUrl } from "@/lib/brand";

export const dynamic = "force-dynamic";

const FOOT_LINK = "flex min-h-11 items-center text-ink-muted underline underline-offset-4";

// pnpm dev ghi thẳng vào src/data và public/ của apps/catalogue; chế độ máy chủ ghi database và phải đăng nhập.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="lg:flex">
      <AdminNav>
        <a href={publicUrl()} className={FOOT_LINK}>
          Xem trang khách
        </a>
        {serverMode() ? (
          <form action={signOut}>
            <button type="submit" className={FOOT_LINK}>
              Đăng xuất
            </button>
          </form>
        ) : null}
      </AdminNav>
      <main id="noi-dung" className="min-w-0 grow">
        <Container className="py-8 lg:py-12 print:p-0">{children}</Container>
      </main>
    </div>
  );
}
