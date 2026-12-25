// Nhập tồn đầu kỳ từ Excel: số đếm được lúc bắt đầu dùng phần mềm, ghi thành phát sinh "dau-ky".
// Mặt hàng đã có phát sinh thì bỏ qua và nói rõ: cộng thêm tồn đầu kỳ lên đó là sai số, phải dùng Đếm lại kho.
import { formatNumber } from "@thien-hien/shared";
import type { Product } from "catalogue/schema";
import { cellText, matchColumn, unitOf, type Cell, type ImportColumn, type PlanRow, type SheetKind, type Table } from "@/lib/admin/import-columns";
import { findByName } from "@/lib/admin/standards";
import { parseQuantity } from "@/lib/sales/money";
import { getDb } from "../db";
import { importTemplate } from "../import-sheet";
import { addMove } from "./stock-moves";

const COLUMNS: ImportColumn[] = [
  { key: "sku", header: "Mã hàng", width: 14, also: ["ma", "ma sp", "ma san pham", "sku"], help: "Điền sẵn, giữ nguyên." },
  { key: "name", header: "Tên hàng", width: 40, also: ["ten", "ten sp", "ten san pham", "mat hang", "hang hoa"], help: "Điền sẵn. Không ghi mã thì máy tìm theo tên." },
  { key: "unit", header: "Đơn vị tính", width: 14, also: ["dvt", "don vi"], help: "Điền sẵn. Đếm theo đúng đơn vị này." },
  { key: "quantity", header: "Tồn đầu kỳ", width: 16, numFmt: "#,##0.###", also: ["ton", "ton kho", "so luong", "sl", "so luong ton"], help: "Số đếm được. Chưa đếm hoặc hết hàng thì để trống." },
];
export const STOCK_SHEET: SheetKind = { keyOf: (header) => matchColumn(header, COLUMNS), needs: ["quantity"], missing: "Cần cột Tồn đầu kỳ cùng cột Mã hàng hoặc Tên hàng. Dùng file mẫu cho chắc." };

/** File mẫu điền sẵn các mặt hàng chưa có phát sinh kho, chỉ còn việc ghi số đếm được. */
export const stockTemplate = (products: Product[]): Promise<Buffer> =>
  importTemplate({
    name: "Tồn đầu kỳ",
    columns: COLUMNS,
    rows: products.map((p) => [p.sku, p.name, p.unit, null]),
    notes: [["Chỉ nhập một lần", "Mặt hàng đã có nhập, bán hoặc đếm kho thì bị bỏ qua. Số chưa đúng thì mở mặt hàng đó ở trang Kho rồi đếm lại."]],
    choices: [],
  });

/** Phát sinh đang có của một mã; `opening`: mới chỉ có tồn đầu kỳ. */
export interface MovedSku {
  sku: string;
  quantity: number;
  opening: boolean;
}
export type StockPlan = { ok: false; message: string } | { ok: true; rows: PlanRow[]; ignored: string[]; notes: string[]; writes: { sku: string; quantity: number }[] };

/** Ô số thật thì lấy thẳng. Chữ "1.200" không rõ là một nghìn hai hay một phẩy hai nên không nhận. */
const quantityOf = (cell: Cell | undefined): number =>
  typeof cell === "number" ? (Math.round(cell * 1000) === cell * 1000 ? cell : Number.NaN) : /^\d{1,3}([.,]\d{3})+$/.test(cellText(cell)) ? Number.NaN : parseQuantity(cellText(cell));

export function planStock(table: Table, products: Product[], moved: MovedSku[]): StockPlan {
  const keys = table.headers.map(STOCK_SHEET.keyOf);
  const at = (key: string) => keys.indexOf(key);
  if (at("quantity") < 0 || (at("sku") < 0 && at("name") < 0)) return { ok: false, message: STOCK_SHEET.missing };
  const history = new Map(moved.map((m) => [m.sku, m]));
  const filled = table.rows.filter(({ cells }) => !["", "0"].includes(cellText(cells[at("quantity")])));
  if (!filled.length) return { ok: false, message: "File chưa có dòng nào ghi số Tồn đầu kỳ." };

  const seen = new Map<string, number>();
  const writes: { sku: string; quantity: number }[] = [];
  const rows = filled.map(({ line, cells }): PlanRow => {
    const text = (key: string) => cellText(cells[at(key)]);
    const product = text("sku") ? products.find((p) => p.sku === text("sku").toUpperCase()) : findByName(products, text("name"));
    const row = { line, code: product?.sku ?? text("sku"), name: product?.name ?? text("name"), details: [], errors: [] };
    if (!product) return { ...row, status: "loi", errors: ["Mã hàng: Không có mặt hàng này ở trang Sản phẩm. Thêm sản phẩm trước rồi nhập tồn."] };
    const quantity = quantityOf(cells[at("quantity")]);
    const before = seen.get(product.sku);
    seen.set(product.sku, line);
    const errors = [
      before ? `Mã hàng: Trùng với dòng ${before}.` : "",
      Number.isFinite(quantity) && quantity > 0 && quantity <= 1_000_000 ? "" : `Tồn đầu kỳ: Không hiểu "${text("quantity")}". Ghi số không có dấu chấm, ví dụ 1200 hoặc 12,5.`,
      text("unit") && unitOf(text("unit")) !== product.unit ? `Đơn vị tính: File ghi ${text("unit")}, phần mềm đếm theo ${product.unit}.` : "",
    ].filter(Boolean);
    if (errors.length) return { ...row, status: "loi", errors };
    const old = history.get(product.sku);
    const amount = (n: number) => `${formatNumber(n)} ${product.unit}`;
    if (old?.opening && old.quantity === quantity) return { ...row, status: "nguyen" };
    if (old) return { ...row, status: "bo", details: [`Đã có trong sổ kho, đang còn ${amount(old.quantity)}. Số chưa đúng thì đếm lại ở trang Kho.`] };
    writes.push({ sku: product.sku, quantity });
    return { ...row, status: "moi", details: [`Tồn đầu kỳ ${amount(quantity)}`] };
  });
  const blank = table.rows.length - filled.length;
  return { ok: true, rows, ignored: table.headers.filter((h, i) => h && !keys[i]), writes, notes: blank ? [`${blank} dòng để trống số lượng, không nhập.`] : [] };
}

/** Tính và ghi trong cùng một transaction có khoá: bấm nhập hai lần thì lần sau thấy phát sinh của lần trước. */
export async function importStock(table: Table, products: Product[], user: string, approved: (plan: StockPlan & { ok: true }) => boolean): Promise<StockPlan> {
  return (await getDb()).transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock(hashtext('nhap-ton-dau-ky'))");
    const moved = await tx.query<MovedSku & Record<string, unknown>>("SELECT sku, sum(quantity)::float8 AS quantity, bool_and(kind = 'dau-ky') AS opening FROM stock_moves GROUP BY sku");
    const plan = planStock(table, products, moved);
    if (plan.ok && approved(plan)) for (const { sku, quantity } of plan.writes) await addMove(tx, { sku, quantity, kind: "dau-ky", user });
    return plan;
  });
}
