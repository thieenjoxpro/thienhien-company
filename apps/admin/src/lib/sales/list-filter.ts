// Bộ lọc của danh sách khách và sổ công nợ, đọc từ địa chỉ trang. Trang và file Excel dùng chung nên file luôn đúng phần đang xem.
import type { DebtAge } from "./aging";
import { matchCustomer } from "./search";

type Params = Record<string, string | string[] | undefined>;

export const textParam = (params: Params, key: string): string => {
  const value = params[key];
  return typeof value === "string" ? value.trim() : "";
};

interface Person {
  name: string;
  phone: string | null;
  company: string | null;
  area: string | null;
  kind: string;
  walkIn: boolean;
  debt: number;
}

/** ?q= chữ tìm, ?loai= si, le hoặc no (đang nợ), ?khu= khu vực. */
export const customerFilterFrom = (params: Params) => ({ q: textParam(params, "q"), loai: textParam(params, "loai"), khu: textParam(params, "khu") });

export function filterCustomers<P extends Person>(customers: P[], { q, loai, khu }: ReturnType<typeof customerFilterFrom>): P[] {
  return customers.filter(
    (c) => matchCustomer(c, q) && (!khu || c.area === khu) && (loai === "si" || loai === "le" ? c.kind === loai && !c.walkIn : loai === "no" ? c.debt > 0 : true),
  );
}

export const DEBT_TABS = [
  { key: "", label: "Tất cả" },
  { key: "30", label: "Trên 30 ngày" },
  { key: "60", label: "Trên 60 ngày" },
  { key: "hen", label: "Có hẹn trả" },
] as const;

/** ?q= tên hoặc số điện thoại, ?loc= 30, 60 hoặc hen (chữ khác thì coi như tất cả). */
export const debtFilterFrom = (params: Params) => ({ q: textParam(params, "q"), loc: DEBT_TABS.find((tab) => tab.key === textParam(params, "loc"))?.key ?? "" });

interface DebtLine extends DebtAge {
  customer: { name: string; phone: string | null; company?: string | null };
  remindOn: string | null;
}

export function filterDebtors<D extends DebtLine>(debtors: D[], { q, loc }: ReturnType<typeof debtFilterFrom>): D[] {
  return debtors.filter((d) => matchCustomer(d.customer, q) && (loc === "30" ? d.late + d.old > 0 : loc === "60" ? d.old > 0 : loc === "hen" ? d.remindOn !== null : true));
}

const DEBTS = "/cong-no";

/** Hồ sơ khách mở từ Công nợ: `tu` nhớ đang xem mục nào, tìm gì, hiện bao nhiêu dòng, để link quay lại về đúng chỗ đó. */
export const fromDebts = (id: number, filter: Record<string, string>): string => withFilter(`/khach-hang/${id}`, { tu: withFilter(DEBTS, filter) });

/** Đọc lại `tu`. Chỉ nhận địa chỉ trang Công nợ và dựng lại từ bộ lọc, nên gõ địa chỉ lạ vào thì coi như không có. */
export function debtsBack(tu: string | string[] | undefined): string | null {
  if (typeof tu !== "string") return null;
  const [path, query] = tu.split("?");
  const params = Object.fromEntries(new URLSearchParams(query));
  const rows = /^\d{1,4}$/.test(params.dong ?? "") ? (params.dong ?? "") : "";
  return path === DEBTS ? withFilter(DEBTS, { ...debtFilterFrom(params), dong: rows }) : null;
}

/** Gắn bộ lọc vào đường dẫn, bỏ ô trống. */
export function withFilter(path: string, filter: Record<string, string>): string {
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value)).toString();
  return query ? `${path}?${query}` : path;
}
