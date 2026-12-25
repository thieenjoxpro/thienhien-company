// Tình trạng tồn của một mặt hàng so với mức tối thiểu.
export interface StockLevel {
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  minimum: number;
}

export type StockStatus = "am" | "thieu" | "du";

/** am: bán vượt tồn; thieu: dưới mức tối thiểu; du: còn đủ hoặc chưa đặt mức. */
export const stockStatus = ({ quantity, minimum }: Pick<StockLevel, "quantity" | "minimum">): StockStatus => (quantity < 0 ? "am" : minimum > 0 && quantity < minimum ? "thieu" : "du");

export function stockLevels(products: { sku: string; name: string; unit: string }[], stock: Record<string, number>, minimums: Record<string, number>): StockLevel[] {
  return products
    .map((p) => ({ sku: p.sku, name: p.name, unit: p.unit, quantity: stock[p.sku] ?? 0, minimum: minimums[p.sku] ?? 0 }))
    .toSorted((a, b) => a.name.localeCompare(b.name, "vi"));
}

/** Số cần làm hoặc mua thêm để về mức tối thiểu (bán âm thì ít nhất bù đủ phần âm). */
export const shortage = ({ quantity, minimum }: Pick<StockLevel, "quantity" | "minimum">): number => Math.max(0, Math.round((Math.max(minimum, 0) - quantity) * 1000) / 1000);
