"use client";

import { useActionState } from "react";
import { saveSite } from "@/actions/content";
import { Checkbox, Input, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import type { FormState } from "@/lib/admin/form";
import type { SiteData } from "catalogue/site-schema";
import { ContactFields } from "./ContactFields";

type FieldName = { [K in keyof SiteData]: SiteData[K] extends string | null ? K : never }[keyof SiteData];

const GROUPS: { title: string; note: string; fields: { name: FieldName; label: string; hint: string; wide?: boolean }[] }[] = [
  {
    title: "Địa chỉ và liên hệ",
    note: "Hiện ở trang liên hệ, footer và các nút gọi, Zalo của trang khách.",
    fields: [
      { name: "district", label: "Quận, thành phố", hint: "Bắt buộc trước khi lên web. Ví dụ: Bình Tân, TP.HCM." },
      { name: "phone", label: "Số điện thoại", hint: "Để trống thì không hiện nút gọi." },
      { name: "street", label: "Địa chỉ đầy đủ", hint: "Hiện ở trang liên hệ và footer.", wide: true },
      { name: "openingHours", label: "Giờ mở cửa", hint: "Ví dụ: 7:00 đến 17:30, thứ Hai đến thứ Bảy.", wide: true },
      { name: "zaloWholesale", label: "Số Zalo khách sỉ", hint: "Bắt buộc trước khi lên web; nút Hỏi giá qua Zalo dùng số này." },
      { name: "zaloRetail", label: "Số Zalo khách lẻ", hint: "Để trống thì dùng chung số Zalo sỉ." },
      { name: "mapUrl", label: "Link Google Maps", hint: "Link của địa điểm xưởng; nút Chỉ đường mở link này.", wide: true },
      { name: "mapEmbedUrl", label: "Bản đồ nhúng", hint: "Google Maps › Chia sẻ › Nhúng bản đồ, dán cả đoạn <iframe>. Hiện cuối footer.", wide: true },
    ],
  },
  {
    title: "Công ty",
    note: "Như trên giấy phép kinh doanh.",
    fields: [
      { name: "legalName", label: "Tên công ty", hint: "Hiện ở footer và đầu phiếu bán hàng.", wide: true },
      { name: "taxCode", label: "Mã số thuế", hint: "Hiện ở footer." },
    ],
  },
  {
    title: "Nhận chuyển khoản",
    note: "In thành mã QR trên phiếu bán hàng. Để trống thì phiếu không có QR.",
    fields: [
      { name: "bankBin", label: "Mã ngân hàng (BIN)", hint: "6 chữ số, ví dụ Vietcombank 970436." },
      { name: "bankAccount", label: "Số tài khoản nhận tiền", hint: "Viết liền, không dấu cách." },
      { name: "bankAccountName", label: "Tên chủ tài khoản", hint: "In dưới mã QR, ví dụ NGUYEN VAN A." },
    ],
  },
];

export function SiteForm({ site }: { site: SiteData }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSite, null);
  const field = (name: FieldName) => ({ name, defaultValue: state?.values[name] ?? site[name] ?? "", error: state?.errors[name] });
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      {GROUPS.map((group) => (
        <FormSection key={group.title} title={group.title} note={group.note}>
          <div className="grid gap-6 sm:grid-cols-2">
            {group.fields.map(({ name, label, hint, wide }) => (
              <Input key={name} label={label} hint={hint} className={wide ? "sm:col-span-2" : undefined} {...field(name)} />
            ))}
          </div>
        </FormSection>
      ))}
      <FormSection title="Người nghe máy" note="Hiện ở khối Ghé xưởng và footer, theo thứ tự. Hàng để trống số thì không lưu.">
        <ContactFields contacts={site.contacts} values={state?.values} errors={state?.errors} />
      </FormSection>
      <FormSection title="Nội dung trang khách">
        <Textarea label="Chữ cho khối Xưởng ở trang chủ" rows={3} hint="2 đến 3 câu chủ xưởng tự viết, có số liệu thật. Để trống thì bỏ khối." {...field("workshopText")} />
        <Textarea label="Đoạn giới thiệu" rows={5} hint="Hiện ở trang Giới thiệu. Để trống thì trang chỉ có ảnh và liên hệ." {...field("aboutText")} />
        <Checkbox label="Hiện giá trên site (tắt: mọi mẫu hiện Liên hệ báo giá)" name="showPrice" defaultChecked={state ? state.values.showPrice === "on" : site.showPrice} />
      </FormSection>
      <FormBar label="Lưu thông tin xưởng" pending={pending} back="/" failed={state !== null} />
    </form>
  );
}
