"use client";

import { useActionState, useState } from "react";
import { addExpenseAction } from "@/actions/expenses";
import { MoneyInput } from "@/components/sales/MoneyInput";
import { Button } from "@/components/ui/Button";
import { ChoiceRadio } from "@/components/ui/Choice";
import { GroupError, Input } from "@/components/ui/Field";
import type { FormState } from "@/lib/admin/form";
import { EXPENSE_CATEGORIES } from "@/lib/sales/expenses";

/** Ghi một khoản chi: chạm nhóm, gõ tiền, lưu. Ngày để sẵn hôm nay. */
export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpenseAction, null);
  const [amount, setAmount] = useState("");
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-6">
      <fieldset>
        <legend className="mb-2 font-semibold">Chi cho việc gì</legend>
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
          {Object.entries(EXPENSE_CATEGORIES).map(([key, label]) => (
            <ChoiceRadio key={key} name="category" value={key} defaultChecked={state?.values.category === key}>
              {label}
            </ChoiceRadio>
          ))}
        </div>
        <GroupError message={state?.errors.category} />
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-2">
        <MoneyInput label="Số tiền đã chi" name="amount" value={amount} onChange={setAmount} error={state?.errors.amount} />
        <Input label="Ngày chi" name="on" type="date" defaultValue={state?.values.on ?? today} error={state?.errors.on} />
      </div>
      <Input label="Ghi chú (có thể bỏ trống)" name="note" autoComplete="off" maxLength={200} defaultValue={state?.values.note ?? ""} />
      <div className="action-row">
        <Button variant="primary" size="lg" type="submit" disabled={pending}>
          Lưu khoản chi
        </Button>
      </div>
    </form>
  );
}
