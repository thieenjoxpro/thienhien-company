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

/** ?loc= 30, 60 hoặc hen; chữ khác thì coi như tất cả. */
export const debtTabFrom = (params: Params): string => DEBT_TABS.find((tab) => tab.key === textParam(params, "loc"))?.key ?? "";

export function filterDebtors<D extends DebtAge & { remindOn: string | null }>(debtors: D[], tab: string): D[] {
  return debtors.filter((d) => (tab === "30" ? d.late + d.old > 0 : tab === "60" ? d.old > 0 : tab === "hen" ? d.remindOn !== null : true));
}

/** Gắn bộ lọc vào đường dẫn, bỏ ô trống. */
export function withFilter(path: string, filter: Record<string, string>): string {
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value)).toString();
  return query ? `${path}?${query}` : path;
}
