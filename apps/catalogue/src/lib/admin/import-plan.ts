// Tính trước một lần nhập Excel: từng dòng sẽ thêm mới, sửa gì, hay sai ở đâu. Không ghi gì.
// - Nhận mặt hàng theo mã; dòng không ghi mã thì theo tên. Nhập lại cùng một file không sinh bản sao.
// - Ô trống là giữ như cũ; mẫu không có trong file thì để yên, không xoá.
// - Mọi luật kiểm mặt hàng nằm ở productFromForm.
import { normalizeVietnamese } from "@thien-hien/shared";
import { formatNumber } from "@/lib/format";
import type { Category, Product } from "@/lib/schema";
import type { FieldErrors, Values } from "./form";
import { cellText, COLUMNS, columnKey, priceText, unitOf, withHeaderUnit, yesNo, type Table } from "./import-columns";
import { parseSize, parseThickness, plain } from "./measure";
import { productFromForm, SPEC_ROWS, valuesOf } from "./product-form";
import { knownFinishes, knownMaterials, sameName, standardSpelling } from "./standards";

export interface PlanRow {
  line: number;
  status: "moi" | "sua" | "nguyen" | "loi";
  sku: string;
  name: string;
  /** Hàng mới: tóm tắt; hàng sửa: "Giá lẻ từ: 18000 thành 19000". */
  details: string[];
  errors: string[];
}

export type Plan = { ok: false; message: string } | { ok: true; rows: PlanRow[]; ignored: string[]; products: Product[] };

interface Context {
  products: Product[];
  categories: Category[];
  /** Mã đã có đơn hoặc phát sinh kho: không đổi đơn vị tính. */
  used: Set<string>;
}

const TITLE: Record<string, string> = { ...Object.fromEntries(COLUMNS.map((c) => [c.key, c.header])), categorySlug: "Danh mục", slug: "Đường dẫn", specs: "Thông số" };
const SIZE_KEYS = ["diameterMm", "widthMm", "lengthMm"];

/** "Bản lề cối", "Bản lề / Bản lề cối" hay đường dẫn ban-le-coi đều được. */
function categoryOf(text: string, categories: Category[]): string | null {
  const name = normalizeVietnamese(text.split(/[/>]/).at(-1) ?? "");
  return categories.find((c) => normalizeVietnamese(c.name) === name || c.slug === name)?.slug ?? null;
}

/** Xoá dòng thông số viết tay cùng loại khi file đã cho số mới, để số mới được hiện ra. */
function dropWritten(values: Values, label: string) {
  for (let i = 0; i < SPEC_ROWS; i += 1) if (values[`spec-${i}-label`] === label) values[`spec-${i}-label`] = values[`spec-${i}-value`] = "";
}

/** Chồng các ô có chữ của một dòng lên giá trị đang lưu. Ba cột kích thước đi liền nhau: một ô có số thì ô trống bên cạnh nghĩa là không có. */
function merge(base: Values, cells: Values, columns: (string | null)[], categories: Category[], errors: FieldErrors): Values {
  const values = { ...base, ...cells };
  if (cells.size) {
    const parsed = parseSize(cells.size);
    if (!parsed) errors.size = `Không hiểu kích thước "${cells.size}". Ghi dạng 400 × 600 × 0,8 hoặc Ø16 × 100.`;
    const { diameter, width, length } = parsed?.size ?? {};
    const text = (n: number | undefined) => (n ? plain(n) : "");
    Object.assign(values, { diameterMm: text(diameter), widthMm: text(width), lengthMm: text(length) });
    if (parsed?.thickness && !cells.thicknessMm) values.thicknessMm = text(parsed.thickness);
  } else if (SIZE_KEYS.some((key) => cells[key])) for (const key of SIZE_KEYS) if (columns.includes(key)) values[key] = cells[key] ?? "";
  if (cells.size || SIZE_KEYS.some((key) => cells[key])) dropWritten(values, "Kích thước");
  if (parseThickness(values.thicknessMm) !== parseThickness(base.thicknessMm)) dropWritten(values, "Độ dày");
  if (!sameName(values.material ?? "", base.material ?? "")) dropWritten(values, "Vật liệu");
  if (!sameName(values.finish ?? "", base.finish ?? "")) dropWritten(values, "Bề mặt");
  if (cells.category) {
    const slug = categoryOf(cells.category, categories);
    if (slug) values.categorySlug = slug;
    else errors.category = `Không có danh mục "${cells.category}".`;
  }
  if (cells.unit) {
    const unit = unitOf(cells.unit);
    if (unit) values.unit = unit;
    else errors.unit = `Không nhận "${cells.unit}", chỉ có cái, bộ, tấm, mét, kg.`;
  }
  if (cells.priceFrom) values.priceFrom = priceText(cells.priceFrom);
  if (cells.showOnWeb) {
    const shown = yesNo(cells.showOnWeb);
    if (shown === null) errors.showOnWeb = "Ghi Có hoặc Không.";
    else values.showOnWeb = shown;
  }
  return values;
}

function changesOf(before: Product, after: Product): string[] {
  const [old, now] = [valuesOf(before), valuesOf(after)];
  const web = (value: string | undefined) => (value === "on" ? "Có" : "Không");
  return Object.keys(TITLE).flatMap((key) => {
    if ((old[key] ?? "") === (now[key] ?? "")) return [];
    if (key === "summary") return [now.summary ? "Đổi mô tả ngắn" : "Viết lại mô tả ngắn từ quy cách"];
    if (key === "priceFrom") return [`${TITLE[key]}: ${before.priceFrom ? formatNumber(before.priceFrom) : "trống"} thành ${formatNumber(after.priceFrom ?? 0)}`];
    if (key === "showOnWeb") return [`${TITLE[key]}: ${web(old[key])} thành ${web(now[key])}`];
    return [`${TITLE[key]}: ${old[key] || "trống"} thành ${now[key] || "trống"}`];
  });
}

export function planImport(table: Table, { products, categories, used }: Context): Plan {
  const keys = table.headers.map(columnKey);
  if (!keys.includes("name") && !keys.includes("sku")) return { ok: false, message: "Không thấy cột Mã hàng hoặc Tên hàng. Dùng file mẫu cho chắc." };
  const twice = keys.find((key, i) => key && keys.indexOf(key) !== i);
  if (twice) return { ok: false, message: `File có hai cột cùng là ${TITLE[twice] ?? "Kích thước"}. Bỏ bớt một cột rồi thử lại.` };

  const read = (cells: Table["rows"][number]["cells"]): Values =>
    Object.fromEntries(keys.flatMap((key, i) => (key && cellText(cells[i]) ? [[key, withHeaderUnit(table.headers[i] ?? "", cellText(cells[i]))]] : [])));
  const lines = table.rows.map(({ line, cells }) => ({ line, cells: read(cells) })).filter(({ cells }) => Object.keys(cells).length);
  if (!lines.length) return { ok: false, message: "File chưa có dòng hàng nào dưới dòng tiêu đề." };
  const reserved = lines.map(({ cells }) => (cells.sku ?? "").toUpperCase());

  let list = products;
  const seen = new Map<string, number>();
  const rows = lines.map(({ line, cells }): PlanRow => {
    const sku = cells.sku?.toUpperCase();
    const existing = list.find((p) => (sku ? p.sku === sku : sameName(p.name, cells.name ?? "")));
    const errors: FieldErrors = {};
    const base = existing ? valuesOf(existing) : { showOnWeb: "on", showPrice: "on" };
    const values = merge(base, cells, keys, categories, errors);
    const before = existing && seen.get(existing.sku);
    if (before) errors.sku = `Trùng với dòng ${before}.`;
    if (existing && used.has(existing.sku) && values.unit !== existing.unit) errors.unit = "Đã có đơn hoặc phát sinh kho nên không đổi được đơn vị tính.";
    const result = productFromForm(values, { products: list, categories, originalSku: existing?.sku ?? null, reserved });
    const found = { ...(result.ok ? {} : result.errors), ...errors };
    // Ô danh mục, kích thước gộp đã báo rồi thì không nhắc lại dưới tên khác
    if (errors.category) delete found.categorySlug;
    if (errors.size) delete found.thicknessMm;
    const row = { line, sku: sku ?? existing?.sku ?? "", name: cells.name ?? existing?.name ?? "" };
    if (!result.ok || Object.keys(found).length) return { ...row, status: "loi", details: [], errors: Object.entries(found).map(([key, text]) => `${TITLE[key] ?? "Kích thước"}: ${text}`) };

    const product = result.data;
    seen.set(product.sku, line);
    const fresh = [
      product.filters.material && !standardIn(product.filters.material, knownMaterials(list)) && `Vật liệu mới: ${product.filters.material}`,
      product.filters.finish && !standardIn(product.filters.finish, knownFinishes(list)) && `Bề mặt mới: ${product.filters.finish}`,
    ].filter((note): note is string => Boolean(note));
    const saved = { ...row, sku: product.sku, name: product.name, errors: [] };
    if (!existing) {
      list = [...list, product];
      return { ...saved, status: "moi", details: [product.mainSpec, ...fresh] };
    }
    const details = changesOf(existing, product);
    if (!details.length) return { ...saved, status: "nguyen", details };
    list = list.map((p) => (p.sku === product.sku ? product : p));
    return { ...saved, status: "sua", details: [...details, ...fresh] };
  });
  return { ok: true, rows, ignored: table.headers.filter((h, i) => h && !keys[i]), products: list };
}

const standardIn = (value: string, known: string[]) => known.includes(standardSpelling(value, known));
