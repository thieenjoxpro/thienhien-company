"use client";

import { saveSite } from "@/actions/content";
import { Checkbox, Input, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import { useFormAction } from "@/components/ui/use-form-action";
import type { SiteData } from "catalogue/site-schema";
import { BankField } from "./BankField";
import { ContactFields } from "./ContactFields";

type FieldName = { [K in keyof SiteData]: SiteData[K] extends string | null ? K : never }[keyof SiteData];

/** bank: nhóm mở đầu bằng ô chọn ngân hàng. */
const GROUPS: { title: string; note: string; bank?: true; fields: { name: FieldName; label: string; hint: string; wide?: boolean }[] }[] = [
  {
    title: "Địa chỉ và liên hệ",
    note: "Hiện ở trang Liên hệ, cuối trang khách và các nút gọi, nút Zalo.",
    fields: [
      { name: "district", label: "Quận, thành phố", hint: "Cần có để mở trang khách. Ví dụ: Bình Tân, TP.HCM." },
      { name: "phone", label: "Số điện thoại", hint: "Để trống thì không hiện nút gọi." },
      { name: "street", label: "Địa chỉ đầy đủ", hint: "Hiện ở trang Liên hệ và cuối trang khách.", wide: true },
      { name: "openingHours", label: "Giờ mở cửa", hint: "Ví dụ: 7:00 đến 17:30, thứ Hai đến thứ Bảy.", wide: true },
      { name: "zaloWholesale", label: "Số Zalo khách sỉ", hint: "Cần có để mở trang khách. Nút Hỏi giá qua Zalo dùng số này." },
      { name: "zaloRetail", label: "Số Zalo khách lẻ", hint: "Để trống thì dùng chung số Zalo sỉ." },
      { name: "mapUrl", label: "Link Google Maps", hint: "Link của xưởng trên bản đồ, để nút Chỉ đường mở đúng chỗ.", wide: true },
      { name: "mapEmbedUrl", label: "Bản đồ nhúng", hint: "Trong Google Maps bấm Chia sẻ, Nhúng bản đồ, rồi dán cả đoạn vừa chép. Hiện ở cuối trang khách.", wide: true },
    ],
  },
  {
    title: "Công ty",
    note: "Như trên giấy phép kinh doanh.",
    fields: [
      { name: "legalName", label: "Tên công ty", hint: "Hiện ở cuối trang khách và đầu phiếu bán hàng.", wide: true },
      { name: "taxCode", label: "Mã số thuế", hint: "Hiện ở cuối trang khách." },
    ],
  },
  {
    title: "Nhận chuyển khoản",
    note: "In thành mã QR trên phiếu bán hàng để khách quét. Để trống thì phiếu không có mã QR.",
    bank: true,
    fields: [
      { name: "bankAccount", label: "Số tài khoản nhận tiền", hint: "Viết liền, không dấu cách." },
      { name: "bankAccountName", label: "Tên chủ tài khoản", hint: "In dưới mã QR, ví dụ NGUYEN VAN A." },
    ],
  },
];

export function SiteForm({ site }: { site: SiteData }) {
  const [state, action, pending] = useFormAction(saveSite);
  const field = (name: FieldName) => ({ name, defaultValue: state?.values[name] ?? site[name] ?? "", error: state?.errors[name] });
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      {GROUPS.map((group) => (
        <FormSection key={group.title} title={group.title} note={group.note}>
          <div className="grid gap-6 sm:grid-cols-2">
            {group.bank ? <BankField saved={site.bankBin ?? ""} values={state?.values} error={state?.errors.bankBin} /> : null}
            {group.fields.map(({ name, label, hint, wide }) => (
              <Input key={name} label={label} hint={hint} className={wide ? "sm:col-span-2" : undefined} {...field(name)} />
            ))}
          </div>
        </FormSection>
      ))}
      <FormSection title="Người nghe máy" note="Hiện ở khối Ghé xưởng và cuối trang khách, theo thứ tự này. Người nào để trống số thì không lưu.">
        <ContactFields contacts={site.contacts} values={state?.values} errors={state?.errors} />
      </FormSection>
      <FormSection title="Nội dung trang khách">
        <Textarea label="Chữ cho khối Xưởng ở trang chủ" rows={3} hint="2 đến 3 câu tự viết, có số liệu thật. Để trống thì trang chủ không có khối này." {...field("workshopText")} />
        <Textarea label="Đoạn giới thiệu" rows={5} hint="Hiện ở trang Giới thiệu. Để trống thì trang chỉ có ảnh và liên hệ." {...field("aboutText")} />
        <Checkbox label="Hiện giá trên trang khách" hint="Tắt thì mọi mẫu ghi Liên hệ báo giá." name="showPrice" defaultChecked={state ? state.values.showPrice === "on" : site.showPrice} />
      </FormSection>
      <FormBar label="Lưu thông tin xưởng" pending={pending} back="/" failed={state} />
    </form>
  );
}
