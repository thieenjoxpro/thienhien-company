"use client";

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useQuoteStore } from "@/lib/quote-store";

/**
 * Dải cuối lưới mẫu và cuối trang trưng bày. Nền sáng: ngay trên là thẻ hàng, ngay dưới là chân trang tối.
 * Chưa chọn mẫu nào thì chỉ cách chọn, không mời mở một danh sách trống.
 */
export function QuoteStrip() {
  const count = useQuoteStore((state) => (state.hasHydrated ? state.items.length : 0));
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-5 sm:flex-nowrap">
      <div className="flex min-w-0 items-center gap-4">
        {count ? (
          <span aria-hidden className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-tag bg-accent px-2 font-display text-price text-on-accent">{count}</span>
        ) : (
          <ClipboardList size={28} strokeWidth={1.8} aria-hidden className="shrink-0 text-ink-muted" />
        )}
        <div>
          <p className="text-body font-bold">
            {count ? (
              <>
                <span className="sr-only">{count} </span>mẫu trong danh sách
              </>
            ) : (
              "Chưa có mẫu nào trong danh sách hỏi giá"
            )}
          </p>
          <p className="text-small text-ink-muted">{count ? "Ghi số lượng rồi gửi qua Zalo, xưởng báo giá sỉ." : "Mở mẫu cần mua rồi bấm Thêm vào hỏi giá."}</p>
        </div>
      </div>
      {count ? (
        <Button asChild variant="dark" size="md" className="shrink-0">
          <Link href="/hoi-gia">Xem danh sách hỏi giá</Link>
        </Button>
      ) : null}
    </div>
  );
}
