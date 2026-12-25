"use client";

import { useActionState, useState } from "react";
import { saveInvoiceAction } from "@/app/admin/_actions/invoices";
import { MoneyInput } from "@/components/sales/MoneyInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { FormState } from "@/lib/admin/form";
import { moneyText } from "@/lib/sales/money";

/** Ghi số, ngày, số tiền và đính kèm PDF của hoá đơn điện tử đã phát hành. */
export function InvoiceForm({ orderId, total, today }: { orderId: number; total: number; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveInvoiceAction, null);
  const [amount, setAmount] = useState(moneyText(total));
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-3xl flex-col gap-6">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Input big label="Số hoá đơn" name="number" autoComplete="off" defaultValue={state?.values.number ?? ""} error={state?.errors.number} hint="Ghi cả ký hiệu nếu cần, ví dụ 1C26TTH 00000123." />
        <Input big label="Ngày trên hoá đơn" name="issuedOn" type="date" defaultValue={state?.values.issuedOn ?? today} error={state?.errors.issuedOn} />
        <MoneyInput label="Số tiền trên hoá đơn" name="amount" value={amount} onChange={setAmount} error={state?.errors.amount} words={false} hint="Gồm cả thuế, nếu khác tiền đơn thì sửa lại." />
        <Input big label="File PDF hoá đơn" name="file" type="file" accept="application/pdf" error={state?.errors.file} hint="Có thể bỏ trống. Tối đa 8 MB." />
      </div>
      <div>
        <Button variant="dark" size="sale" type="submit" disabled={pending}>
          Lưu hoá đơn
        </Button>
      </div>
    </form>
  );
}
