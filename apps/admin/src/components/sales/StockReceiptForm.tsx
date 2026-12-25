"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitStockReceipt } from "@/actions/stock";
import { Button } from "catalogue/ui/Button";
import { cn } from "catalogue/cn";
import { formatPrice } from "@thien-hien/shared";
import { moneyText, parseMoney, parseQuantity, quantityText } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import { cleanReceipt, receiptTotal, SOURCE_LABEL, validateReceipt, type ReceiptErrors, type ReceiptSource, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { ProductPicker } from "./ProductPicker";
import { ReceiptLineRow } from "./ReceiptLineRow";
import { TextField } from "./TextField";

interface Props {
  products: SaleProduct[];
  /** Mặt hàng nhập gần đây, hiện sẵn để chạm một lần là thêm. */
  top: SaleProduct[];
  lastCosts: Record<string, number>;
  /** Mặt hàng chọn sẵn khi bấm "Nhập thêm" từ trang của nó. */
  first?: SaleProduct;
}

const SOURCES = Object.keys(SOURCE_LABEL) as ReceiptSource[];

/** Bỏ các khoá lỗi đã sửa. */
const without = (errors: ReceiptErrors, ...keys: string[]): ReceiptErrors => Object.fromEntries(Object.entries(errors).filter(([k]) => !keys.includes(k)));

/** Form phiếu nhập kho: hàng xưởng làm ra hoặc mua về (kèm giá nhập, nơi nhập không bắt buộc), lưu là cộng tồn ngay. */
export function StockReceiptForm({ products, top, lastCosts, first }: Props) {
  const router = useRouter();
  const [source, setSource] = useState<ReceiptSource>("xuong-lam");
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<SaleLine[]>(first ? [{ sku: first.sku, quantity: "", price: moneyText(lastCosts[first.sku] ?? 0) }] : []);
  const [errors, setErrors] = useState<ReceiptErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const bought = source === "mua-ve";
  const input: StockReceiptInput = cleanReceipt({
    source,
    supplier,
    note,
    lines: lines.map((l) => ({ sku: l.sku, quantity: parseQuantity(l.quantity), unitCost: parseMoney(l.price) })),
  });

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

  const save = async () => {
    const found = validateReceipt(input);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const result = await submitStockReceipt(input);
      if (result.ok) {
        router.push(`/kho/phieu-nhap/${result.id}?moi=1`); // giữ "Đang lưu" tới khi sang trang phiếu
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
      <section aria-labelledby="nhap-nguon" className="flex flex-col gap-4">
        <h2 id="nhap-nguon" className="text-sale-lg font-semibold">
          1. Hàng từ đâu
        </h2>
        <div className="flex flex-wrap gap-3">
          {SOURCES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === source}
              onClick={() => setSource(s)}
              className={cn("h-14 grow rounded-btn border-2 border-ink px-4 text-sale font-semibold sm:grow-0", s === source ? "bg-ink text-on-ink" : "bg-ground text-ink")}
            >
              {SOURCE_LABEL[s]}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="nhap-chon" className="flex flex-col gap-4">
        <h2 id="nhap-chon" className="text-sale-lg font-semibold">
          2. Chọn hàng nhập kho
        </h2>
        <ProductPicker products={products} top={top} lines={lines} onAdd={add} />
      </section>

      <section aria-labelledby="nhap-dong" className="flex flex-col gap-4">
        <h2 id="nhap-dong" className="text-sale-lg font-semibold">
          {bought ? "3. Số lượng và giá nhập" : "3. Số lượng"}
        </h2>
        {lines.length ? (
          <ul className="flex flex-col">
            {lines.map((line, i) => (
              <ReceiptLineRow
                key={line.sku}
                index={i}
                line={line}
                product={bySku.get(line.sku)}
                withCost={bought}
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
          {bought ? "4. Nơi nhập và ghi chú (không bắt buộc)" : "4. Ghi chú (không bắt buộc)"}
        </h2>
        {bought ? <TextField label="Nhập từ đâu" value={supplier} onChange={setSupplier} error={errors.supplier} autoComplete="off" /> : null}
        <TextField label="Ghi chú" value={note} onChange={setNote} error={errors.note} autoComplete="off" />
      </section>

      <div className="flex flex-col gap-4 border-t-2 border-ink pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sale-total font-bold tabular-nums">{bought ? `Tiền hàng: ${formatPrice(receiptTotal(input.lines))}` : `${lines.length} mặt hàng`}</p>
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
