// Đọc số đo người ta hay gõ: "0,8", "0.8 mm", "1 ly", "4 zem", "1.250", "1,2 m", "Ø16 x 100", "400x600x0.8".
// Rỗng trả undefined, không hiểu trả NaN (hoặc null với kích thước) để báo lỗi đúng ô.
import { normalizeVietnamese } from "@thien-hien/shared";

const round = (n: number) => Math.round(n * 1000) / 1000;

/** "0,8" hoặc "0.8" -> 0.8 */
function decimal(text: string): number {
  return /^\d+([.,]\d+)?$/.test(text) ? Number(text.replace(",", ".")) : Number.NaN;
}

/** Tách số và đơn vị; nhân theo bảng đơn vị cho phép ("" là không ghi đơn vị). */
function measured(text: string | undefined, units: Record<string, number>, toNumber: (digits: string, unit: string) => number): number | undefined {
  const raw = normalizeVietnamese(text ?? "");
  if (!raw) return undefined;
  const [, digits = "", unit = ""] = /^([\d.,]+)\s*([a-z]*)$/.exec(raw) ?? [];
  const factor = units[unit];
  return factor === undefined ? Number.NaN : round(toNumber(digits, unit) * factor);
}

/** Độ dày theo mm. 1 ly = 1 mm; 1 zem (dem) = 0,1 mm, cách gọi quen của tôn. */
export const parseThickness = (text: string | undefined) => measured(text, { "": 1, mm: 1, ly: 1, li: 1, zem: 0.1, dem: 0.1 }, decimal);

/** Khổ, dài, đường kính theo mm; "1.250" là một nghìn hai trăm năm mươi, nhưng "1,075 m" là 1075. "Ø16" và "phi 16" là 16. */
export const parseLength = (text: string | undefined) =>
  measured(normalizeVietnamese(text ?? "").replace(/^(ø|phi)\s*/, ""), { "": 1, mm: 1, cm: 10, m: 1000 }, (digits, unit) =>
    ["", "mm"].includes(unit) && /^\d{1,3}([.,]\d{3})+$/.test(digits) ? Number(digits.replace(/[.,]/g, "")) : decimal(digits),
  );

export const parseWeight = (text: string | undefined) => measured(text, { "": 1, kg: 1, g: 0.001 }, decimal);

export interface Size {
  diameter?: number | undefined;
  width?: number | undefined;
  length?: number | undefined;
}

/** Số kiểu Việt không chấm hàng nghìn: 1070, 12,7 */
export const plain = (n: number) => String(n).replace(".", ",");

/** Chữ hiện trên web: "Ø16 × 100 mm", "400 × 600 mm", "Khổ 1070 mm". Không có số nào thì rỗng. */
export function sizeText({ diameter, width, length }: Size): string {
  if (diameter) return length ? `Ø${plain(diameter)} × ${plain(length)} mm` : `Ø${plain(diameter)} mm`;
  if (width) return length ? `${plain(width)} × ${plain(length)} mm` : `Khổ ${plain(width)} mm`;
  return length ? `Dài ${plain(length)} mm` : "";
}

/** Đọc một ô kích thước gộp. Số thứ ba (hoặc số dưới 10 sau đường kính) là độ dày. */
export function parseSize(text: string): { size: Size; thickness?: number | undefined } | null {
  const [body = "", thick] = normalizeVietnamese(text).split(/,?\s*day\s+/);
  const [, kind = "", rest = ""] = /^(ø|phi|kho|dai)?\s*(.+)$/.exec(body.trim()) ?? [];
  const parts = rest.split(/\s*[x*×]\s*/);
  const numbers = parts.map((part) => parseLength(part) ?? Number.NaN);
  let thickness = parseThickness(thick);
  const round2 = kind === "ø" || kind === "phi";
  // "400 × 600 × 0,8", "Ø90 × 2,0": số cuối là độ dày
  if (numbers.length === 3 || (round2 && numbers.length === 2 && (numbers[1] ?? 0) < 10)) {
    numbers.pop();
    thickness = parseThickness(parts.at(-1));
  }
  const [first, second] = numbers;
  if (!first || numbers.length > 2 || numbers.some(Number.isNaN) || Number.isNaN(thickness ?? 0)) return null;
  if (round2) return { size: { diameter: first, length: second }, thickness };
  if (kind === "dai") return second ? null : { size: { length: first }, thickness };
  return { size: { width: first, length: second }, thickness };
}
