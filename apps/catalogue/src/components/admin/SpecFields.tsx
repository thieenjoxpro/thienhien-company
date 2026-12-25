import { Input } from "@/components/ui/Input";
import type { Values } from "@/lib/admin/form";
import { SPEC_ROWS } from "@/lib/admin/product-form";
import { GroupError } from "./Field";

/** Thông số ngoài các ô quy cách: các dòng đang có cộng 2 dòng trống; dòng trống bị bỏ khi lưu. Không cần JS. */
export function SpecFields({ values, error }: { values: Values; error?: string }) {
  const last = Array.from({ length: SPEC_ROWS }, (_, i) => i).findLast((i) => values[`spec-${i}-label`] || values[`spec-${i}-value`]) ?? -1;
  return (
    <fieldset>
      <legend className="mb-2 text-lead font-semibold">Thông số khác</legend>
      <p className="mb-4 text-ink-muted">Thêm dòng riêng của mẫu này, ví dụ Tải trọng. Dòng để trống sẽ bị bỏ.</p>
      <div className="flex flex-col gap-3">
        {Array.from({ length: Math.min(SPEC_ROWS, last + 3) }, (_, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            <Input label={`Tên dòng ${i + 1}`} name={`spec-${i}-label`} defaultValue={values[`spec-${i}-label`] ?? ""} />
            <Input label={`Giá trị dòng ${i + 1}`} name={`spec-${i}-value`} defaultValue={values[`spec-${i}-value`] ?? ""} />
          </div>
        ))}
      </div>
      <GroupError message={error} />
    </fieldset>
  );
}
