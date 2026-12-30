// Form danh mục, chính sách và thông tin xưởng.
import { PolicySchema, type Policy } from "catalogue/policy-schema";
import { CategorySchema, type Category, type Product } from "catalogue/schema";
import { SiteDataSchema, type SiteData } from "catalogue/site-schema";
import type { z } from "zod";
import { OTHER_BANK } from "@/lib/sales/banks";
import { orNull, parseNumber, slugify, today, zodErrors, type FieldErrors, type Result, type Values } from "./form";

const CATEGORY_MESSAGES = {
  slug: "Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang.",
  name: "Tên dài ít nhất 2 ký tự.",
  description: "Mô tả tối đa 160 ký tự.",
  order: "Thứ tự là số nguyên.",
};

export function categoryFromForm(values: Values, categories: Category[], originalSlug: string | null): Result<Category> {
  const name = values.name?.trim() ?? "";
  const existing = categories.find((c) => c.slug === originalSlug);
  const parsed = CategorySchema.safeParse({
    slug: values.slug?.trim() || slugify(name),
    name,
    parentSlug: orNull(values.parentSlug),
    description: values.description?.trim() ?? "",
    image: existing?.image ?? null,
    order: parseNumber(values.order, true) ?? 0,
  });
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error, CATEGORY_MESSAGES) };
  const category = parsed.data;
  const others = categories.filter((c) => c.slug !== originalSlug);
  if (others.some((c) => c.slug === category.slug)) return { ok: false, errors: { slug: `Đường dẫn ${category.slug} đã có.` } };
  if (category.parentSlug) {
    const parent = others.find((c) => c.slug === category.parentSlug);
    if (!parent || parent.parentSlug) return { ok: false, errors: { parentSlug: "Nhóm cha phải là một nhóm hàng cấp đầu." } };
    if (originalSlug && others.some((c) => c.parentSlug === originalSlug)) {
      return { ok: false, errors: { parentSlug: "Danh mục này đang có danh mục con nên phải ở cấp đầu (tối đa 2 cấp)." } };
    }
  }
  return { ok: true, data: category };
}

/** Đổi slug danh mục: kéo theo categorySlug của sản phẩm và parentSlug của danh mục con. */
export function renameCategory(products: Product[], categories: Category[], from: string, to: string) {
  if (from === to) return { products, categories };
  return {
    products: products.map((p) => (p.categorySlug === from ? { ...p, categorySlug: to } : p)),
    categories: categories.map((c) => (c.parentSlug === from ? { ...c, parentSlug: to } : c)),
  };
}

/** Lý do không xoá được danh mục, hoặc null. */
export function categoryInUse(slug: string, products: Product[], categories: Category[]): string | null {
  const count = products.filter((p) => p.categorySlug === slug).length;
  if (count) return `Còn ${count} sản phẩm thuộc danh mục này; chuyển chúng sang danh mục khác trước.`;
  if (categories.some((c) => c.parentSlug === slug)) return "Danh mục này còn danh mục con; xoá hoặc chuyển chúng trước.";
  return null;
}

export function policyFromForm(values: Values, policies: Policy[], originalSlug: string | null): Result<Policy> {
  const title = values.title?.trim() ?? "";
  const parsed = PolicySchema.safeParse({
    slug: values.slug?.trim() || slugify(title),
    title,
    updatedAt: today(),
    body: values.body?.replace(/\r\n/g, "\n").trim() ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      errors: zodErrors(parsed.error, {
        slug: CATEGORY_MESSAGES.slug,
        title: "Tiêu đề dài ít nhất 2 ký tự.",
        body: "Nhập nội dung chính sách.",
      }),
    };
  }
  if (policies.some((p) => p.slug !== originalSlug && p.slug === parsed.data.slug)) {
    return { ok: false, errors: { slug: `Đường dẫn ${parsed.data.slug} đã có.` } };
  }
  return { ok: true, data: parsed.data };
}

const SITE_TEXT_FIELDS = ["district", "street", "mapUrl", "mapEmbedUrl", "openingHours", "phone", "zaloWholesale", "zaloRetail", "bankBin", "bankAccount", "bankAccountName"] as const;

/** Lỗi của người nghe máy đưa về đúng ô của hàng đó; `rows` là số hàng trên form của từng người được lưu. */
function contactErrors(error: z.ZodError, rows: number[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path } of error.issues) {
    if (path[0] !== "contacts") continue;
    const row = rows[Number(path[1])];
    if (path[2] === "name") errors[`contactName${row}`] = "Nhập tên người nghe máy.";
    if (path[2] === "phone") errors[`contactPhone${row}`] = "Số điện thoại cần ít nhất 8 số.";
  }
  return errors;
}

export function siteFromForm(values: Values, current: SiteData): Result<SiteData> {
  const rows = [0, 1, 2, 3].filter((i) => values[`contactPhone${i}`]?.trim());
  const parsed = SiteDataSchema.safeParse({
    ...current,
    ...Object.fromEntries(SITE_TEXT_FIELDS.map((field) => [field, orNull(values[field])])),
    // Chọn "Ngân hàng khác" mà quên gõ mã: chuỗi rỗng không qua được luật 6 chữ số, nên báo lỗi thay vì lưu thiếu
    bankBin: orNull(values.bankBin) ?? (values.bank === OTHER_BANK ? "" : null),
    // Dán cả thẻ <iframe> Google đưa cũng được: chỉ lấy src
    mapEmbedUrl: orNull(values.mapEmbedUrl?.match(/src="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&") ?? values.mapEmbedUrl),
    workshopText: orNull(values.workshopText),
    aboutText: orNull(values.aboutText),
    showPrice: values.showPrice === "on",
    legalName: orNull(values.legalName),
    taxCode: orNull(values.taxCode),
    // Mỗi hàng liên hệ có 4 ô; hàng để trống số thì bỏ
    contacts: rows.map((i) => ({
      name: values[`contactName${i}`]?.trim() ?? "",
      note: values[`contactNote${i}`]?.trim() ?? "",
      phone: values[`contactPhone${i}`]?.trim() ?? "",
      zalo: values[`contactZalo${i}`] === "on",
    })),
  });
  if (!parsed.success) return { ok: false, errors: { ...contactErrors(parsed.error, rows), ...zodErrors(parsed.error, { mapUrl: "Link bản đồ phải bắt đầu bằng https://.", mapEmbedUrl: "Dán link nhúng của Google Maps (bắt đầu bằng https://www.google.com/maps/embed).", bankBin: "Mã ngân hàng gồm đúng 6 chữ số, ví dụ 970436.", bankAccount: "Số tài khoản viết liền, tối đa 19 chữ và số." }) } };
  return { ok: true, data: parsed.data };
}
