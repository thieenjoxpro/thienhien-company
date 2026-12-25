// Tìm khách theo tên không dấu hoặc số điện thoại; dùng ở màn bán hàng (client) và danh sách đơn (máy chủ).
import { normalizeVietnamese } from "@thien-hien/shared";

/** Tìm khách theo tên không dấu hoặc số điện thoại (bỏ khoảng trắng, dấu chấm). */
export function matchCustomer(customer: { name: string; phone: string | null; company?: string | null }, query: string): boolean {
  const needle = normalizeVietnamese(query);
  if (!needle) return true;
  const digits = needle.replace(/[^0-9]/g, "");
  if (digits.length >= 3 && digits.length === needle.replace(/[\s.]/g, "").length) {
    return (customer.phone ?? "").replace(/\D/g, "").includes(digits);
  }
  return normalizeVietnamese(`${customer.name} ${customer.company ?? ""}`).includes(needle);
}

/** Các khu vực đang dùng, không trùng, theo vần. */
export const areasOf = (customers: { area: string | null }[]): string[] =>
  [...new Set(customers.flatMap((c) => c.area ?? []))].toSorted((a, b) => a.localeCompare(b, "vi"));

/** Tìm mặt hàng theo tên không dấu hoặc mã; gõ đúng mã thì mã đó đứng đầu. Ô trống thì không ra gì. */
export function findProducts<P extends { sku: string; name: string }>(products: P[], query: string, limit = 12): P[] {
  const needle = normalizeVietnamese(query);
  if (!needle) return [];
  const exact = (p: P) => Number(normalizeVietnamese(p.sku) === needle);
  return products
    .filter((p) => normalizeVietnamese(`${p.sku} ${p.name}`).includes(needle))
    .toSorted((a, b) => exact(b) - exact(a))
    .slice(0, limit);
}
