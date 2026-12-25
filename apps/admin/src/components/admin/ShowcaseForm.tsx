"use client";

import { useActionState } from "react";
import { saveShowcase } from "@/actions/showcase";
import { Input, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import type { FormState } from "@/lib/admin/form";
import type { ShowcaseSet } from "catalogue/showcase-schema";
import { ShowcasePicker, type PickProduct } from "./ShowcasePicker";

export function ShowcaseForm({ set, products }: { set: ShowcaseSet | null; products: PickProduct[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveShowcase, null);
  const field = (name: string, saved: string | undefined) => ({ name, defaultValue: state?.values[name] ?? saved ?? "", error: state?.errors[name] });
  const typed = state?.values.skus;
  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      <input type="hidden" name="originalSlug" value={set?.slug ?? ""} />
      <FormSection title="Tên bộ" note="Hiện ở trang Mẫu trưng bày của trang khách.">
        <Input label="Tên bộ" required maxLength={60} hint="Ví dụ: Mẫu cho cổng hai cánh." {...field("title", set?.title)} />
        <Textarea label="Lời dẫn" rows={2} hint="Một hai câu dưới tên bộ, để trống cũng được." {...field("note", set?.note)} />
      </FormSection>
      <FormSection title="Mẫu trong bộ" note="Từ 5 mẫu trở lên thì mẫu đầu tiên hiện ảnh to gấp đôi.">
        <ShowcasePicker products={products} saved={typed === undefined ? (set?.skus ?? []) : typed.split(",").filter(Boolean)} error={state?.errors.skus} />
      </FormSection>
      <FormBar label="Lưu bộ trưng bày" pending={pending} back="/trung-bay" failed={state !== null} />
    </form>
  );
}
