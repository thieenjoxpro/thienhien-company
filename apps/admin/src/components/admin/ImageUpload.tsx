"use client";

import { Button } from "@/components/ui/Button";
import { GroupError, Input } from "@/components/ui/Field";
import { FileInput } from "@/components/ui/FileInput";
import { useFormAction } from "@/components/ui/use-form-action";
import type { FormState } from "@/lib/admin/form";
import { imageProblem } from "@/lib/admin/upload-file";

interface Props {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Ô ẩn gửi kèm (sku của sản phẩm, hoặc vị trí ảnh xưởng). */
  hidden: Record<string, string>;
  alt?: string;
  /** Có ảnh rồi thì file không bắt buộc: chỉ sửa mô tả. */
  fileOptional?: boolean;
  submitLabel: string;
}

/** Thiếu file hay mô tả ngắn thì trình duyệt chặn trước khi gửi: gửi rồi mới báo lỗi thì ô file mất file đã chọn. */
export function ImageUpload({ action, hidden, alt = "", fileOptional = false, submitLabel }: Props) {
  const [state, formAction, pending] = useFormAction(action);
  return (
    <form key={state?.nonce} action={formAction} className="flex flex-col gap-4">
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <FileInput
        label={fileOptional ? "Ảnh mới (để trống nếu chỉ sửa mô tả)" : "File ảnh"}
        name="file"
        required={!fileOptional}
        check={imageProblem}
        accept="image/webp,image/jpeg,image/png"
        error={state?.errors.file}
        hint="Ảnh chụp bằng điện thoại là được, nặng tối đa 8 MB."
      />
      <Input
        label="Mô tả ảnh"
        name="alt"
        required
        minLength={8}
        defaultValue={state?.values.alt ?? alt}
        error={state?.errors.alt}
        hint="Tả thứ có trong ảnh, từ 8 ký tự. Ví dụ: Bản lề cối Ø16, thép mạ kẽm, nhìn nghiêng."
      />
      <GroupError message={state?.errors.form} />
      <div className="action-row">
        <Button variant="secondary" type="submit" disabled={pending}>
          {pending ? "Đang tải" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
