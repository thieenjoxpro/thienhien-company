"use client";

import { useActionState, useState } from "react";
import { addExpenseAction } from "@/actions/expenses";
import { GroupError } from "@/components/admin/Field";
import { MoneyInput } from "@/components/sales/MoneyInput";
import { Button } from "catalogue/ui/Button";
import { Input } from "catalogue/ui/Input";
import type { FormState } from "@/lib/admin/form";
import { EXPENSE_CATEGORIES } from "@/lib/sales/expenses";

/** Ghi một khoản chi: chạm nhóm, gõ tiền, lưu. Ngày để sẵn hôm nay. */
export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpenseAction, null);
  const [amount, setAmount] = useState("");
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-3xl flex-col gap-6">
      <fieldset>
        <legend className="mb-2 font-semibold">Chi cho việc gì</legend>
        <div className="flex flex-wrap gap-3">
          {Object.entries(EXPENSE_CATEGORIES).map(([key, label]) => (
            <label key={key} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-btn border-2 border-ink-muted px-4 font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-on-ink">
              <input type="radio" name="category" value={key} defaultChecked={state?.values.category === key} className="size-5" />
              {label}
            </label>
          ))}
        </div>
        <GroupError message={state?.errors.category} />
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-2">
        <MoneyInput label="Số tiền đã chi" name="amount" value={amount} onChange={setAmount} error={state?.errors.amount} />
        <Input big label="Ngày chi" name="on" type="date" defaultValue={state?.values.on ?? today} error={state?.errors.on} />
      </div>
      <Input big label="Ghi chú (có thể bỏ trống)" name="note" autoComplete="off" maxLength={200} defaultValue={state?.values.note ?? ""} />
      <div>
        <Button variant="dark" size="xl" type="submit" disabled={pending}>
          Lưu khoản chi
        </Button>
      </div>
    </form>
  );
}
