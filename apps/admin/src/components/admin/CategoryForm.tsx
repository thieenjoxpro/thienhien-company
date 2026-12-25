"use client";

import { useActionState } from "react";
import { deleteCategory, saveCategory } from "@/actions/content";
import { DangerZone } from "@/components/ui/Card";
import { GroupError, Input, Select, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import type { FormState } from "@/lib/admin/form";
import type { Category } from "catalogue/schema";
import { ConfirmButton } from "./ConfirmButton";

export function CategoryForm({ category, categories }: { category: Category | null; categories: Category[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategory, null);
  const [deleteState, deleteAction] = useActionState<FormState, FormData>(deleteCategory, null);
  const field = (name: string, saved: string | number | null | undefined) => ({ name, defaultValue: state?.values[name] ?? String(saved ?? ""), error: state?.errors[name] });
  const parents = categories.filter((c) => !c.parentSlug && c.slug !== category?.slug);
  return (
    <>
      <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
        <input type="hidden" name="originalSlug" value={category?.slug ?? ""} />
        <FormSection title="Tên và vị trí" note="Tối đa 2 cấp: nhóm hàng và nhóm con.">
          <Input label="Tên" required {...field("name", category?.name)} />
          <div className="grid gap-6 sm:grid-cols-2">
            <Select label="Nhóm cha" hint="Để trống nếu đây là nhóm hàng cấp đầu." {...field("parentSlug", category?.parentSlug)}>
              <option value="">Không có, cấp đầu</option>
              {parents.map((parent) => (
                <option key={parent.slug} value={parent.slug}>
                  {parent.name}
                </option>
              ))}
            </Select>
            <Input label="Thứ tự" inputMode="numeric" hint="Số nhỏ đứng trước." {...field("order", category?.order ?? categories.length + 1)} />
          </div>
        </FormSection>
        <FormSection title="Trên trang khách">
          <Textarea label="Mô tả" rows={2} hint="Một câu, tối đa 160 ký tự; hiện dưới tiêu đề trang danh mục." {...field("description", category?.description)} />
          <Input label="Đường dẫn" hint="Để trống thì tạo từ tên. Đổi đường dẫn thì sản phẩm thuộc danh mục đi theo." {...field("slug", category?.slug)} />
        </FormSection>
        <FormBar label="Lưu danh mục" pending={pending} back="/danh-muc" failed={state !== null} />
      </form>
      {category ? (
        <DangerZone id="xoa-dm" title="Xoá danh mục" note="Chỉ xoá được khi không còn sản phẩm hay nhóm con bên trong.">
          <form action={deleteAction}>
            <input type="hidden" name="slug" value={category.slug} />
            <ConfirmButton question={`Xoá danh mục ${category.name}?`}>Xoá danh mục</ConfirmButton>
            <GroupError message={deleteState?.errors.delete} />
          </form>
        </DangerZone>
      ) : null}
    </>
  );
}
