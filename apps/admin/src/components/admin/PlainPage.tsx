import type { ReactNode } from "react";
import { LogoMark } from "catalogue/LogoMark";
import { Card } from "@/components/ui/Card";
import { BRAND } from "@/lib/brand";

/** Trang không có menu (đăng nhập, không tìm thấy): một thẻ giữa nền xám, logo ở trên. */
export function PlainPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="noi-dung" className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-surface px-4 py-8 text-sale">
      <p className="flex items-center gap-3 text-heading">
        <LogoMark className="size-12" />
        {BRAND}
      </p>
      <Card className="flex w-full max-w-md flex-col gap-6">
        <h1 className="text-title">{title}</h1>
        {children}
      </Card>
    </main>
  );
}
