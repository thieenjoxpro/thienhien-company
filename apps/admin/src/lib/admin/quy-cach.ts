// Quy cách của mặt hàng: khổ, dày, vật liệu, bề mặt, khối lượng, đóng gói nhập thành từng ô riêng.
// Bảng thông số, bộ lọc, thông số chính, mô tả ngắn trên web đều sinh từ đây, nên không có hai nơi ghi cùng một số.
// Dữ liệu lưu vẫn đúng ProductSchema cũ: readSpec đọc ngược từ sản phẩm đã lưu, specRows viết ra.
import { normalizeVietnamese } from "@thien-hien/shared";
import { thicknessText } from "catalogue/filters";
import type { Product } from "catalogue/schema";
import { parseSize, parseThickness, parseWeight, plain, sizeText, type Size } from "./measure";

type Row = Product["specs"][number];

export interface QuyCach {
  size: Size;
  thickness?: number | undefined;
  material: string;
  finish: string;
  weight?: number | undefined;
  packing: string;
  /** Dòng thông số khác, hoặc dòng chuẩn viết tay (ví dụ "Kích thước: theo yêu cầu") thì dùng chữ này. */
  extra: Row[];
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** "Thép CT3" -> "thép CT3", nhưng "CT3" giữ nguyên. */
const lower = (text: string) => (/^\p{Lu}\p{Ll}/u.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);

export function readSpec(product: Product): QuyCach {
  const rows = new Map(product.specs.map((row) => [row.label, row.value]));
  const row = (label: string) => rows.get(label) ?? "";
  const parsed = parseSize(row("Kích thước"));
  const size = parsed && sizeText(parsed.size) === row("Kích thước") ? parsed.size : {};
  const rowThickness = parseThickness(row("Độ dày")) || undefined;
  const thickness = product.filters.thicknessMm ?? rowThickness;
  const material = product.filters.material ?? row("Vật liệu");
  const finish = product.filters.finish ?? row("Bề mặt");
  const weight = parseWeight(row("Khối lượng")) || undefined;
  // Dòng nào sinh lại được từ các ô thì bỏ khỏi phần "khác"
  const derived: Record<string, boolean> = {
    "Kích thước": Boolean(sizeText(size)),
    "Độ dày": thickness !== undefined && rowThickness === thickness,
    "Vật liệu": row("Vật liệu") === material,
    "Bề mặt": row("Bề mặt") === finish,
    "Khối lượng": weight !== undefined,
    "Đơn vị tính": normalizeVietnamese(row("Đơn vị tính")) === normalizeVietnamese(product.unit),
    "Quy cách đóng gói": true,
  };
  return { size, thickness, material, finish, weight, packing: row("Quy cách đóng gói"), extra: product.specs.filter((s) => !derived[s.label]) };
}

/** Bảng thông số trên web, đúng thứ tự của SpecTable. */
export function specRows(q: QuyCach, unit: string): Row[] {
  const standard: Row[] = [
    { label: "Kích thước", value: sizeText(q.size) },
    { label: "Độ dày", value: q.thickness ? `${thicknessText(q.thickness)} mm` : "" },
    { label: "Vật liệu", value: q.material },
    { label: "Bề mặt", value: q.finish },
    { label: "Khối lượng", value: q.weight ? `${plain(q.weight)} kg` : "" },
    { label: "Đơn vị tính", value: capital(unit) },
    { label: "Quy cách đóng gói", value: q.packing },
  ];
  const written = new Map(q.extra.map((row) => [row.label, row.value]));
  const known = new Set(standard.map((row) => row.label));
  return [...standard.map((row) => ({ ...row, value: written.get(row.label) ?? row.value })).filter((row) => row.value), ...q.extra.filter((row) => !known.has(row.label))];
}

const valueOf = (specs: Row[], label: string) => specs.find((row) => row.label === label)?.value ?? "";

/** Có kích thước hoặc độ dày: điều kiện để mặt hàng được hiện trên trang khách. */
export const hasMeasure = (specs: Row[]): boolean => Boolean(valueOf(specs, "Kích thước") || valueOf(specs, "Độ dày"));

/** Dòng ngắn dưới tên trên thẻ: "400 × 600 × 0,8 mm", "Ø16 × 100 mm", "Khổ 1070 mm, dày 0,4 mm". */
export function mainSpecOf(q: QuyCach, specs: Row[]): string {
  const [size, thick] = [valueOf(specs, "Kích thước"), valueOf(specs, "Độ dày")];
  if (!size) return thick && `Dày ${thick}`;
  if (!thick || (q.size.diameter && q.size.length)) return size;
  const exact = size === sizeText(q.size) && (q.size.diameter || (q.size.width && q.size.length));
  return exact ? `${size.replace(/ mm$/, "")} × ${thick}` : `${size}, dày ${thick}`;
}

/** Một câu tả hàng từ số đo thật, dùng khi người nhập để trống ô mô tả. Tên ngắn, chưa có số đo vẫn phải đủ 20 ký tự của schema. */
export function summaryOf(name: string, specs: Row[], unit: string): string {
  const [material, thick, finish] = [lower(valueOf(specs, "Vật liệu")), valueOf(specs, "Độ dày"), valueOf(specs, "Bề mặt")];
  const parts = [name, lower(valueOf(specs, "Kích thước")), [material, thick && `dày ${thick}`].filter(Boolean).join(" "), finish && `bề mặt ${lower(finish)}`].filter(Boolean);
  const text = parts.join(", ");
  if (text.length >= 20) return `${text}.`;
  const short = `${text}, bán theo ${unit}.`;
  return short.length < 20 ? `${text}, bán tại xưởng theo ${unit}.` : short;
}
