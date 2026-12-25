// Cột của file Excel khách hàng, file mẫu, và cách đọc các ô hay bị Excel đổi dạng: số điện thoại, mã số thuế, ngày.
import type { ImportColumn } from "@/lib/admin/import-columns";
import { importTemplate } from "../import-sheet";

// Cột số điện thoại và mã số thuế để dạng chữ (@), không thì Excel bỏ số 0 ở đầu
export const CUSTOMER_IMPORT: ImportColumn[] = [
  { key: "name", header: "Tên khách", width: 32, also: ["ten", "ho ten", "khach", "khach hang", "ten khach hang", "ten kh"], help: "Bắt buộc. Có phân biệt dấu: Hùng và Hưng là hai khách." },
  { key: "phone", header: "Số điện thoại", width: 16, numFmt: "@", also: ["sdt", "so dt", "dien thoai", "dt", "phone", "di dong"], help: "Nên có. Hai khách trùng tên thì phải có để phân biệt." },
  { key: "kind", header: "Loại", width: 10, also: ["loai khach", "nhom khach"], help: "Sỉ hoặc Lẻ. Khách mới để trống là Sỉ." },
  { key: "openingDebt", header: "Nợ cũ (đồng)", width: 18, numFmt: "#,##0", also: ["no dau ky", "no so tay"], help: "Số nợ chép từ sổ tay sang, trước khi dùng phần mềm. Không nợ thì để trống." },
  { key: "openingOn", header: "Nợ tính tới ngày", width: 18, numFmt: "dd/mm/yyyy", also: ["tinh toi ngay", "ngay chot", "ngay chot so"], help: "Ngày chốt sổ tay. Để trống thì lấy ngày nhập file." },
  { key: "address", header: "Địa chỉ", width: 36, also: ["dc", "dia chi giao hang"], help: "In trên phiếu." },
  { key: "area", header: "Khu vực", width: 18, also: ["khu", "tinh", "quan"], help: "Ví dụ: Bình Tân, Long An." },
  { key: "company", header: "Tên công ty", width: 36, also: ["cong ty"], help: "Để xuất hoá đơn." },
  { key: "taxCode", header: "Mã số thuế", width: 18, numFmt: "@", also: ["mst"], help: "10 số, chi nhánh thêm gạch và 3 số, hoặc 12 số." },
  { key: "email", header: "Email nhận hoá đơn", width: 26, also: ["email"], help: "Ví dụ ketoan@congty.vn." },
  { key: "note", header: "Điều cần nhớ", width: 36, also: ["ghi chu"], help: "Hiện ở đầu trang của khách." },
];

export const customerTemplate = (areas: string[]): Promise<Buffer> =>
  importTemplate({
    name: "Khách hàng",
    columns: CUSTOMER_IMPORT,
    rows: [],
    notes: [
      ["Khi nhập lại", "Khách trùng tên và số điện thoại thì được cập nhật, không sinh bản sao. Ô trống thì giữ như cũ."],
      ["Nợ cũ", "Khách đã có đơn hoặc đã trả tiền trong phần mềm thì sửa nợ cũ ở trang của khách, không sửa bằng file này."],
    ],
    choices: [
      { key: "kind", title: "Loại", items: ["Sỉ", "Lẻ"], strict: true },
      { key: "area", title: "Khu vực đang dùng", items: areas, strict: false },
    ],
  });

export const nameKey = (name: string | undefined) => (name ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");

/** Thêm lại số 0 Excel đã bỏ, đổi +84 về 0, dấu gạch thành khoảng trắng. */
export function phoneText(text: string): string {
  const compact = text.replace(/[\s.()-]/g, "");
  if (/^\+?84\d{9,10}$/.test(compact)) return `0${compact.replace(/^\+?84/, "")}`;
  if (/^[2-9]\d{8,9}$/.test(compact)) return `0${compact}`;
  return text.replace(/[()-]/g, " ").replace(/\s+/g, " ").trim();
}
/** Để so hai số điện thoại viết khác kiểu. */
export const phoneKey = (text: string | null | undefined) => phoneText(text ?? "").replace(/\D/g, "");

/** Mã số thuế 10 hoặc 12 số bị Excel bỏ mất số 0 đầu thì thêm lại. */
export const taxText = (text: string) => {
  const compact = text.replace(/\s/g, "");
  return /^(\d{9}|\d{11})$/.test(compact) ? `0${compact}` : compact;
};

/** "20/12/2026", "20-12-26" thành 2026-12-20; ô ngày của Excel đã ở dạng đó sẵn. Không hiểu thì trả nguyên chữ. */
export function dayText(text: string): string {
  const [, d = "", m = "", y = ""] = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(text.trim()) ?? [];
  return d ? `${y.length === 2 ? `20${y}` : y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : text.trim();
}
