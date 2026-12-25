// Cột của file Excel mặt hàng: tên cột chuẩn (dùng cho file mẫu) và các cách gọi khác vẫn nhận ra.
import { normalizeVietnamese } from "@thien-hien/shared";

export type Cell = string | number | boolean | null;
export interface Table {
  headers: string[];
  /** `line`: số dòng trong Excel, để báo lỗi đúng chỗ. */
  rows: { line: number; cells: Cell[] }[];
}

/** Một dòng trong bảng xem trước, dùng chung cho mọi loại file nhập. */
export interface PlanRow {
  line: number;
  /** "bo": đọc được nhưng không nhập, lý do nằm ở `details`. */
  status: "moi" | "sua" | "nguyen" | "bo" | "loi";
  /** Mã hàng hoặc số điện thoại, hiện cạnh số dòng. */
  code: string;
  name: string;
  /** Dòng mới: tóm tắt; dòng sửa: "Giá lẻ từ: 18000 thành 19000". */
  details: string[];
  errors: string[];
}

/** Điều cần biết để tìm dòng tiêu đề của một loại file. */
export interface SheetKind {
  keyOf: (header: string) => string | null;
  /** Phải có ít nhất một trong các cột này. */
  needs: string[];
  missing: string;
}

export interface ImportColumn {
  key: string;
  header: string;
  width: number;
  numFmt?: string;
  /** Cách gọi khác, viết không dấu. */
  also: string[];
  help: string;
}

export const COLUMNS: ImportColumn[] = [
  { key: "sku", header: "Mã hàng", width: 12, also: ["ma", "ma sp", "ma san pham", "sku", "ma so"], help: "Dạng TH-PN07. Để trống thì máy tự cấp số kế tiếp của nhóm." },
  { key: "name", header: "Tên hàng", width: 34, also: ["ten", "ten sp", "ten san pham", "mat hang", "ten mat hang", "ten hang hoa"], help: "Bắt buộc, không trùng nhau vì phiếu bán hàng in theo tên." },
  { key: "category", header: "Danh mục", width: 18, also: ["nhom", "nhom hang", "loai", "loai hang", "phan loai"], help: "Bắt buộc với hàng mới, chọn trong danh sách bên dưới." },
  { key: "unit", header: "Đơn vị tính", width: 12, also: ["dvt", "don vi", "dv tinh"], help: "Bắt buộc với hàng mới: cái, bộ, tấm, mét hoặc kg." },
  { key: "diameterMm", header: "Đường kính (mm)", width: 16, also: ["phi", "ø", "dk"], help: "Hàng tròn: bản lề cối, mâm tròn. Có đường kính thì bỏ trống khổ ngang." },
  { key: "widthMm", header: "Khổ ngang (mm)", width: 16, also: ["kho", "ngang", "rong", "chieu rong", "chieu ngang", "be rong"], help: "Hàng tấm: pano, tôn, mâm vuông." },
  { key: "lengthMm", header: "Dài (mm)", width: 12, also: ["chieu dai", "cao", "chieu cao"], help: "Chiều dài hoặc chiều cao. Tôn cuộn, tôn bán theo mét thì bỏ trống." },
  { key: "thicknessMm", header: "Dày (mm)", width: 12, also: ["do day", "day", "do ly", "ly", "zem", "dem"], help: "Tính bằng mm. Gõ 1 ly hoặc 4 zem cũng được." },
  { key: "material", header: "Vật liệu", width: 16, also: ["chat lieu", "vat tu", "loai thep"], help: "Ghi giống các mẫu đang có; loại mới thì ghi tên mới." },
  { key: "finish", header: "Bề mặt", width: 16, also: ["be mat xu ly", "xu ly be mat", "son"], help: "Mộc, mạ kẽm, sơn tĩnh điện." },
  { key: "weightKg", header: "Khối lượng (kg)", width: 16, also: ["nang", "trong luong", "can nang", "kl"], help: "Của một đơn vị tính. Không biết thì bỏ trống." },
  { key: "packing", header: "Quy cách đóng gói", width: 22, also: ["dong goi", "qc dong goi"], help: "Ví dụ 50 cái một thùng." },
  { key: "priceFrom", header: "Giá lẻ từ (đồng)", width: 16, numFmt: "#,##0", also: ["gia", "gia le", "gia ban", "don gia", "gia le tu"], help: "Để trống thì web hiện Liên hệ báo giá." },
  { key: "showOnWeb", header: "Hiện trên web", width: 14, also: ["len web", "web", "hien web"], help: "Có hoặc Không. Hàng mới để trống là Có; vẫn cần có ảnh mới hiện." },
  { key: "summary", header: "Mô tả ngắn", width: 50, also: ["mo ta", "ghi chu web"], help: "Để trống thì máy tự viết từ quy cách." },
];

/** Cột gộp khổ và dày trong một ô, hay gặp ở file có sẵn: "400 x 600 x 0.8". */
const SIZE = ["kich thuoc", "quy cach", "size", "kt"];

/** Tên cột bỏ dấu, bỏ phần trong ngoặc và dấu chấm. */
const headerName = (header: string) =>
  normalizeVietnamese(header)
    .replace(/\(.*?\)|[.*:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const matchColumn = (header: string, columns: ImportColumn[]): string | null => {
  const name = headerName(header);
  return columns.find((c) => headerName(c.header) === name || c.also.includes(name))?.key ?? null;
};

/** Cột của file mặt hàng. "Kho" là nơi để hàng, không phải "Khổ". */
export function columnKey(header: string): string | null {
  if (/^kho$/i.test(header.trim())) return null;
  return SIZE.includes(headerName(header)) ? "size" : matchColumn(header, COLUMNS);
}

export const PRODUCT_SHEET: SheetKind = { keyOf: columnKey, needs: ["name", "sku"], missing: "Không thấy cột Mã hàng hoặc Tên hàng. Dùng file mẫu cho chắc." };

/** Tiêu đề ghi đơn vị khác mm, kg, ví dụ "Dài (m)": gắn đơn vị đó vào số của từng dòng. */
export function withHeaderUnit(header: string, text: string): string {
  const unit = /\((cm|m|g|ly|zem|dem)\)/i.exec(header)?.[1];
  return unit && /^[\d.,]+$/.test(text) ? `${text} ${unit}` : text;
}

/** Ô Excel thành chữ như người gõ trong form: số 0.8 thành "0,8", đúng/sai thành "có"/"không". */
export function cellText(cell: Cell | undefined): string {
  if (cell === null || cell === undefined) return "";
  if (typeof cell === "boolean") return cell ? "có" : "không";
  if (typeof cell === "string") return cell.trim();
  // Ô số thật không mơ hồ: 2.125 viết thành "2,1250" để không bị đọc là hai nghìn một trăm hai mươi lăm
  return String(Math.round(cell * 10_000) / 10_000).replace(".", ",").replace(/,\d{3}$/, "$&0");
}

/** "18.000 đ", "18,000" -> "18000". Chấm lẻ như "18.5" đổi thành phẩy để bị báo lỗi, không bị đọc thành 185. */
export function priceText(text: string): string {
  const raw = text.replace(/\s*(đ|đồng|vnđ|vnd)$/i, "").trim();
  return /^\d{1,3}([.,\s]\d{3})+$/.test(raw) ? raw.replace(/\D/g, "") : raw.replace(".", ",");
}

const UNITS: Record<string, string> = { cai: "cái", chiec: "cái", bo: "bộ", tam: "tấm", met: "mét", m: "mét", "met dai": "mét", kg: "kg", ky: "kg", ki: "kg", kilogam: "kg" };
export const unitOf = (text: string) => UNITS[normalizeVietnamese(text)] ?? null;

/** "on" là hiện, "" là ẩn, null là không hiểu. */
export function yesNo(text: string): "on" | "" | null {
  const answer = normalizeVietnamese(text);
  if (["co", "x", "1", "yes", "true", "hien"].includes(answer)) return "on";
  return ["khong", "k", "ko", "0", "no", "false", "an"].includes(answer) ? "" : null;
}
