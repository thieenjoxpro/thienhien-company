"use client";

import { useActionState, useState } from "react";
import { addPaymentAction } from "@/actions/sales-admin";
import { Button } from "@/components/ui/Button";
import { ChoiceRadio } from "@/components/ui/Choice";
import type { FormState } from "@/lib/admin/form";
import { PAY_METHOD } from "@/lib/sales/order";
import { MoneyInput } from "./MoneyInput";
import { TextField } from "./TextField";

/** Thu nợ: số tiền khách trả thêm, có số bằng chữ ngay dưới ô. */
export function PaymentForm({ customerId }: { customerId: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addPaymentAction, null);
  const [amount, setAmount] = useState(state?.values.amount ?? "");
  const [note, setNote] = useState(state?.values.note ?? "");
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="customerId" value={customerId} />
      <MoneyInput label="Khách trả nợ" name="amount" value={amount} onChange={setAmount} error={state?.errors.amount} />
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
      <div className="action-row">
        <Button variant="primary" size="lg" type="submit" disabled={pending}>
          {pending ? "Đang lưu" : "Lưu khoản trả"}
        </Button>
      </div>
    </form>
  );
}
