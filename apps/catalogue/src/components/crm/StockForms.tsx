"use client";

import { useActionState } from "react";
import { countStockAction, receiveStockAction, setMinimumAction } from "@/app/admin/_actions/stock";
import { Select } from "@/components/admin/Field";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { FormState } from "@/lib/admin/form";
import { quantityText } from "@/lib/sales/money";

interface Props {
  sku: string;
  unit: string;
}

export function SourceSelect({ value }: { value?: string }) {
  return (
    <Select big label="Hàng từ đâu" name="source" defaultValue={value ?? "xuong-lam"}>
      <option value="xuong-lam">Xưởng làm ra</option>
      <option value="mua-ve">Mua về</option>
    </Select>
  );
}

/** Nhập kho một mặt hàng: cộng thêm vào tồn. */
export function ReceiveForm({ sku, unit }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(receiveStockAction, null);
  const name = `q-${sku}`;
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="back" value="one" />
      <Input big label={`Số nhập thêm (${unit})`} name={name} inputMode="decimal" autoComplete="off" defaultValue={state?.values[name] ?? ""} error={state?.errors[name] ?? state?.errors.form} />
      <SourceSelect value={state?.values.source} />
      <Input big label="Ghi chú (có thể bỏ trống)" name="note" defaultValue={state?.values.note ?? ""} />
      <div>
        <Button variant="dark" size="sale" type="submit" disabled={pending}>
          Nhập kho
        </Button>
      </div>
    </form>
  );
}

/** Đếm lại kho: ghi số đếm được, máy tự tính phần chênh. */
export function CountForm({ sku, unit }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(countStockAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="sku" value={sku} />
      <Input
        big
        label={`Số đếm được (${unit})`}
        name="counted"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={state?.values.counted ?? ""}
        error={state?.errors.counted}
        hint="Phần chênh với sổ được ghi vào lịch sử."
      />
      <div>
        <Button variant="outline" size="sale" type="submit" disabled={pending}>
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
        big
        label={`Luôn giữ ít nhất (${unit})`}
        name="minimum"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={state?.values.minimum ?? (minimum > 0 ? quantityText(minimum) : "")}
        error={state?.errors.minimum}
        hint="Dưới mức này thì được nhắc làm thêm. Để trống là không nhắc."
      />
      <div>
        <Button variant="outline" size="sale" type="submit" disabled={pending}>
          Lưu mức này
        </Button>
      </div>
    </form>
  );
}
