"use client";

import { cn } from "catalogue/cn";
import { Button } from "@/components/ui/Button";
import { Money } from "@/components/ui/Money";
import { saleNumbers, type SaleState } from "@/lib/sales/sale-state";

interface Props {
  customerName: string | null;
  state: SaleState;
  saving: boolean;
  /** Lỗi khi gửi (mất mạng, hết phiên): nằm yên cạnh nút tới lần bấm sau. */
  failure: string | null;
  onSubmit: () => void;
}

/** Kết quả của ô Khách trả: còn nợ thêm, trả đủ, thối lại hay trừ vào nợ. */
function Balance({ state }: { state: SaleState }) {
  const { total, change, debtChange } = saleNumbers(state);
  const [tone, text, amount]: [string, string, number] =
    debtChange > 0
      ? ["text-danger", "Còn nợ thêm: ", debtChange]
      : debtChange < 0
        ? ["text-brand-navy", "Trừ vào nợ: ", -debtChange]
        : change > 0
          ? ["text-brand-navy", "Tiền thừa trả khách: ", change]
          : ["text-success", total > 0 ? "Trả đủ, không nợ thêm" : "", 0];
  return (
    <p className={cn("text-sale-lg font-bold tabular-nums empty:hidden", tone)} aria-live="polite">
      {text}
      {amount ? <Money value={amount} /> : null}
    </p>
  );
}

/**
 * Nút chốt đơn, chỉ có một, luôn thấy: điện thoại là thanh dính đáy màn hình kèm tóm tắt một dòng, máy tính là chân
 * cột phải. Không hỏi lại "Bạn có chắc không?".
 */
export function SaleBar({ customerName, state, saving, failure, onSubmit }: Props) {
  const { total } = saleNumbers(state);
  return (
    <div className="flex flex-col gap-3 bg-ground max-lg:bar-bottom max-lg:px-4 max-lg:py-3 max-lg:lift-footer lg:rounded-card lg:p-4 lg:lift-footer">
      {failure ? (
        <p role="alert" className="font-semibold text-danger">
          {failure}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-stretch">
        <div>
          <p className="font-semibold tabular-nums lg:hidden" data-testid="tom-tat">
            {customerName ?? "Chưa chọn khách"}, {state.lines.length} món, <Money value={total} />
          </p>
          <Balance state={state} />
        </div>
        <Button variant="primary" size="lg" icon="printer" onClick={onSubmit} disabled={saving} aria-busy={saving} className="lg:w-full">
          {saving ? "Đang lưu" : "Xong, in phiếu"}
        </Button>
      </div>
    </div>
  );
}
