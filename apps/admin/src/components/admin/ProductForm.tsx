"use client";

import { saveProduct } from "@/actions/products";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/Field";
import { FormBar, FormSection } from "@/components/ui/Form";
import { useFormAction } from "@/components/ui/use-form-action";
import type { Values } from "@/lib/admin/form";
import { valuesOf } from "@/lib/admin/product-form";
import { UNITS } from "@/lib/admin/units";
import type { Category, Product } from "catalogue/schema";
import { QuyCachFields } from "./QuyCachFields";
import { SpecFields } from "./SpecFields";

const NEW: Values = { unit: "cái", showOnWeb: "on", showPrice: "on" };

interface Props {
  product: Product | null;
  categories: Category[];
  materials: string[];
  finishes: string[];
}

export function ProductForm({ product, categories, materials, finishes }: Props) {
  const [state, action, pending] = useFormAction(saveProduct);
  const errors = state?.errors ?? {};
  // Gửi lỗi thì điền lại đúng chữ vừa gõ, không thì giá trị đang lưu
  const values = state?.values ?? (product ? valuesOf(product) : NEW);
  const field = (name: string) => ({ name, defaultValue: values[name] ?? "", error: errors[name] });
  const box = (name: string) => ({ name, defaultChecked: values[name] === "on" });
  const tops = categories.filter((c) => !c.parentSlug).toSorted((a, b) => a.order - b.order);
  const written = product && !valuesOf(product).summary ? `Để trống thì máy tự viết. Đang hiện: ${product.summary}` : "1 đến 2 câu, có số đo. Để trống thì máy tự viết từ quy cách.";

  return (
    <form key={state?.nonce} action={action} noValidate className="flex flex-col gap-8">
      <input type="hidden" name="originalSku" value={product?.sku ?? ""} />
      <FormSection title="Thông tin chính" note="Dùng cho cả bán hàng ở xưởng và trang khách.">
        <Input label="Tên" required hint="Không trùng mẫu khác, vì phiếu bán hàng in theo tên." {...field("name")} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Select label="Danh mục" required {...field("categorySlug")}>
            <option value="">Chọn danh mục</option>
            {tops.map((top) => [
              <option key={top.slug} value={top.slug}>
                {top.name}
              </option>,
              ...categories
                .filter((c) => c.parentSlug === top.slug)
                .map((child) => (
                  <option key={child.slug} value={child.slug}>
                    {`${top.name} / ${child.name}`}
                  </option>
                )),
            ])}
          </Select>
          <Input label="Mã hàng" hint={product ? "Đã bán hoặc đã nhập kho thì không đổi được." : "Dạng TH-BL03. Để trống thì máy cấp số kế tiếp của nhóm."} {...field("sku")} />
          <Select label="Đơn vị tính" {...field("unit")}>
            {UNITS.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </Select>
          <Input label="Giá lẻ từ (đồng)" inputMode="numeric" hint="Để trống thì không hiện giá." {...field("priceFrom")} />
        </div>
      </FormSection>
      <QuyCachFields values={values} errors={errors} materials={materials} finishes={finishes} />
      <SpecFields values={values} error={errors.specs} />
      <FormSection title="Trên trang khách" note="Có ảnh và bật Hiện trên trang khách thì khách mới thấy.">
        <div className="grid gap-x-6 sm:grid-cols-2">
          <Checkbox label="Hiện trên trang khách" {...box("showOnWeb")} />
          <Checkbox label="Đưa lên trang chủ" hint="Đứng đầu nhóm của nó." {...box("isFeatured")} />
          <Checkbox label="Hiện giá" hint="Tắt thì ghi Liên hệ báo giá." {...box("showPrice")} />
          <Checkbox label="Hàng mới" hint="Có nhãn Mới trên ảnh." {...box("isNew")} />
        </div>
        <Textarea label="Mô tả ngắn" hint={written} rows={3} {...field("summary")} />
        <Input label="Đường dẫn" hint="Để trống thì tạo từ tên." {...field("slug")} />
      </FormSection>
      <FormBar label={product ? "Lưu thay đổi" : "Lưu sản phẩm"} pending={pending} back="/san-pham" failed={state} />
    </form>
  );
}
