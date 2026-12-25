"use client";

import { docSoThanhChu, formatPrice } from "@thien-hien/shared";
import { cn } from "catalogue/cn";
import { Section } from "@/components/ui/Card";
import { ChoiceButton, choice } from "@/components/ui/Choice";
import { moneyText } from "@/lib/sales/money";
import type { PaidMode } from "@/lib/sales/sale-state";
import { MoneyInput } from "./MoneyInput";

interface Props {
  subtotal: number;
  total: number;
  paid: number;
  discountText: string;
  paidText: string;
  paidMode: PaidMode;
  errors: Record<string, string>;
  onDiscount: (text: string) => void;
  onPaid: (text: string) => void;
  onPaidMode: (mode: PaidMode) => void;
  onThousand: () => void;
}

/** Giảm giá, tổng tiền, khách trả; mỗi ô tiền có số bằng chữ ngay dưới. */
export function PaymentBox({ subtotal, total, paid, discountText, paidText, paidMode, errors, onDiscount, onPaid, onPaidMode, onThousand }: Props) {
  const change = total - paid;
  return (
    <Section id="buoc-tien" title="Tiền" card>
      <p className="tabular-nums">Tiền hàng: {formatPrice(subtotal)}</p>
      <MoneyInput label="Giảm giá (nếu có)" value={discountText} onChange={onDiscount} error={errors.discount} />
      <div className="rounded-input bg-surface p-4">
        <p className="font-semibold">Tổng tiền</p>
        <p className="text-sale-total font-bold tabular-nums" data-testid="tong-tien">
          {formatPrice(total)}
        </p>
        <p className="text-ink-muted">{docSoThanhChu(total)}</p>
      </div>
      <MoneyInput label="Khách trả" value={paidMode === "full" ? moneyText(total) : paidMode === "none" ? "" : paidText} onChange={onPaid} error={errors.paid}>
        <button type="button" className={choice(false)} onClick={onThousand} aria-label="Thêm 000">
          000
        </button>
        <ChoiceButton active={paidMode === "full"} onClick={() => onPaidMode("full")}>
          Trả đủ
        </ChoiceButton>
        <ChoiceButton active={paidMode === "none"} onClick={() => onPaidMode("none")}>
          Chưa trả
        </ChoiceButton>
      </MoneyInput>
      <p className={cn("text-sale-lg font-bold tabular-nums", change > 0 ? "text-danger" : "text-success")} aria-live="polite">
        {change > 0 ? `Còn nợ thêm: ${formatPrice(change)}` : change < 0 ? `Trả dư: ${formatPrice(-change)}` : "Trả đủ, không nợ thêm"}
      </p>
    </Section>
  );
}
