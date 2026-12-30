"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, ViewTransition } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useQuoteStore } from "@/lib/quote-store";
import type { QuoteProduct } from "@/lib/quote-ui";
import { QuoteRow } from "./QuoteRow";
import { QuoteSend, type QuoteContact } from "./QuoteSend";

interface Props {
  products: QuoteProduct[];
  contact: QuoteContact;
  onNavigate?: () => void;
  /** Trang /hoi-gia trên máy tính: phần gửi đứng cột phải, không phải cuộn hết danh sách mới thấy nút. */
  split?: boolean;
}

/** Nội dung danh sách hỏi giá (design V2), dùng ở popup và trang /hoi-gia: các mẫu với số lượng, xoá hết, phần gửi. */
export function QuotePanel({ products, contact, onNavigate, split = false }: Props) {
  const { items: liveItems, hasHydrated, clear, keepOnly } = useQuoteStore();
  // Mẫu đã chọn hôm trước nay không còn bán: bỏ khỏi danh sách đã lưu, kẻo header đếm 4 mà ở đây chỉ có 3
  useEffect(() => {
    if (hasHydrated) keepOnly(products.map((product) => product.sku));
  }, [hasHydrated, products, keepOnly]);
  // Store đổi đồng bộ, không phải transition; đọc giá trị trễ để <ViewTransition> của từng hàng chạy enter, exit
  const items = useDeferredValue(liveItems);

  if (!hasHydrated) return <p className="py-8">Đang mở danh sách hỏi giá.</p>;
  const rows = items.flatMap((item) => {
    const product = products.find((p) => p.sku === item.sku);
    return product ? [{ product, qty: item.qty }] : [];
  });
  if (!rows.length) {
    return (
      <div className="flex flex-col items-start gap-2 py-6">
        <p className="text-lead font-bold">Chưa có mẫu nào trong danh sách</p>
        <p className="mb-4 text-ink-muted">Mở mẫu cần mua rồi bấm Thêm vào hỏi giá, mẫu đó sẽ hiện ở đây.</p>
        <Button asChild variant="dark">
          <Link href="/san-pham" onClick={onNavigate}>
            Xem mẫu
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4", split && "lg:grid lg:grid-cols-3 lg:items-start lg:gap-8 xl:gap-12")}>
      <div className={cn(split && "lg:col-span-2")}>
        <ul className={cn(split && "border-t border-line")}>
          {rows.map(({ product, qty }) => (
            // Mẫu bỏ trượt ra, các hàng còn lại dồn lên theo tên riêng
            <ViewTransition key={product.sku} name={`hang-${product.sku}`} enter="row-in" exit="row-out">
              <QuoteRow product={product} qty={qty} onNavigate={onNavigate} />
            </ViewTransition>
          ))}
        </ul>
        <button type="button" onClick={clear} className="flex min-h-11 items-center text-small font-semibold text-ink-muted underline underline-offset-4">
          Xoá hết
        </button>
      </div>
      <QuoteSend lines={rows.map(({ product: { sku, name, spec, unit }, qty }) => ({ sku, name, spec, qty, unit }))} contact={contact} />
    </div>
  );
}
