"use client";

import { useActionState } from "react";
import { receiveStockAction } from "@/app/admin/_actions/stock";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { FormState } from "@/lib/admin/form";
import { formatNumber } from "@/lib/format";
import type { StockLevel } from "@/lib/sales/stock-status";
import { SourceSelect } from "./StockForms";

interface Props {
  groups: { name: string; items: StockLevel[] }[];
}

/** Phiếu nhập cuối ngày: gõ số vào mặt hàng nào làm xong, bấm lưu một lần. Ô trống là không nhập. */
export function ReceiveMany({ groups }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(receiveStockAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <SourceSelect value={state?.values.source} />
        <Input big label="Ghi chú (có thể bỏ trống)" name="note" defaultValue={state?.values.note ?? ""} />
      </div>
      {groups.map((group) => (
        <section key={group.name} aria-label={group.name}>
          <h2 className="mb-2 text-h3">{group.name}</h2>
          <ul className="border-t border-line">
            {group.items.map((item) => {
              const name = `q-${item.sku}`;
              const error = state?.errors[name];
              return (
                <li key={item.sku} className="border-b border-line py-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <label htmlFor={name} className="block font-semibold">
                        {item.name}
                      </label>
                      <p id={`${name}-ton`} className="text-ink-soft tabular-nums">
                        Đang có {formatNumber(item.quantity)} {item.unit}
                      </p>
                    </div>
                    <input
                      id={name}
                      name={name}
                      inputMode="decimal"
                      autoComplete="off"
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${name}-ton ${name}-loi` : `${name}-ton`}
                      defaultValue={state?.values[name] ?? ""}
                      className="h-12 w-24 shrink-0 rounded-btn border-2 border-ink-muted bg-ground px-3 text-sale tabular-nums"
                    />
                  </div>
                  {error ? (
                    <p id={`${name}-loi`} className="mt-2 font-semibold text-danger">
                      {error}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {state ? (
        <p role="alert" className="font-semibold text-danger">
          {state.errors.form ?? "Chưa lưu: sửa các ô báo đỏ rồi bấm lại."}
        </p>
      ) : null}
      <div>
        <Button variant="dark" size="xl" type="submit" disabled={pending}>
          {pending ? "Đang lưu" : "Lưu phiếu nhập"}
        </Button>
      </div>
    </form>
  );
}
