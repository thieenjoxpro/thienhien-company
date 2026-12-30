"use client";

import { useRef, useState, useTransition } from "react";
import { addCustomer } from "@/actions/sales";
import { Button } from "@/components/ui/Button";
import { ChoiceRadio } from "@/components/ui/Choice";
import { GroupError } from "@/components/ui/Field";
import { newKey } from "@/lib/sales/client-key";
import type { CustomerKind, SaleCustomer } from "@/lib/sales/types";
import { TextField } from "./TextField";

interface Props {
  initialName: string;
  initialPhone: string;
  onDone: (customer: SaleCustomer) => void;
  onCancel: () => void;
}

const KINDS: [CustomerKind, string][] = [
  ["si", "Khách sỉ (ghi nợ được)"],
  ["le", "Khách lẻ"],
];

/** Thêm khách ngay trong màn bán hàng (không mở hộp thoại). */
export function NewCustomerForm({ initialName, initialPhone, onDone, onCancel }: Props) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [kind, setKind] = useState<CustomerKind>("si");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const key = useRef<string | null>(null); // khoá của lần thêm: bấm lại sau lỗi mạng thì không thành hai khách

  const save = () =>
    start(async () => {
      key.current ??= newKey();
      try {
        const result = await addCustomer({ name, phone, kind }, key.current);
        if (result.ok) return onDone(result.customer);
        if (result.errors.saved) key.current = null; // đã biết khách cũ có rồi: bấm nữa là cố ý thêm
        setErrors(result.errors);
      } catch {
        setErrors({ saved: "Chưa rõ khách đã lưu chưa. Kiểm tra mạng rồi bấm lại, máy không ghi hai lần. Vẫn không được thì tải lại trang, đơn còn nguyên." });
      }
    });

  return (
    <div role="group" aria-labelledby="khach-moi" className="flex flex-col gap-4 rounded-input border border-line bg-surface p-4">
      <h3 id="khach-moi" className="text-sale-lg font-semibold">
        Khách mới
      </h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <TextField label="Tên khách" value={name} onChange={setName} error={errors.name} autoComplete="off" />
        <TextField label="Số điện thoại (có thể bỏ trống)" value={phone} onChange={setPhone} error={errors.phone} inputMode="tel" autoComplete="off" />
      </div>
      <div role="radiogroup" aria-label="Loại khách" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col">
        {KINDS.map(([value, label]) => (
          <ChoiceRadio key={value} name="loai-khach" value={value} checked={kind === value} onChange={() => setKind(value)}>
            {label}
          </ChoiceRadio>
        ))}
      </div>
      <GroupError {...(errors.saved && { message: errors.saved })} />
      <div className="action-row">
        <Button variant="secondary" icon="check" onClick={save} disabled={pending}>
          {pending ? "Đang lưu khách" : "Lưu khách này"}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Bỏ qua
        </Button>
      </div>
    </div>
  );
}
