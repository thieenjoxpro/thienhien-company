"use client";

import { useActionState } from "react";
import { saveProduct } from "@/app/admin/_actions/products";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import type { FormState, Values } from "@/lib/admin/form";
import { valuesOf } from "@/lib/admin/product-form";
import type { Category, Product } from "@/lib/schema";
import { Select, Textarea } from "./Field";
import { QuyCachFields } from "./QuyCachFields";
import { SpecFields } from "./SpecFields";

const UNITS = ["cái", "bộ", "tấm", "mét", "kg"] as const;
const NEW: Values = { unit: "cái", showOnWeb: "on", showPrice: "on" };

interface Props {
  product: Product | null;
  categories: Category[];
  materials: string[];
  finishes: string[];
}

export function ProductForm({ product, categories, materials, finishes }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, null);
  const errors = state?.errors ?? {};
  // Gửi lỗi thì điền lại đúng chữ vừa gõ, không thì giá trị đang lưu
  const values = state?.values ?? (product ? valuesOf(product) : NEW);
  const field = (name: string) => ({ name, defaultValue: values[name] ?? "", error: errors[name] });
  const box = (name: string) => ({ name, defaultChecked: values[name] === "on" });
  const tops = categories.filter((c) => !c.parentSlug).toSorted((a, b) => a.order - b.order);
  const written = product && !valuesOf(product).summary ? `Để trống thì máy tự viết. Đang hiện: ${product.summary}` : "1 đến 2 câu, có số đo. Để trống thì máy tự viết từ quy cách.";

  return (
    <form key={state?.nonce} action={action} noValidate className="flex max-w-3xl flex-col gap-6">
      <input type="hidden" name="originalSku" value={product?.sku ?? ""} />
      <Input label="Tên" hint="Không trùng mẫu khác, vì phiếu bán hàng in theo tên." {...field("name")} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Select label="Danh mục" {...field("categorySlug")}>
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
      </div>
      <QuyCachFields values={values} errors={errors} materials={materials} finishes={finishes} />
      <SpecFields values={values} error={errors.specs} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Select label="Đơn vị tính" {...field("unit")}>
          {UNITS.map((unit) => (
            <option key={unit}>{unit}</option>
          ))}
        </Select>
        <Input label="Giá lẻ từ (đồng)" inputMode="numeric" hint="Để trống thì không hiện giá." {...field("priceFrom")} />
      </div>
      <Textarea label="Mô tả ngắn" hint={written} rows={3} {...field("summary")} />
      <Input label="Đường dẫn" hint="Để trống thì tạo từ tên." {...field("slug")} />
      <div className="flex flex-wrap gap-x-8">
        <Checkbox label="Hiện trên trang web" {...box("showOnWeb")} />
        <Checkbox label="Hàng mới" {...box("isNew")} />
        <Checkbox label="Hiện giá (tắt: Liên hệ báo giá)" {...box("showPrice")} />
        <Checkbox label="Đưa lên trang chủ" {...box("isFeatured")} />
      </div>
      {state ? (
        <p role="alert" className="text-body text-danger">
          Chưa lưu: sửa các ô báo đỏ rồi bấm lưu lại.
        </p>
      ) : null}
      <div>
        <Button variant="dark" type="submit" disabled={pending}>
          {pending ? "Đang lưu" : product ? "Lưu thay đổi" : "Lưu sản phẩm"}
        </Button>
      </div>
    </form>
  );
}
