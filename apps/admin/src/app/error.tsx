"use client";

import { BrokenPage } from "@/components/admin/BrokenPage";

/** Trang ngoài khung menu (bán hàng, phiếu in, đăng nhập): tự có nền và lề. */
export default function ErrorPage(props: { error: unknown; retry: () => void }) {
  return (
    <main id="noi-dung" className="flex min-h-dvh flex-col justify-center bg-surface px-4 py-8 text-sale">
      <BrokenPage {...props} />
    </main>
  );
}
