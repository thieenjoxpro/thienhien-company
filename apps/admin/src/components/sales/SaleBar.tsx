"use client";

import { formatPrice } from "@thien-hien/shared";
import { Button } from "@/components/ui/Button";

interface Props {
  customerName: string | null;
  count: number;
  total: number;
  paid: number;
  saving: boolean;
  /** Lỗi khi gửi (mất mạng, hết phiên): nằm yên trên thanh tới lần bấm sau. */
  failure: string | null;
  onSubmit: () => void;
}

/** Thanh chốt đơn dính đáy màn hình: tóm tắt một dòng và một nút chính. Không hỏi lại "Bạn có chắc không?". */
export function SaleBar({ customerName, count, total, paid, saving, failure, onSubmit }: Props) {
  const change = total - paid;
  const parts = [
    customerName ?? "Chưa chọn khách",
    `${count} món`,
    formatPrice(total),
    `trả ${formatPrice(paid)}`,
    change > 0 ? `còn nợ ${formatPrice(change)}` : change < 0 ? `trả dư ${formatPrice(-change)}` : null,
  ].filter(Boolean);
  return (
    <div className="bar-bottom bg-ground lift-footer lg:left-64">
      {failure ? (
        <p role="alert" className="mx-auto max-w-page px-4 pt-3 font-semibold text-danger lg:px-8">
          {failure}
        </p>
      ) : null}
      <div className="mx-auto flex max-w-page flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <p className="font-semibold tabular-nums" aria-live="polite" data-testid="tom-tat">
          {parts.join(" · ")}
        </p>
        <Button variant="primary" size="lg" onClick={onSubmit} disabled={saving} aria-busy={saving}>
          {saving ? "Đang lưu" : "Xong, in phiếu"}
        </Button>
      </div>
    </div>
  );
}
