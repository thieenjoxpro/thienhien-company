"use client";

import { useActionState, useId, useState } from "react";
import { saveCustomerAction } from "@/actions/customers";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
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
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      {customer ? <input type="hidden" name="id" value={customer.id} /> : null}
      <FormSection title="Thông tin khách" note="Chỉ cần tên là lưu được, còn lại bổ sung sau.">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input label="Tên khách" required {...field("name")} />
          <Input label="Số điện thoại" inputMode="tel" {...field("phone")} />
          <Input label="Địa chỉ (in trên phiếu)" {...field("address")} />
          <Input label="Khu vực" list={areaList} hint="Ví dụ: Bình Tân, Long An." {...field("area")} />
          <Select label="Loại khách" name="kind" defaultValue={state?.values.kind ?? customer?.kind ?? "si"} hint="Khách sỉ: phiếu in nợ cũ, nợ mới, tổng nợ.">
            <option value="si">Khách sỉ</option>
            <option value="le">Khách lẻ</option>
          </Select>
        </div>
        <Textarea label="Điều cần nhớ" rows={2} hint="Hiện ở đầu trang của khách." {...field("note")} />
        <datalist id={areaList}>
          {areas.map((area) => (
            <option key={area} value={area} />
          ))}
        </datalist>
      </FormSection>
      <FormSection title="Thông tin xuất hoá đơn" note="Bỏ trống nếu khách không lấy hoá đơn.">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input label="Tên công ty" {...field("company")} />
          <Input label="Mã số thuế" inputMode="numeric" {...field("taxCode")} />
          <Input label="Email nhận hoá đơn" type="email" {...field("email")} />
        </div>
      </FormSection>
      <FormSection title="Nợ cũ" note="Chuyển từ sổ tay sang, trước khi dùng phần mềm. Đơn bán ở đây tự cộng vào nợ, không ghi ở ô này.">
        <div className="grid gap-6 sm:grid-cols-2">
          <MoneyInput label="Số tiền nợ cũ" name="openingDebt" value={debt} onChange={setDebt} />
          <Input label="Tính tới ngày" name="openingOn" type="date" defaultValue={state?.values.openingOn ?? customer?.openingOn ?? today} error={state?.errors.openingOn} />
        </div>
      </FormSection>
      <FormBar label="Lưu khách" pending={pending} back={customer ? `/khach-hang/${customer.id}` : "/khach-hang"} failed={state !== null} />
    </form>
  );
}
