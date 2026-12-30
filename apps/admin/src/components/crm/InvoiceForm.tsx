"use client";

import { useState } from "react";
import { saveInvoiceAction } from "@/actions/invoices";
import { MoneyInput } from "@/components/sales/MoneyInput";
import { Button } from "@/components/ui/Button";
import { GroupError, Input } from "@/components/ui/Field";
import { FileInput } from "@/components/ui/FileInput";
import { useFormAction } from "@/components/ui/use-form-action";
import { pdfProblem } from "@/lib/admin/upload-file";
import { moneyText } from "@/lib/sales/money";

/** Ghi số, ngày, số tiền và đính kèm PDF của hoá đơn điện tử đã phát hành. */
export function InvoiceForm({ orderId, total, today }: { orderId: number; total: number; today: string }) {
  const [state, action, pending] = useFormAction(saveInvoiceAction);
  const [amount, setAmount] = useState(moneyText(total));
  // Trình duyệt không giữ file khi form dựng lại sau lần báo lỗi: nhắc chọn lại, kẻo hoá đơn lưu mà thiếu PDF
  const [file, setFile] = useState<{ name: string; nonce: number | undefined } | null>(null);
  const dropped = file && file.nonce !== state?.nonce ? `Chọn lại file ${file.name} trước khi bấm lưu lần nữa.` : undefined;
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Input label="Số hoá đơn" name="number" autoComplete="off" defaultValue={state?.values.number ?? ""} error={state?.errors.number} hint="Ghi cả ký hiệu nếu cần, ví dụ 1C26TTH 00000123." />
        <Input label="Ngày trên hoá đơn" name="issuedOn" type="date" defaultValue={state?.values.issuedOn ?? today} error={state?.errors.issuedOn} />
        <MoneyInput label="Số tiền trên hoá đơn" name="amount" value={amount} onChange={setAmount} error={state?.errors.amount} words={false} hint="Gồm cả thuế, nếu khác tiền đơn thì sửa lại." />
        <FileInput
          label="File PDF hoá đơn"
          name="file"
          accept="application/pdf"
          check={pdfProblem}
          error={state?.errors.file ?? dropped}
          hint="Có thể bỏ trống. Tối đa 8 MB."
          onFile={(picked) => setFile(picked ? { name: picked.name, nonce: state?.nonce } : null)}
        />
      </div>
      <GroupError message={state?.errors.form} />
      <div className="action-row">
        <Button variant="primary" size="lg" type="submit" disabled={pending}>
          Lưu hoá đơn
        </Button>
      </div>
    </form>
  );
}
