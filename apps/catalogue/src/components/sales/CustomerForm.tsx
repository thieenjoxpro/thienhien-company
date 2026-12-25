"use client";

import { useActionState, useId, useState } from "react";
import { saveCustomerAction } from "@/app/admin/_actions/customers";
import { Select, Textarea } from "@/components/admin/Field";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { FormState } from "@/lib/admin/form";
import { moneyText } from "@/lib/sales/money";
import type { CustomerKind } from "@/lib/sales/types";
import { MoneyInput } from "./MoneyInput";

interface Props {
  customer?: {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    kind: CustomerKind;
    company: string | null;
    taxCode: string | null;
    area: string | null;
    email: string | null;
    note: string | null;
    openingDebt: number;
    openingOn: string | null;
  };
  /** Khu vực đã dùng ở khách khác, để gõ vài chữ là chọn được và không viết mỗi nơi một kiểu. */
  areas: string[];
  today: string;
}

type TextName = "name" | "phone" | "address" | "company" | "taxCode" | "area" | "email" | "note";

/** Thêm hoặc sửa hồ sơ khách. Lỗi nằm dưới ô của nó. Chỉ tên là bắt buộc. */
export function CustomerForm({ customer, areas, today }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCustomerAction, null);
  const [debt, setDebt] = useState(moneyText(customer?.openingDebt ?? 0));
  const areaList = useId();
  const field = (name: TextName) => ({ name, defaultValue: state?.values[name] ?? customer?.[name] ?? "", error: state?.errors[name], autoComplete: "off" });
  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-3xl flex-col gap-8">
      {customer ? <input type="hidden" name="id" value={customer.id} /> : null}
      <div className="grid gap-6 sm:grid-cols-2">
        <Input big label="Tên khách" {...field("name")} />
        <Input big label="Số điện thoại" inputMode="tel" {...field("phone")} />
        <Input big label="Địa chỉ (in trên phiếu)" {...field("address")} />
        <Input big label="Khu vực" list={areaList} hint="Ví dụ: Bình Tân, Long An." {...field("area")} />
        <datalist id={areaList}>
          {areas.map((area) => (
            <option key={area} value={area} />
          ))}
        </datalist>
        <Select big label="Loại khách" name="kind" defaultValue={state?.values.kind ?? customer?.kind ?? "si"} hint="Khách sỉ: phiếu in nợ cũ, nợ mới, tổng nợ.">
          <option value="si">Khách sỉ</option>
          <option value="le">Khách lẻ</option>
        </Select>
        <Textarea big label="Điều cần nhớ" rows={2} {...field("note")} />
      </div>
      <fieldset className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="float-left text-lead font-semibold sm:col-span-2">Thông tin xuất hoá đơn</legend>
        <Input big label="Tên công ty" className="clear-both sm:col-start-1" {...field("company")} />
        <Input big label="Mã số thuế" inputMode="numeric" {...field("taxCode")} />
        <Input big label="Email nhận hoá đơn" type="email" {...field("email")} />
      </fieldset>
      <fieldset className="grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="float-left text-lead font-semibold sm:col-span-2">Nợ cũ chuyển từ sổ tay</legend>
        <MoneyInput label="Số tiền nợ cũ" name="openingDebt" value={debt} onChange={setDebt} className="clear-both sm:col-start-1" />
        <Input big label="Tính tới ngày" name="openingOn" type="date" defaultValue={state?.values.openingOn ?? customer?.openingOn ?? today} error={state?.errors.openingOn} />
      </fieldset>
      <div>
        <Button variant="dark" size="sale" type="submit" disabled={pending}>
          {pending ? "Đang lưu" : "Lưu khách"}
        </Button>
      </div>
    </form>
  );
}
