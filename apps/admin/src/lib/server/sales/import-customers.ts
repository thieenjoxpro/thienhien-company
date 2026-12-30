// Nhập khách từ Excel. Cùng một khách khi trùng tên (có phân biệt dấu: Hùng khác Hưng) và số điện thoại.
// Không chắc là ai thì báo lỗi ở dòng đó, không tự tạo khách mới. Ô trống giữ như cũ.
import { formatPrice, normalizeVietnamese } from "@thien-hien/shared";
import { cellText, matchColumn, priceText, type PlanRow, type SheetKind, type Table } from "@/lib/admin/import-columns";
import { dateVN } from "@/lib/sales/dates";
import { getDb } from "../db";
import { checkCustomer, createCustomer, updateCustomer, type NewCustomer } from "./customer-save";
import { CUSTOMER_IMPORT, dayText, nameKey, phoneKey, phoneText, taxText } from "./customer-columns";
import type { Customer } from "./customers";
import { CUSTOMER_COLUMNS, isDay } from "./sql";

/** `busy`: đã có đơn còn hiệu lực hoặc đã trả tiền, nên nợ cũ không sửa hàng loạt nữa. */
export type KnownCustomer = Customer & { busy: boolean };
type Write = { id: number | null; data: NewCustomer };
export type CustomerPlan = { ok: false; message: string } | { ok: true; rows: PlanRow[]; ignored: string[]; notes: string[]; writes: Write[] };

export const CUSTOMER_SHEET: SheetKind = { keyOf: (header) => matchColumn(header, CUSTOMER_IMPORT), needs: ["name"], missing: "Cần cột Tên khách. Dùng file mẫu cho chắc." };
const TITLE = Object.fromEntries(CUSTOMER_IMPORT.map((c) => [c.key, c.header.replace(/ \(.*\)/, "")]));
const TEXTS = ["address", "area", "company", "taxCode", "email", "note"] as const;
const MAX_MONEY = 999_999_999_999;
const kindName = (kind: string) => (kind === "si" ? "Sỉ" : "Lẻ");

type Errors = Record<string, string>;

/** Các ô có chữ của một dòng chồng lên hồ sơ đang có. */
function merge(cells: Errors, old: KnownCustomer | undefined, today: string, errors: Errors): NewCustomer {
  const data: NewCustomer = old ? { ...old } : { name: cells.name ?? "", phone: null, address: null, kind: "si", openingDebt: 0, openingOn: null };
  if (cells.phone && phoneKey(cells.phone) !== phoneKey(old?.phone)) data.phone = phoneText(cells.phone);
  for (const key of TEXTS) if (cells[key]) data[key] = (key === "taxCode" ? taxText(cells[key]) : cells[key]).slice(0, 500);
  if (cells.kind) {
    const kind = normalizeVietnamese(cells.kind).replace(/^khach /, "");
    if (kind === "si" || kind === "le") data.kind = kind;
    else errors.kind = `Không nhận "${cells.kind}", chỉ có Sỉ hoặc Lẻ.`;
  }
  if (cells.openingDebt) {
    const text = priceText(cells.openingDebt);
    if (/^\d+$/.test(text) && Number(text) <= MAX_MONEY) data.openingDebt = Number(text);
    else errors.openingDebt = `Không hiểu "${cells.openingDebt}". Ghi số đồng, không có dấu trừ, ví dụ 1250000.`;
  }
  const day = cells.openingOn ? dayText(cells.openingOn) : (old?.openingOn ?? today);
  if (data.openingDebt && (!isDay(day) || day > today)) errors.openingOn = `Ngày "${cells.openingOn}" chưa đúng. Ghi ngày, tháng, năm, ví dụ 20/12/2026, không quá hôm nay.`;
  data.openingOn = data.openingDebt ? day : null;
  if (old?.busy && (data.openingDebt !== old.openingDebt || data.openingOn !== old.openingOn)) {
    errors.openingDebt ??= `Khách này đã có đơn hoặc đã trả tiền nên không sửa nợ cũ bằng Excel (đang ghi ${formatPrice(old.openingDebt)}). Để trống ô này, cần sửa thì mở trang của khách.`;
  }
  return data;
}

function changesOf(old: KnownCustomer, now: NewCustomer): string[] {
  const texts = (["phone", ...TEXTS] as const).flatMap((key) => ((old[key] ?? "") === (now[key] ?? "") ? [] : [`${TITLE[key]}: ${old[key] ?? "trống"} thành ${now[key]}`]));
  if (old.kind !== now.kind) texts.push(`${TITLE.kind}: ${kindName(old.kind)} thành ${kindName(now.kind)}`);
  if (old.openingDebt !== now.openingDebt) texts.push(`${TITLE.openingDebt}: ${formatPrice(old.openingDebt)} thành ${formatPrice(now.openingDebt ?? 0)}`);
  if (old.openingOn !== now.openingOn && now.openingOn) texts.push(`${TITLE.openingOn}: ${dateVN(now.openingOn)}`);
  return texts;
}

export function planCustomers(table: Table, known: KnownCustomer[], today: string): CustomerPlan {
  const keys = table.headers.map(CUSTOMER_SHEET.keyOf);
  if (!keys.includes("name")) return { ok: false, message: CUSTOMER_SHEET.missing };
  const twice = keys.find((key, i) => key && keys.indexOf(key) !== i);
  if (twice) return { ok: false, message: `File có hai cột cùng là ${TITLE[twice]}. Bỏ bớt một cột rồi thử lại.` };
  const lines = table.rows
    .map(({ line, cells }) => ({ line, cells: Object.fromEntries(keys.flatMap((key, i) => (key && cellText(cells[i]) ? [[key, cellText(cells[i])]] : []))) as Errors }))
    .filter(({ cells }) => Object.keys(cells).length);
  if (!lines.length) return { ok: false, message: "File chưa có dòng khách nào dưới dòng tiêu đề." };

  const namesakes = Map.groupBy(lines, ({ cells }) => nameKey(cells.name));
  const seen = new Map<string, number>();
  const writes: Write[] = [];
  const rows = lines.map(({ line, cells }): PlanRow => {
    const phone = phoneKey(cells.phone);
    const name = cells.name ?? "";
    const row = { line, code: phone ? phoneText(cells.phone ?? "") : "", name, details: [], errors: [] };
    const same = known.filter((c) => nameKey(c.name) === nameKey(name));
    if (same.some((c) => c.walkIn) || normalizeVietnamese(cells.kind ?? "") === "vang lai") return { ...row, status: "bo", details: ["Khách vãng lai có sẵn trong phần mềm."] };

    const errors: Errors = {};
    const twins = namesakes.get(nameKey(name)) ?? [];
    const only = same.length === 1 ? same[0] : undefined;
    const old = phone ? (same.find((c) => phoneKey(c.phone) === phone) ?? (twins.length === 1 && !only?.phone ? only : undefined)) : only;
    const before = seen.get(`${nameKey(name)}|${phone}`);
    seen.set(`${nameKey(name)}|${phone}`, line);
    if (before) errors.name = `Trùng với dòng ${before}.`;
    else if (name && twins.length > 1 && twins.some((twin) => !twin.cells.phone)) errors.phone = `Có ${twins.length} dòng cùng tên này. Ghi số điện thoại cho từng dòng để phân biệt.`;
    else if (!old && (phone ? same.some((c) => !c.phone) : same.length > 1)) errors.phone = `Phần mềm đang có ${same.length} khách tên này, không rõ là ai. Ghi đủ số điện thoại cho họ trước, rồi ghi số vào dòng này.`;

    const data = merge(cells, old, today, errors);
    const found = Object.entries({ ...checkCustomer(data), ...errors });
    if (found.length) return { ...row, status: "loi", errors: found.map(([key, text]) => `${TITLE[key] ?? key}: ${text}`) };
    if (old) {
      const details = changesOf(old, data);
      if (details.length) writes.push({ id: old.id, data });
      return { ...row, code: data.phone ?? "", status: details.length ? "sua" : "nguyen", details };
    }
    writes.push({ id: null, data });
    const shared = phone ? known.find((c) => phoneKey(c.phone) === phone) : undefined;
    const notes = [
      [`Khách ${kindName(data.kind).toLowerCase()}`, data.area, data.address].filter(Boolean).join(" · "),
      data.openingDebt && data.openingOn ? `Nợ cũ ${formatPrice(data.openingDebt)}, tính tới ${dateVN(data.openingOn)}` : "",
      same.length ? "Trùng tên với khách đang có, khác số điện thoại" : "",
      shared ? `Trùng số điện thoại với khách ${shared.name} đang có` : "",
    ];
    return { ...row, status: "moi", details: notes.filter(Boolean) };
  });
  const ignored = table.headers.filter((h, i) => h && !keys[i]);
  // Nợ hiện tại đã gồm đơn bán trong phần mềm, nhận làm nợ cũ là tính hai lần
  const debts = ignored.filter((h) => /(^| )no( |$)/.test(normalizeVietnamese(h)));
  return { ok: true, rows, ignored, writes, notes: debts.length ? [`Cột ${debts.join(", ")} không được nhập. Nợ chép từ sổ tay thì đặt tên cột là Nợ cũ.`] : [] };
}

/** Tính và ghi trong cùng một transaction có khoá: bấm nhập hai lần thì lần sau thấy khách của lần trước. */
export async function importCustomers(table: Table, today: string, approved: (plan: CustomerPlan & { ok: true }) => boolean): Promise<CustomerPlan> {
  return (await getDb()).transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtext('nhap-khach'))");
    const known = await tx.query<KnownCustomer & Record<string, unknown>>(
      `SELECT ${CUSTOMER_COLUMNS}, (EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.cancelled_at IS NULL)
         OR EXISTS (SELECT 1 FROM payments p WHERE p.customer_id = c.id AND p.order_id IS NULL AND p.cancelled_at IS NULL)) AS busy
       FROM customers c ORDER BY c.id`,
    );
    const plan = planCustomers(table, known, today);
    if (plan.ok && approved(plan)) for (const { id, data } of plan.writes) await (id === null ? createCustomer(data, tx) : updateCustomer(id, data, tx));
    return plan;
  });
}
