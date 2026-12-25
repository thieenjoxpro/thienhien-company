import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { Container } from "@/components/ui/Container";
import { signOut } from "@/app/dang-nhap/actions";
import { requireAdmin } from "@/lib/admin/guard";
import { serverMode } from "@/lib/server/mode";

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s | Quản trị Thiện Hiền" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

// Khu quản trị: pnpm dev ghi thẳng vào src/data và public/; chế độ máy chủ ghi database và phải đăng nhập.
// Bản build thường (Vercel) không có trang này.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="border-b border-line print:hidden">
        <Container className="flex flex-col gap-2 py-3">
          <div className="flex items-center gap-x-6">
            <Link href="/admin" className="flex min-h-11 grow items-center text-lead font-semibold">
              Xưởng Thiện Hiền
            </Link>
            <Link href="/" className="flex min-h-11 items-center text-ink-muted underline underline-offset-4">
              Xem site
            </Link>
            {serverMode() ? (
              <form action={signOut}>
                <button type="submit" className="flex min-h-11 items-center text-ink-muted underline underline-offset-4">
                  Đăng xuất
                </button>
              </form>
            ) : null}
          </div>
          <AdminNav />
        </Container>
      </header>
      <main id="noi-dung">
        <Container className="py-8 lg:py-12 print:p-0">{children}</Container>
      </main>
    </>
  );
}
