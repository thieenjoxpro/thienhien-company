"use client";

import { countStockAction, setMinimumAction } from "@/actions/stock";
import { Button } from "@/components/ui/Button";
import { GroupError, Input } from "@/components/ui/Field";
import { useFormAction } from "@/components/ui/use-form-action";
import { quantityText } from "@/lib/sales/money";

interface Props {
  sku: string;
  unit: string;
}

/** Đếm lại kho: ghi số đếm được, máy tự tính phần chênh. */
export function CountForm({ sku, unit }: Props) {
  const [state, action, pending] = useFormAction(countStockAction);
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
      <GroupError message={state?.errors.form} />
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
  const [state, action, pending] = useFormAction(setMinimumAction);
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
      <GroupError message={state?.errors.form} />
      <div className="action-row">
        <Button variant="secondary" type="submit" disabled={pending}>
          Lưu mức này
        </Button>
      </div>
    </form>
  );
}
