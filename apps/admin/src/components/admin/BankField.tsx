"use client";

import { useState } from "react";
import { Input, Select } from "@/components/ui/Field";
import { BANKS, OTHER_BANK } from "@/lib/sales/banks";

interface Props {
  /** Mã BIN đang lưu, rỗng là chưa có. */
  saved: string;
  /** Các ô vừa gửi lỗi, để điền lại. */
  values?: Record<string, string>;
  error?: string;
}

/** Chọn ngân hàng theo tên, form vẫn gửi mã BIN ở trường bankBin. Ngân hàng không có trong danh sách thì gõ mã. */
export function BankField({ saved, values, error }: Props) {
  const bin = values?.bankBin ?? saved;
  const [bank, setBank] = useState(values?.bank ?? (!bin || BANKS[bin] ? bin : OTHER_BANK));
  const other = bank === OTHER_BANK;
  return (
    <>
      <Select label="Ngân hàng" name="bank" value={bank} onChange={(event) => setBank(event.target.value)} error={other ? undefined : error}>
        <option value="">Chưa chọn</option>
        {Object.entries(BANKS).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
        <option value={OTHER_BANK}>Ngân hàng khác</option>
      </Select>
      {other ? (
        <Input label="Mã ngân hàng" name="bankBin" inputMode="numeric" autoComplete="off" defaultValue={BANKS[bin] ? "" : bin} error={error} hint="6 chữ số. Hỏi ngân hàng mã BIN để nhận chuyển khoản." />
      ) : (
        <input type="hidden" name="bankBin" value={bank} />
      )}
    </>
  );
}
