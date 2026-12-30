"use client";

import { formatPrice } from "@thien-hien/shared";
import { useState } from "react";
import { cn } from "catalogue/cn";
import { addPaymentAction } from "@/actions/sales-admin";
import { Button } from "@/components/ui/Button";
import { ChoiceButton, ChoiceRadio } from "@/components/ui/Choice";
import { GroupError } from "@/components/ui/Field";
import { useFormAction } from "@/components/ui/use-form-action";
import { moneyText, parseMoney } from "@/lib/sales/money";
import { PAY_METHOD } from "@/lib/sales/order";
import { MoneyInput } from "./MoneyInput";
import { TextField } from "./TextField";

/** Trả xong thì còn nợ bao nhiêu: thấy ngay khi gõ thừa một số 0 hay thu nhầm người. */
function AfterPaying({ debt, amount }: { debt: number; amount: number }) {
  const left = debt - amount;
  return (
    <p aria-live="polite" className={cn("text-sale-lg font-bold tabular-nums", left > 0 ? "text-danger" : left < 0 ? "text-brand-navy" : "text-success")}>
      {left > 0 ? "Trả xong còn nợ " : left < 0 ? "Trả dư " : "Trả xong là hết nợ."}
      {left ? <span className="whitespace-nowrap">{formatPrice(Math.abs(left))}</span> : null}
    </p>
  );
}

/** Thu nợ: đang thu của ai, họ nợ bao nhiêu, khách trả bao nhiêu và trả xong còn lại bao nhiêu. */
export function PaymentForm({ customerId, name, debt, from }: { customerId: number; name: string; debt: number; from?: string | null }) {
  const [state, action, pending] = useFormAction(addPaymentAction);
  const [amount, setAmount] = useState(state?.values.amount ?? "");
  const [note, setNote] = useState(state?.values.note ?? "");
  const typed = parseMoney(amount);
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="tu" value={from ?? ""} />
      <p>
        <span className="block font-semibold wrap-anywhere">{name}</span>
        {debt > 0 ? (
          <>
            còn nợ <span className="text-sale-lg font-bold whitespace-nowrap text-danger tabular-nums">{formatPrice(debt)}</span>
          </>
        ) : debt < 0 ? (
          <>
            đang trả dư <span className="font-bold whitespace-nowrap tabular-nums">{formatPrice(-debt)}</span>
          </>
        ) : (
          "không nợ"
        )}
      </p>
      <MoneyInput label="Khách trả nợ" name="amount" value={amount} onChange={setAmount} error={state?.errors.amount}>
        {debt > 0 ? (
          <ChoiceButton active={typed === debt} onClick={() => setAmount(moneyText(debt))}>
            Trả hết
          </ChoiceButton>
        ) : null}
      </MoneyInput>
      {typed > 0 ? <AfterPaying debt={debt} amount={typed} /> : null}
      <fieldset>
        <legend className="mb-2 text-meta font-semibold">Khách trả bằng</legend>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(PAY_METHOD).map(([key, label]) => (
            <ChoiceRadio key={key} name="method" value={key} defaultChecked={key === (state?.values.method ?? "tien-mat")}>
              {label}
            </ChoiceRadio>
          ))}
        </div>
      </fieldset>
      <TextField label="Ghi chú (có thể bỏ trống)" name="note" value={note} onChange={setNote} placeholder="Ví dụ: con trai trả giúp" />
      <GroupError message={state?.errors.form} />
      <div className="action-row">
        <Button variant="primary" size="lg" type="submit" disabled={pending}>
          {pending ? "Đang lưu" : "Lưu khoản trả"}
        </Button>
      </div>
    </form>
  );
}
