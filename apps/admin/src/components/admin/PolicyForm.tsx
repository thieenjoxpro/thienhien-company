"use client";

import { savePolicy } from "@/actions/content";
import { Input, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import { useFormAction } from "@/components/ui/use-form-action";
import type { Policy } from "catalogue/policy-schema";

export function PolicyForm({ policy }: { policy: Policy | null }) {
  const [state, action, pending] = useFormAction(savePolicy);
  const field = (name: string, saved: string | undefined) => ({ name, defaultValue: state?.values[name] ?? saved ?? "", error: state?.errors[name] });
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      <input type="hidden" name="originalSlug" value={policy?.slug ?? ""} />
      <FormSection title="Bài chính sách" note="Có trang riêng, và có link ở cuối trang khách.">
        <Input label="Tiêu đề" required {...field("title", policy?.title)} />
        <Input label="Đường dẫn" hint="Để trống thì tạo từ tiêu đề." {...field("slug", policy?.slug)} />
        <Textarea
          label="Nội dung"
          rows={16}
          required
          hint='Cách nhau một dòng trống giữa các đoạn. Dòng bắt đầu bằng "## " là tiêu đề nhỏ, "- " là gạch đầu dòng.'
          {...field("body", policy?.body)}
        />
      </FormSection>
      <FormBar label="Lưu chính sách" pending={pending} back="/chinh-sach" failed={state} />
    </form>
  );
}
