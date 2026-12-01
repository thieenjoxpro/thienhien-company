"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitStockReceipt } from "@/app/admin/_actions/stock";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { lineAmount } from "@/lib/sales/order";
import { moneyText, parseMoney, parseQuantity, quantityText } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import { validateReceipt, type ReceiptErrors, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { ProductPicker } from "./ProductPicker";
import { ReceiptLineRow } from "./ReceiptLineRow";
import { TextField } from "./TextField";

interface Props {
  products: SaleProduct[];
  /** Mặt hàng nhập gần đây, hiện sẵn để chạm một lần là thêm. */
  top: SaleProduct[];
  lastCosts: Record<string, number>;
}

/** Bỏ các khoá lỗi đã sửa. */
const without = (errors: ReceiptErrors, ...keys: string[]): ReceiptErrors => Object.fromEntries(Object.entries(errors).filter(([k]) => !keys.includes(k)));

const toInput = (supplier: string, note: string, lines: SaleLine[]): StockReceiptInput => ({
  supplier,
  note,
  lines: lines.map((l) => ({ sku: l.sku, quantity: parseQuantity(l.quantity), unitCost: parseMoney(l.price) })),
});

/** Form phiếu nhập kho: chọn hàng, gõ số lượng và giá nhập (không bắt buộc), lưu là cộng tồn ngay. */
export function StockReceiptForm({ products, top, lastCosts }: Props) {
  const router = useRouter();
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [errors, setErrors] = useState<ReceiptErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const bySku = new Map(products.map((p) => [p.sku, p]));

  const add = (product: SaleProduct) => {
    setErrors((e) => without(e, "lines"));
    setLines((current) => {
      const i = current.findIndex((l) => l.sku === product.sku);
      if (i === -1) return [...current, { sku: product.sku, quantity: "1", price: moneyText(lastCosts[product.sku] ?? 0) }];
      const q = parseQuantity(current[i]?.quantity ?? "");
      return current.map((l, j) => (j === i ? { ...l, quantity: quantityText(Number.isFinite(q) ? q + 1 : 1) } : l));
    });
  };
  const update = (index: number, patch: Partial<SaleLine>) => {
    setLines((current) => current.map((l, i) => (i === index ? { ...l, ...patch } : l)));
    setErrors((e) => without(e, `line-${index}-quantity`, `line-${index}-cost`));
  };
  // bỏ một dòng thì lỗi theo chỉ số của các dòng sau không còn đúng chỗ: xoá hết, lần lưu sau kiểm lại
  const remove = (index: number) => {
    setLines((current) => current.filter((_, i) => i !== index));
    setErrors({});
  };

  const total = lines.reduce((sum, l) => sum + lineAmount(parseQuantity(l.quantity), parseMoney(l.price)), 0);

  const save = async () => {
    const input = toInput(supplier, note, lines);
    const found = validateReceipt(input);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const result = await submitStockReceipt(input);
      if (result.ok) {
        router.push(`/admin/kho/phieu-nhap/${result.id}?moi=1`); // giữ "Đang lưu" tới khi sang trang phiếu
        return;
      }
      setErrors(result.errors);
    } catch {
      setFailure("Chưa lưu được, kiểm tra mạng rồi bấm lưu lại. Phiếu vẫn còn nguyên.");
    }
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-8 text-sale">
      <section aria-labelledby="nhap-chon" className="flex flex-col gap-4">
        <h2 id="nhap-chon" className="text-sale-lg font-semibold">
          1. Chọn hàng nhập về
        </h2>
        <ProductPicker products={products} top={top} lines={lines} onAdd={add} />
      </section>

      <section aria-labelledby="nhap-dong" className="flex flex-col gap-4">
        <h2 id="nhap-dong" className="text-sale-lg font-semibold">
          2. Số lượng và giá nhập
        </h2>
        {lines.length ? (
          <ul className="flex flex-col">
            {lines.map((line, i) => (
              <ReceiptLineRow
                key={line.sku}
                index={i}
                line={line}
                product={bySku.get(line.sku)}
                lastCost={lastCosts[line.sku]}
                errors={errors}
                onChange={(patch) => update(i, patch)}
                onRemove={() => remove(i)}
              />
            ))}
          </ul>
        ) : (
          <p data-error={errors.lines ? "" : undefined} className={cn(errors.lines && "font-semibold text-danger")}>
            {errors.lines ?? "Chưa chọn mặt hàng nào. Chạm vào mặt hàng ở trên để thêm."}
          </p>
        )}
      </section>

      <section aria-labelledby="nhap-them" className="grid gap-4 md:grid-cols-2">
        <h2 id="nhap-them" className="text-sale-lg font-semibold md:col-span-2">
          3. Nơi nhập và ghi chú (không bắt buộc)
        </h2>
        <TextField label="Nhập từ đâu" value={supplier} onChange={setSupplier} error={errors.supplier} autoComplete="off" />
        <TextField label="Ghi chú" value={note} onChange={setNote} error={errors.note} autoComplete="off" />
      </section>

      <div className="flex flex-col gap-4 border-t-2 border-ink pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sale-total font-bold tabular-nums">Tiền hàng: {formatPrice(total)}</p>
        <Button variant="dark" size="xl" type="button" onClick={save} disabled={saving}>
          {saving ? "Đang lưu" : "Lưu phiếu nhập kho"}
        </Button>
      </div>
      {failure ? (
        <p role="alert" className="text-sale font-semibold text-danger">
          {failure}
        </p>
      ) : null}
    </div>
  );
}
