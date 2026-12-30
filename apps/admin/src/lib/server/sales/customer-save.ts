// Thêm, sửa khách. Màn bán hàng chỉ gửi tên, số điện thoại, loại; trang khách gửi đủ hồ sơ.
import type { OrderErrors } from "@/lib/sales/order";
import type { CustomerKind } from "@/lib/sales/types";
import { getDb } from "../db";
import { isDay, writeOnce, type Query } from "./sql";

export interface NewCustomer {
  name: string;
  phone: string | null;
  address: string | null;
  kind: CustomerKind;
  company?: string | null;
  taxCode?: string | null;
  area?: string | null;
  email?: string | null;
  note?: string | null;
  openingDebt?: number;
  openingOn?: string | null;
}

export function checkCustomer(input: NewCustomer): OrderErrors {
  const errors: OrderErrors = {};
  if (input.name.trim().length < 2) errors.name = "Nhập tên khách, ít nhất 2 chữ.";
  if (input.phone && !/^[0-9 .+]{8,15}$/.test(input.phone)) errors.phone = "Số điện thoại chỉ gồm chữ số, 8 đến 15 số.";
  // Doanh nghiệp 10 số, chi nhánh thêm gạch và 3 số, hộ và cá nhân dùng số căn cước 12 số
  if (input.taxCode && !/^(\d{10}(-\d{3})?|\d{12})$/.test(input.taxCode)) errors.taxCode = "Mã số thuế gồm 10 số (chi nhánh: 10 số, gạch, 3 số) hoặc 12 số.";
  if (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) errors.email = "Email chưa đúng, ví dụ ketoan@congty.vn.";
  if ((input.openingDebt ?? 0) > 0 && !isDay(input.openingOn)) errors.openingOn = "Có nợ cũ thì chọn ngày chốt sổ tay.";
  return errors;
}

const text = (value: string | null | undefined) => value?.trim() || null;

/** Các cột của hồ sơ. Ngày chốt nợ cũ tính từ nửa đêm giờ Việt Nam. */
const profile = (input: NewCustomer) => ({
  name: input.name.trim(),
  phone: text(input.phone),
  address: text(input.address),
  kind: input.kind,
  company: text(input.company),
  tax_code: text(input.taxCode),
  area: text(input.area),
  email: text(input.email),
  note: text(input.note),
  opening_debt: input.openingDebt ?? 0,
  opening_at: input.openingDebt && input.openingOn ? new Date(`${input.openingOn}T00:00:00+07:00`).toISOString() : null,
});

/** `key`: gửi lại cùng khoá thì trả về khách đã lưu, không thêm người thứ hai (nợ cũ cũng không cộng hai lần). */
export async function addCustomerOnce(input: NewCustomer, key: string | null, q: Query | null = null): ReturnType<typeof writeOnce> {
  return writeOnce(q ?? (await getDb()), "customers", profile(input), {}, key);
}

export const createCustomer = async (input: NewCustomer, q: Query | null = null): Promise<number> => (await addCustomerOnce(input, null, q)).id;

export async function updateCustomer(id: number, input: NewCustomer, q: Query | null = null): Promise<void> {
  const row = profile(input);
  const set = Object.keys(row).map((column, i) => `${column} = $${i + 2}`);
  await (q ?? (await getDb())).query(`UPDATE customers SET ${set.join(", ")} WHERE id = $1 AND NOT walk_in`, [id, ...Object.values(row)]);
}
