// File Excel mặt hàng: xuất danh sách (kiêm file mẫu) và đọc file người dùng tải lên.
import type { CellValue, Worksheet } from "exceljs";
import { COLUMNS, columnKey, type Cell, type Table } from "@/lib/admin/import-columns";
import { valuesOf } from "@/lib/admin/product-form";
import { knownFinishes, knownMaterials } from "@/lib/admin/standards";
import type { Category, Product } from "catalogue/schema";

const MAX_BYTES = 4 * 1024 * 1024;
export const MAX_ROWS = 1000;
const NUMERIC = new Set(["diameterMm", "widthMm", "lengthMm", "thicknessMm", "weightKg", "priceFrom"]);

const excel = async () => new (await import("exceljs")).default.Workbook();

function cellsOf(product: Product, categories: Category[]): Cell[] {
  const values = valuesOf(product);
  return COLUMNS.map(({ key }) => {
    if (key === "category") return categories.find((c) => c.slug === product.categorySlug)?.name ?? product.categorySlug;
    if (key === "showOnWeb") return product.showOnWeb ? "Có" : "Không";
    const text = values[key] ?? "";
    return text && NUMERIC.has(key) ? Number(text.replace(",", ".")) : text || null;
  });
}

/** Danh sách mặt hàng đúng các cột nhập được; `products` rỗng thì thành file mẫu trống. */
export async function productSheet(products: Product[], all: Product[], categories: Category[]): Promise<Buffer> {
  const book = await excel();
  book.creator = "Thiện Hiền";
  const sheet = book.addWorksheet("Hàng hoá", { views: [{ state: "frozen", ySplit: 1, xSplit: 2 }] });
  sheet.columns = COLUMNS.map((c) => ({ header: c.header, width: c.width, style: c.numFmt ? { numFmt: c.numFmt } : {} }));
  sheet.getRow(1).font = { bold: true };
  for (const product of products) sheet.addRow(cellsOf(product, categories));

  const guide = book.addWorksheet("Hướng dẫn");
  guide.columns = [{ width: 24 }, { width: 70 }];
  guide.addRow(["Cột", "Cách ghi"]).font = { bold: true };
  for (const c of COLUMNS) guide.addRow([c.header, c.help]);
  guide.addRow([]);
  guide.addRow(["Khi nhập lại", "Ô trống thì giữ như cũ. Mẫu không có trong file thì để yên, không bị xoá."]);
  guide.addRow(["Sửa kích thước", "Ghi lại đủ đường kính, khổ ngang, dài: một ô có số thì ô trống còn lại coi như không có."]);
  const lists: [string, string, string[]][] = [
    ["category", "Danh mục", categories.map((c) => c.name)],
    ["unit", "Đơn vị tính", ["cái", "bộ", "tấm", "mét", "kg"]],
    ["material", "Vật liệu đang dùng", knownMaterials(all)],
    ["finish", "Bề mặt đang dùng", knownFinishes(all)],
    ["showOnWeb", "Hiện trên web", ["Có", "Không"]],
  ];
  for (const [key, title, items] of lists) {
    if (!items.length) continue;
    guide.addRow([]);
    guide.addRow([title]).font = { bold: true };
    const first = guide.rowCount + 1;
    for (const item of items) guide.addRow([item]);
    const letter = sheet.getColumn(COLUMNS.findIndex((c) => c.key === key) + 1).letter;
    // Vật liệu, bề mặt: gợi ý thôi, vẫn cho gõ loại mới
    const strict = key !== "material" && key !== "finish";
    for (let row = 2; row <= products.length + 200; row += 1) {
      sheet.getCell(`${letter}${row}`).dataValidation = { type: "list", allowBlank: true, showErrorMessage: strict, formulae: [`'Hướng dẫn'!$A$${first}:$A$${guide.rowCount}`] };
    }
  }
  return Buffer.from(await book.xlsx.writeBuffer());
}

/** Lấy giá trị thật của ô: chữ nhiều màu, công thức, đường dẫn đều về chữ hoặc số. */
function plainCell(value: CellValue): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if ("richText" in value) return value.richText.map((part) => part.text).join("");
  if ("text" in value) return plainCell(value.text as CellValue);
  if ("result" in value) return plainCell(value.result as CellValue);
  return "error" in value ? String(value.error) : null;
}

const cellsIn = (sheet: Worksheet, line: number): Cell[] => Array.from({ length: Math.min(sheet.columnCount, 60) }, (_, i) => plainCell(sheet.getRow(line).getCell(i + 1).value));

/** Các dòng có chữ dưới dòng tiêu đề; dòng trống và dòng chỉ có định dạng thì bỏ. */
function rowsUnder(sheet: Worksheet, header: number): Table["rows"] {
  const rows: Table["rows"] = [];
  sheet.eachRow((_, line) => {
    const cells = line > header ? cellsIn(sheet, line) : [];
    if (cells.some((cell) => cell !== null && cell !== "")) rows.push({ line, cells });
  });
  return rows;
}

/** Đọc file .xlsx: tìm dòng tiêu đề trong 15 dòng đầu của từng trang tính. */
export async function readTable(file: FormDataEntryValue | null): Promise<{ table: Table } | { error: string }> {
  if (!(file instanceof File) || file.size === 0) return { error: "Chọn file Excel trước." };
  if (file.size > MAX_BYTES) return { error: "File nặng quá 4 MB." };
  const book = await excel();
  try {
    await book.xlsx.load(await file.arrayBuffer());
  } catch {
    return { error: "Không đọc được file. Cần file .xlsx; file .xls cũ thì mở bằng Excel rồi lưu thành .xlsx." };
  }
  for (const sheet of book.worksheets) {
    for (let line = 1; line <= Math.min(15, sheet.rowCount); line += 1) {
      const headers = cellsIn(sheet, line).map((cell) => String(cell ?? "").trim());
      const keys = headers.map(columnKey).filter(Boolean);
      if (keys.length < 2 || !(keys.includes("name") || keys.includes("sku"))) continue;
      const rows = rowsUnder(sheet, line);
      return rows.length > MAX_ROWS ? { error: `File dài quá ${MAX_ROWS} dòng. Chia thành nhiều file.` } : { table: { headers, rows } };
    }
  }
  return { error: "Không thấy dòng tiêu đề có cột Mã hàng hoặc Tên hàng. Dùng file mẫu cho chắc." };
}
