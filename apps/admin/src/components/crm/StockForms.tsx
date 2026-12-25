"use client";

import { useActionState } from "react";
import { countStockAction, setMinimumAction } from "@/actions/stock";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import type { FormState } from "@/lib/admin/form";
import { quantityText } from "@/lib/sales/money";

interface Props {
  sku: string;
  unit: string;
}

/** Đếm lại kho: ghi số đếm được, máy tự tính phần chênh. */
export function CountForm({ sku, unit }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(countStockAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="sku" value={sku} />
      <Input
        label={`Số đếm được (${unit})`}
        name="counted"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={state?.values.counted ?? ""}
        error={state?.errors.counted}
        hint="Phần chênh với sổ được ghi vào lịch sử."
      />
      <div className="action-row">
        <Button variant="secondary" type="submit" disabled={pending}>
          Lưu số đếm
        </Button>
      </div>
    </form>
  );
}

/** Mức tối thiểu: tồn xuống dưới mức này thì Tổng quan nhắc làm thêm. */
export function MinimumForm({ sku, unit, minimum }: Props & { minimum: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setMinimumAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="sku" value={sku} />
      <Input
        label={`Luôn giữ ít nhất (${unit})`}
        name="minimum"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={state?.values.minimum ?? (minimum > 0 ? quantityText(minimum) : "")}
        error={state?.errors.minimum}
        hint="Dưới mức này thì được nhắc làm thêm. Để trống là không nhắc."
      />
      <div className="action-row">
        <Button variant="secondary" type="submit" disabled={pending}>
          Lưu mức này
        </Button>
      </div>
    </form>
  );
}
