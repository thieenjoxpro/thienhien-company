import { GroupError, Input } from "@/components/ui/Field";
import { FormSection } from "@/components/ui/Form";
import type { Values } from "@/lib/admin/form";
import { SPEC_ROWS } from "@/lib/admin/product-form";

/** Thông số ngoài các ô quy cách: các dòng đang có cộng 2 dòng trống; dòng trống bị bỏ khi lưu. Không cần JS. */
export function SpecFields({ values, error }: { values: Values; error?: string }) {
  const last = Array.from({ length: SPEC_ROWS }, (_, i) => i).findLast((i) => values[`spec-${i}-label`] || values[`spec-${i}-value`]) ?? -1;
  return (
    <FormSection title="Thông số khác" note="Thêm dòng riêng của mẫu này, ví dụ Tải trọng. Dòng để trống sẽ bị bỏ.">
      {Array.from({ length: Math.min(SPEC_ROWS, last + 3) }, (_, i) => (
        <div key={i} className="grid grid-cols-2 gap-3 sm:gap-6">
          <Input label={`Tên dòng ${i + 1}`} name={`spec-${i}-label`} defaultValue={values[`spec-${i}-label`] ?? ""} />
          <Input label={`Giá trị dòng ${i + 1}`} name={`spec-${i}-value`} defaultValue={values[`spec-${i}-value`] ?? ""} />
        </div>
      ))}
      <GroupError message={error} />
    </FormSection>
  );
}
