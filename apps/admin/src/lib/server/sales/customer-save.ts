// Thêm, sửa khách. Màn bán hàng chỉ gửi tên, số điện thoại, loại; trang khách gửi đủ hồ sơ.
import type { OrderErrors } from "@/lib/sales/order";
import type { CustomerKind } from "@/lib/sales/types";
import { getDb } from "../db";
import { isDay, vnMidnight, type Query } from "./sql";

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

const COLUMNS = ["name", "phone", "address", "kind", "company", "tax_code", "area", "email", "note", "opening_debt", "opening_at"];
const values = (input: NewCustomer) => [
  input.name.trim(),
  text(input.phone),
  text(input.address),
  input.kind,
  text(input.company),
  text(input.taxCode),
  text(input.area),
  text(input.email),
  text(input.note),
  input.openingDebt ?? 0,
  input.openingDebt ? (input.openingOn ?? null) : null,
];
const param = (column: string, n: number) => (column === "opening_at" ? vnMidnight(`$${n}`) : `$${n}`);

export async function createCustomer(input: NewCustomer, q: Query | null = null): Promise<number> {
  const [row] = await (q ?? (await getDb())).query<{ id: number }>(
    `INSERT INTO customers (${COLUMNS.join(", ")}) VALUES (${COLUMNS.map((c, i) => param(c, i + 1)).join(", ")}) RETURNING id`,
    values(input),
  );
  if (!row) throw new Error("Không tạo được khách");
  return row.id;
}

export async function updateCustomer(id: number, input: NewCustomer, q: Query | null = null): Promise<void> {
  await (q ?? (await getDb())).query(`UPDATE customers SET ${COLUMNS.map((c, i) => `${c} = ${param(c, i + 2)}`).join(", ")} WHERE id = $1 AND NOT walk_in`, [id, ...values(input)]);
}
