import { Checkbox, Input } from "@/components/ui/Field";
import type { SiteContact } from "catalogue/site-schema";

const ROWS = [0, 1, 2, 3];

/** Bốn người nghe máy (tên, ghi chú, số, có Zalo); người để trống số thì không lưu. */
export function ContactFields({ contacts, values, errors }: { contacts: SiteContact[]; values?: Record<string, string>; errors?: Record<string, string> }) {
  const val = (key: string, i: number, fallback: string) => values?.[`${key}${i}`] ?? fallback;
  return (
    <div className="flex flex-col gap-6 divide-y divide-line">
      {ROWS.map((i) => {
        const contact = contacts[i];
        return (
          <fieldset key={i} className="grid gap-4 pb-6 last:pb-0 sm:grid-cols-2 sm:gap-6">
            <Input label={`Tên người thứ ${i + 1}`} name={`contactName${i}`} defaultValue={val("contactName", i, contact?.name ?? "")} error={errors?.[`contactName${i}`]} />
            <Input label={`Số của người thứ ${i + 1}`} name={`contactPhone${i}`} inputMode="tel" defaultValue={val("contactPhone", i, contact?.phone ?? "")} error={errors?.[`contactPhone${i}`]} />
            <Input label={`Ghi chú người thứ ${i + 1}`} name={`contactNote${i}`} defaultValue={val("contactNote", i, contact?.note ?? "")} placeholder="Ví dụ: số chính" />
            <Checkbox label={`Người thứ ${i + 1} có Zalo`} name={`contactZalo${i}`} defaultChecked={values ? values[`contactZalo${i}`] === "on" : Boolean(contact?.zalo)} className="sm:min-h-field sm:self-end" />
          </fieldset>
        );
      })}
    </div>
  );
}
