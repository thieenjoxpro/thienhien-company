import type { ReactNode } from "react";
import { LogoMark } from "catalogue/LogoMark";
import { Card } from "@/components/ui/Card";
import { cn } from "catalogue/cn";
import { BRAND } from "@/lib/brand";
import { largeType } from "@/lib/server/display";
import { TypeSwitch } from "./TypeSwitch";

/** Trang không có menu (đăng nhập, không tìm thấy): một thẻ giữa nền xám, logo ở trên. */
export async function PlainPage({ title, children }: { title: string; children: ReactNode }) {
  const large = await largeType();
  return (
    <main id="noi-dung" className={cn("flex min-h-dvh flex-col items-center justify-center gap-6 bg-surface px-4 py-8 text-sale", large && "large-type")}>
      <p className="flex items-center gap-3 text-heading">
        <LogoMark className="size-12" />
        {BRAND}
      </p>
      <Card className="flex w-full max-w-md flex-col gap-6">
        <h1 className="text-title">{title}</h1>
        {children}
      </Card>
      <TypeSwitch large={large} />
    </main>
  );
}
