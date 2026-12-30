// Đọc tin khách nhắn (tin "Hỏi giá qua Zalo" của trang khách, hoặc khách tự gõ) thành các dòng hàng.
// Dòng nào không chắc thì trả về nguyên văn trong `missed` để người bán tự tìm; không đoán mặt hàng.
import { normalizeVietnamese } from "@thien-hien/shared";
import { parseQuantity, quantityText } from "./money";

export interface PastedOrder {
  /** quantity là chữ trong ô số lượng; rỗng khi tin không ghi số, để người bán điền. */
  lines: { sku: string; quantity: string }[];
  missed: string[];
  note: string;
}

const NUM = String.raw`(\d[\d.,]*)`;
const UNIT = "(?:cai|bo|tam|met|kg|ky|cay|cuon|cap|m)(?![a-z0-9])";
// Thứ tự là độ chắc: có chữ SL, có đơn vị, "x 50" ở cuối, số đứng đầu, số đứng cuối, chỉ có số
const QUANTITY = [String.raw`\bsl\s*[:=]?\s*${NUM}(?:\s*${UNIT})?`, String.raw`(?:^|\s)${NUM}\s*${UNIT}`, String.raw`(?:^|\s)x\s*${NUM}$`, String.raw`^${NUM}\s+`, String.raw`\s${NUM}$`, String.raw`^${NUM}$`].map((source) => new RegExp(source));
// Mỗi món một dòng, hoặc cách nhau bằng dấu ; và ", 5 cái". Dấu nằm trong ngoặc là của quy cách: "(100 × 70 mm, 2 lỗ)"
const BETWEEN = /\n|(?:;|,\s+(?=\d))(?![^()\n]*\))/;
const GREETING = /:$|^(xin )?chao\b|^alo\b|^cam on\b/;

/** "1.000" là một nghìn, "1,5" là một rưỡi. */
function toQuantity(text: string): string {
  const raw = text.replace(/[.,]+$/, "");
  const value = parseQuantity(/^\d{1,3}(\.\d{3})+$/.test(raw) ? raw.replaceAll(".", "") : raw);
  return value > 0 ? quantityText(value) : "";
}

function takeQuantity(text: string): { quantity: string; rest: string } {
  for (const pattern of QUANTITY) {
    const match = pattern.exec(text);
    const quantity = toQuantity(match?.[1] ?? "");
    if (match && quantity) return { quantity, rest: text.replace(match[0], " ").trim() };
  }
  return { quantity: "", rest: text };
}

const words = (text: string) => normalizeVietnamese(text).split(/[^a-z0-9]+/).filter(Boolean);

/** Mọi chữ trong tin đều có trong tên hàng, kể cả gõ tắt ("ban le 16 ly"). Khớp nhiều mặt hàng thì chỉ nhận khi gõ đủ tên. */
function byShortName<P extends { name: string }>(products: P[], text: string): P | null {
  const typed = words(text);
  const hits = typed.length ? products.filter((p) => typed.every((word) => words(p.name).includes(word))) : [];
  return (hits.length === 1 ? hits[0] : hits.find((p) => words(p.name).length === typed.length)) ?? null;
}

/** Tin có đủ tên hàng và thêm lời khác ("ban le coi 16 ly giao som nhe"): lấy tên dài nhất, hai tên dài bằng nhau thì thôi. */
function byFullName<P extends { name: string }>(products: P[], text: string): P | null {
  const typed = words(text);
  const full = products.filter((p) => words(p.name).every((word) => typed.includes(word))).toSorted((a, b) => words(b.name).length - words(a.name).length);
  return full[0] && words(full[0].name).length > words(full[1]?.name ?? "").length ? full[0] : null;
}

function readLine<P extends { sku: string; name: string }>(products: P[], line: string): { product: P | null; quantity: string } {
  const text = normalizeVietnamese(line).replace(/^(\d{1,2}[.)]\s*(?=\D)|[-*+•]\s*)/, "");
  for (const match of text.matchAll(/(?:\bth\s*-?\s*)?\b([a-z]{2})\s*-?\s*(\d{2,3})\b/g)) {
    const product = products.find((p) => p.sku.toLowerCase() === `th-${match[1]}${match[2]}`);
    if (product) return { product, quantity: takeQuantity(text.replace(match[0], " ").replace(/\s+/g, " ").trim()).quantity };
  }
  // Tên có số ("cối 16 ly"): số ấy là tên chứ không phải số lượng, nên thử cả câu trước
  const whole = byShortName(products, text);
  if (whole) return { product: whole, quantity: "" };
  const { quantity, rest } = takeQuantity(text);
  return { product: byShortName(products, rest) ?? byFullName(products, rest), quantity };
}

export function parsePastedOrder(message: string, products: { sku: string; name: string }[]): PastedOrder {
  const found = new Map<string, string>();
  const missed: string[] = [];
  let note = "";
  for (const raw of message.split(BETWEEN)) {
    const line = raw.trim();
    const noted = /^ghi chú\s*:\s*(.+)$/iu.exec(line.normalize("NFC"));
    if (noted?.[1]) note = noted[1];
    if (!line || noted) continue;
    const { product, quantity } = readLine(products, line);
    if (!product) {
      if (!GREETING.test(normalizeVietnamese(line))) missed.push(line);
      continue;
    }
    const before = parseQuantity(found.get(product.sku) ?? "");
    const now = parseQuantity(quantity);
    found.set(product.sku, Number.isNaN(before) ? quantity : quantityText(before + (Number.isNaN(now) ? 0 : now)));
  }
  return { lines: [...found].map(([sku, quantity]) => ({ sku, quantity })), missed, note };
}
