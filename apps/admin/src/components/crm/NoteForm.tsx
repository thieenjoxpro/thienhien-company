"use client";

import { addNoteAction } from "@/actions/customers";
import { Button } from "@/components/ui/Button";
import { GroupError, Input, Textarea } from "@/components/ui/Field";
import { useFormAction } from "@/components/ui/use-form-action";

/** Ghi chú về khách. Có ngày hẹn thì tới ngày sẽ hiện ở Tổng quan. */
export function NoteForm({ customerId, from }: { customerId: number; from?: string | null }) {
  const [state, action, pending] = useFormAction(addNoteAction);
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="customerId" value={customerId} />
      <input type="hidden" name="tu" value={from ?? ""} />
      <Textarea label="Nội dung cần nhớ" name="body" rows={2} defaultValue={state?.values.body ?? ""} error={state?.errors.body} hint="Ví dụ: hẹn trả hết trước Tết, giao hàng sau 5 giờ chiều." />
      <Input label="Ngày hẹn (có thể bỏ trống)" name="remindOn" type="date" defaultValue={state?.values.remindOn ?? ""} error={state?.errors.remindOn} />
      <GroupError message={state?.errors.form} />
      <div className="action-row">
        <Button variant="secondary" type="submit" disabled={pending}>
          Lưu ghi chú
        </Button>
      </div>
    </form>
  );
}
