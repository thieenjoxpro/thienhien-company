import { useId } from "react";
import { Input } from "@/components/ui/Field";
import { FormSection } from "@/components/ui/Form";

interface Props {
  values: Record<string, string>;
  errors: Record<string, string>;
  /** Tên vật liệu, bề mặt các mẫu khác đang dùng, hiện làm gợi ý khi gõ. */
  materials: string[];
  finishes: string[];
}

const SIZES = [
  { name: "diameterMm", label: "Đường kính (mm)" },
  { name: "widthMm", label: "Khổ ngang (mm)" },
  { name: "lengthMm", label: "Dài (mm)" },
  { name: "thicknessMm", label: "Dày (mm)" },
];

/** Quy cách nhập thành từng ô; bảng thông số, bộ lọc và dòng ngắn trên thẻ sinh từ các ô này. */
export function QuyCachFields({ values, errors, materials, finishes }: Props) {
  const id = useId();
  const field = (name: string) => ({ name, defaultValue: values[name] ?? "", error: errors[name], autoComplete: "off" });
  return (
    <FormSection title="Quy cách" note="Hàng tròn ghi đường kính, hàng tấm ghi khổ ngang. Bảng thông số và bộ lọc trên trang khách tự lấy từ đây.">
      <div className="field-pairs gap-x-4 sm:gap-x-6">
        {SIZES.map(({ name, label }) => (
          <Input key={name} label={label} inputMode="decimal" {...field(name)} />
        ))}
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <Input label="Vật liệu" list={`${id}-vat-lieu`} {...field("material")} />
        <Input label="Bề mặt" list={`${id}-be-mat`} {...field("finish")} />
        <Input label="Khối lượng (kg)" inputMode="decimal" hint="Của một đơn vị tính. Không biết thì bỏ trống." {...field("weightKg")} />
        <Input label="Quy cách đóng gói" hint="Ví dụ 50 cái một thùng." {...field("packing")} />
      </div>
      <datalist id={`${id}-vat-lieu`}>
        {materials.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <datalist id={`${id}-be-mat`}>
        {finishes.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </FormSection>
  );
}
