// File Excel để nhập: dựng file mẫu (kèm trang Hướng dẫn) và đọc file người dùng tải lên, dùng chung cho mọi loại.
import type { CellValue, Worksheet } from "exceljs";
import { PRODUCT_SHEET, type Cell, type ImportColumn, type SheetKind, type Table } from "@/lib/admin/import-columns";
import { excelProblem } from "@/lib/admin/upload-file";

export const MAX_ROWS = 1000;

const excel = async () => new (await import("exceljs")).default.Workbook();

/** Danh sách chọn sẵn cho một cột; `strict`: gõ ngoài danh sách thì Excel báo lỗi. */
interface Choice {
  key: string;
  title: string;
  items: string[];
  strict: boolean;
}

interface Template {
  name: string;
  columns: ImportColumn[];
  rows: Cell[][];
  /** Dòng thêm ở trang Hướng dẫn: [việc, cách làm]. */
  notes: [string, string][];
  choices: Choice[];
}

export async function importTemplate({ name, columns, rows, notes, choices }: Template): Promise<Buffer> {
  const book = await excel();
  book.creator = "Thiện Hiền";
  const sheet = book.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1, xSplit: 2 }] });
  sheet.columns = columns.map((c) => ({ header: c.header, width: c.width, style: c.numFmt ? { numFmt: c.numFmt } : {} }));
  sheet.getRow(1).font = { bold: true };
  for (const row of rows) sheet.addRow(row);

  const guide = book.addWorksheet("Hướng dẫn");
  guide.columns = [{ width: 24 }, { width: 70 }];
  guide.addRow(["Cột", "Cách ghi"]).font = { bold: true };
  for (const c of columns) guide.addRow([c.header, c.help]);
  guide.addRow([]);
  for (const note of notes) guide.addRow(note);
  for (const { key, title, items, strict } of choices) {
    if (!items.length) continue;
    guide.addRow([]);
    guide.addRow([title]).font = { bold: true };
    const first = guide.rowCount + 1;
    for (const item of items) guide.addRow([item]);
    const letter = sheet.getColumn(columns.findIndex((c) => c.key === key) + 1).letter;
    for (let row = 2; row <= rows.length + 200; row += 1) {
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
export async function readTable(file: FormDataEntryValue | null, kind: SheetKind = PRODUCT_SHEET): Promise<{ table: Table } | { error: string }> {
  if (!(file instanceof File) || file.size === 0) return { error: "Chọn file Excel trước." };
  const heavy = excelProblem(file);
  if (heavy) return { error: heavy };
  const book = await excel();
  try {
    await book.xlsx.load(await file.arrayBuffer());
  } catch {
    return { error: "Không đọc được file. Cần file .xlsx; file .xls cũ thì mở bằng Excel rồi lưu thành .xlsx." };
  }
  for (const sheet of book.worksheets) {
    for (let line = 1; line <= Math.min(15, sheet.rowCount); line += 1) {
      const headers = cellsIn(sheet, line).map((cell) => String(cell ?? "").trim());
      const keys = headers.map(kind.keyOf).filter((key) => key !== null);
      if (keys.length < 2 || !kind.needs.some((key) => keys.includes(key))) continue;
      const rows = rowsUnder(sheet, line);
      return rows.length > MAX_ROWS ? { error: `File dài quá ${MAX_ROWS} dòng. Chia thành nhiều file.` } : { table: { headers, rows } };
    }
  }
  return { error: `Không thấy dòng tiêu đề. ${kind.missing}` };
}
