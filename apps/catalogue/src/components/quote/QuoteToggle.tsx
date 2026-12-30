"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { useQuoteStore } from "@/lib/quote-store";

/**
 * Nút trên thẻ sản phẩm: thêm 1 đơn vị vào danh sách hỏi giá, bấm lần nữa thì bỏ ra (aria-pressed).
 * Ở màn hình 360px thẻ chỉ rộng 158px nên chữ phải gọn mới đủ một dòng: dưới 1024px bỏ dấu cộng, thêm rồi thì chỉ hiện "Đã thêm".
 */
export function QuoteToggle({ sku, name }: { sku: string; name: string }) {
  const added = useQuoteStore((state) => state.hasHydrated && state.items.some((item) => item.sku === sku));
  const add = useQuoteStore((state) => state.add);
  const remove = useQuoteStore((state) => state.remove);
  return (
    <button
      type="button"
      aria-pressed={added}
      onClick={() => (added ? remove(sku) : add(sku, 1))}
      className={cn(
        "mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-btn border-2 border-ink text-small font-semibold whitespace-nowrap max-sm:text-label",
        added ? "bg-ink text-on-ink" : "bg-ground text-ink hover:bg-surface",
      )}
    >
      {added ? <Check size={16} strokeWidth={2.4} aria-hidden className="m-pop" /> : <Plus size={16} strokeWidth={2.4} aria-hidden className="max-lg:hidden" />}
      <span>
        {added ? "Đã thêm" : "Thêm vào hỏi giá"}
        {added ? <span className="sr-only"> vào hỏi giá</span> : null}
      </span>
      <span className="sr-only">: {name}</span>
    </button>
  );
}
