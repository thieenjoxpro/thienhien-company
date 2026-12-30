"use client";

import { docSoThanhChu, formatNumber, formatPrice } from "@thien-hien/shared";
import { useRef, type Dispatch } from "react";
import { flushSync } from "react-dom";
import { ChoiceButton, choice } from "@/components/ui/Choice";
import { Money } from "@/components/ui/Money";
import { appendThousand, cashOptions, moneyText } from "@/lib/sales/money";
import { PAY_METHOD, type OrderErrors, type PayMethod } from "@/lib/sales/order";
import { saleNumbers, type SaleAction, type SaleState } from "@/lib/sales/sale-state";
import { MoneyInput } from "./MoneyInput";

interface Props {
  state: SaleState;
  errors: OrderErrors;
  /** Khách có sổ nợ (không phải khách vãng lai): phần đưa dư được trừ vào nợ thay vì thối lại. */
  hasLedger: boolean;
  dispatch: Dispatch<SaleAction>;
}

/** Tiền của đơn: tiền hàng, giảm giá, khách cần trả, khách đưa bao nhiêu. Còn nợ hay tiền thừa nằm ở SaleBar. */
export function PaymentBox({ state, errors, hasLedger, dispatch }: Props) {
  const { subtotal, total, given } = saleNumbers(state);
  const mode = state.paidMode;
  const givenText = mode === "custom" ? state.paid : moneyText(given);
  // chuyển khoản thì khách chuyển đúng số, chỉ tiền mặt mới đưa tờ chẵn rồi lấy tiền thừa
  const notes = state.method === "tien-mat" ? cashOptions(total) : [];
  const quick = useRef<HTMLDivElement>(null);
  // Chạm xong thì thanh chốt có thể cao thêm một dòng và hai nút "đưa dư" hiện ra bên dưới: vẽ xong thì kéo cả cụm lên khỏi thanh chốt
  const tap = (action: SaleAction) => {
    flushSync(() => dispatch(action));
    quick.current?.scrollIntoView({ block: "nearest" });
  };
  return (
    <>
      <p className="flex justify-between gap-3 tabular-nums">
        <span>Tiền hàng ({state.lines.length} món)</span>
        <Money value={subtotal} className="font-semibold" />
      </p>
      <MoneyInput label="Giảm giá" layout="side" value={state.discount} onChange={(text) => dispatch({ type: "discount", text })} error={errors.discount} />
      <div className="border-y border-line py-2">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-bold text-brand-navy">
          <span>Khách cần trả</span>
          <span className="text-sale-total tabular-nums" data-testid="tong-tien">
            {formatPrice(total)}
          </span>
        </p>
        <p className="text-meta text-ink-muted">{docSoThanhChu(total)}</p>
      </div>
      <MoneyInput label="Khách trả" layout="side" value={givenText} onChange={(text) => dispatch({ type: "paid", text })} error={errors.paid} words={mode === "custom"} />
      <div role="group" aria-label="Cách trả" className="flex flex-wrap gap-2">
        {(Object.keys(PAY_METHOD) as PayMethod[]).map((method) => (
          <ChoiceButton key={method} size="sm" active={state.method === method} onClick={() => dispatch({ type: "method", method })} className="grow">
            {PAY_METHOD[method]}
          </ChoiceButton>
        ))}
      </div>
      <div ref={quick} className="flex flex-col gap-3 max-lg:scroll-mb-44">
        <div role="group" aria-label="Chọn nhanh số tiền" className="flex flex-wrap gap-2">
          <ChoiceButton size="sm" active={mode === "full"} onClick={() => tap({ type: "paidMode", mode: "full" })}>
            Trả đủ
          </ChoiceButton>
          <ChoiceButton size="sm" active={mode === "none"} onClick={() => tap({ type: "paidMode", mode: "none" })}>
            Chưa trả
          </ChoiceButton>
          <button type="button" className={choice(false, "sm")} onClick={() => tap({ type: "paid", text: appendThousand(givenText) })} aria-label="Thêm 000">
            000
          </button>
          {notes.map((amount) => (
            <ChoiceButton key={amount} size="sm" active={mode === "custom" && given === amount} onClick={() => tap({ type: "paid", text: moneyText(amount) })} className="tabular-nums">
              {formatNumber(amount)}
            </ChoiceButton>
          ))}
        </div>
        {given > total && hasLedger ? (
          <div role="group" aria-label="Phần khách đưa dư" className="flex flex-wrap gap-2">
            <ChoiceButton size="sm" active={!state.keepChange} onClick={() => tap({ type: "keepChange", keep: false })}>
              Trả lại khách
            </ChoiceButton>
            <ChoiceButton size="sm" active={state.keepChange} onClick={() => tap({ type: "keepChange", keep: true })}>
              Trừ vào nợ
            </ChoiceButton>
          </div>
        ) : null}
      </div>
    </>
  );
}
