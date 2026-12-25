// Bộ trưng bày của trang khách (/trung-bay): form thêm, sửa và việc giữ mã hàng trong bộ khớp với danh sách sản phẩm.
import { ShowcaseSetSchema, type ShowcaseSet } from "catalogue/showcase-schema";
import { slugify, zodErrors, type Result, type Values } from "./form";

/** Địa chỉ của bộ lấy từ tên, trùng thì thêm số; đã có thì giữ, để link đã gửi khách không hỏng. */
function slugFor(title: string, sets: ShowcaseSet[]): string {
  const base = slugify(title) || "bo-trung-bay";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!sets.some((set) => set.slug === slug)) return slug;
  }
}

export function showcaseFromForm(values: Values, sets: ShowcaseSet[], known: string[], originalSlug: string | null): Result<ShowcaseSet> {
  const title = values.title?.trim() ?? "";
  const skus = [...new Set((values.skus ?? "").split(",").filter((sku) => known.includes(sku)))];
  const parsed = ShowcaseSetSchema.safeParse({ slug: originalSlug ?? slugFor(title, sets), title, note: values.note?.trim() ?? "", skus });
  const errors = parsed.success ? {} : zodErrors(parsed.error, { title: "Tên bộ dài từ 2 đến 60 ký tự.", note: "Lời dẫn tối đa 200 ký tự.", skus: "Mỗi bộ tối đa 24 mẫu." });
  if (!skus.length) errors.skus = "Chọn ít nhất một mẫu.";
  return parsed.success && skus.length ? { ok: true, data: parsed.data } : { ok: false, errors };
}

/** Đổi mã hàng (to) hoặc xoá hàng (to = null) thì các bộ đi theo. Không bộ nào có mã đó thì trả lại đúng mảng cũ. */
export function replaceSku(sets: ShowcaseSet[], from: string, to: string | null): ShowcaseSet[] {
  if (from === to || !sets.some((set) => set.skus.includes(from))) return sets;
  return sets.map((set) => ({ ...set, skus: set.skus.flatMap((sku) => (sku === from ? (to ?? []) : sku)) }));
}
