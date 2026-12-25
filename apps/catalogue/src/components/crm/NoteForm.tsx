"use client";

import { useActionState } from "react";
import { addNoteAction } from "@/app/admin/_actions/customers";
import { Textarea } from "@/components/admin/Field";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { FormState } from "@/lib/admin/form";

/** Ghi chú về khách. Có ngày hẹn thì tới ngày sẽ hiện ở Tổng quan. */
export function NoteForm({ customerId }: { customerId: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addNoteAction, null);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-xl flex-col gap-4">
      <input type="hidden" name="customerId" value={customerId} />
      <Textarea big label="Nội dung cần nhớ" name="body" rows={2} defaultValue={state?.values.body ?? ""} error={state?.errors.body} hint="Ví dụ: hẹn trả hết trước Tết, giao hàng sau 5 giờ chiều." />
      <Input big label="Ngày hẹn (có thể bỏ trống)" name="remindOn" type="date" defaultValue={state?.values.remindOn ?? ""} error={state?.errors.remindOn} />
      <div>
        <Button variant="outline" size="sale" type="submit" disabled={pending}>
          Lưu ghi chú
        </Button>
      </div>
    </form>
  );
}
