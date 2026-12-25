import { useId } from "react";
import { Input } from "@/components/ui/Input";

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
  const field = (name: string) => ({ name, defaultValue: values[name] ?? "", error: errors[name] });
  return (
    <fieldset>
      <legend className="mb-2 text-lead font-semibold">Quy cách</legend>
      <p className="mb-4 text-ink-muted">Hàng tròn ghi đường kính, hàng tấm ghi khổ ngang. Bảng thông số, bộ lọc và dòng ngắn trên thẻ tự lấy từ đây.</p>
      <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        {SIZES.map(({ name, label }) => (
          <Input key={name} label={label} inputMode="decimal" autoComplete="off" {...field(name)} />
        ))}
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Input label="Vật liệu" list={`${id}-vat-lieu`} autoComplete="off" {...field("material")} />
        <Input label="Bề mặt" list={`${id}-be-mat`} autoComplete="off" {...field("finish")} />
        <Input label="Khối lượng (kg)" inputMode="decimal" autoComplete="off" hint="Của một đơn vị tính. Không biết thì bỏ trống." {...field("weightKg")} />
        <Input label="Quy cách đóng gói" autoComplete="off" hint="Ví dụ 50 cái một thùng." {...field("packing")} />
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
    </fieldset>
  );
}
