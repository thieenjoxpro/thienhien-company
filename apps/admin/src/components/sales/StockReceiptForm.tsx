"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitStockReceipt } from "@/actions/stock";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { ChoiceButton } from "@/components/ui/Choice";
import { cn } from "catalogue/cn";
import { formatPrice } from "@thien-hien/shared";
import { moneyText, parseMoney, parseQuantity, quantityText } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import { cleanReceipt, receiptTotal, SOURCE_LABEL, validateReceipt, type ReceiptErrors, type ReceiptSource, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { ProductPicker } from "./ProductPicker";
import { ReceiptLineRow } from "./ReceiptLineRow";
import { TextField } from "./TextField";

/** Phiếu điền sẵn. `quantity` null: để trống cho người dùng gõ. */
export interface ReceiptStart {
  source: ReceiptSource;
  note: string;
  lines: { sku: string; quantity: number | null }[];
}

interface Props {
  products: SaleProduct[];
  /** Mặt hàng nhập gần đây, hiện sẵn để chạm một lần là thêm. */
  top: SaleProduct[];
  lastCosts: Record<string, number>;
  /** Bấm "Nhập thêm" từ trang một mặt hàng, hoặc "Nhập hàng mua về" ở phiếu bán. */
  start?: ReceiptStart | undefined;
}

const SOURCES = Object.keys(SOURCE_LABEL) as ReceiptSource[];

/** Bỏ các khoá lỗi đã sửa. */
const without = (errors: ReceiptErrors, ...keys: string[]): ReceiptErrors => Object.fromEntries(Object.entries(errors).filter(([k]) => !keys.includes(k)));

/** Form phiếu nhập kho: hàng xưởng làm ra hoặc mua về (kèm giá nhập, nơi nhập không bắt buộc), lưu là cộng tồn ngay. */
export function StockReceiptForm({ products, top, lastCosts, start }: Props) {
  const router = useRouter();
  const [source, setSource] = useState<ReceiptSource>(start?.source ?? "xuong-lam");
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState(start?.note ?? "");
  const [lines, setLines] = useState<SaleLine[]>(() => (start?.lines ?? []).map(({ sku, quantity }) => ({ sku, quantity: quantity === null ? "" : quantityText(quantity), price: moneyText(lastCosts[sku] ?? 0) })));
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
    <>
      <Section id="nhap-nguon" title="1. Hàng từ đâu" card>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          {SOURCES.map((s) => (
            <ChoiceButton key={s} active={s === source} onClick={() => setSource(s)}>
              {SOURCE_LABEL[s]}
            </ChoiceButton>
          ))}
        </div>
      </Section>
      <Section id="nhap-chon" title="2. Chọn hàng nhập kho" card>
        <ProductPicker products={products} top={top} lines={lines} onAdd={add} />
      </Section>
      <Section id="nhap-dong" title={bought ? "3. Số lượng và giá nhập" : "3. Số lượng"} card>
        {lines.length ? (
          <ul className="divide-y divide-line">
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
      </Section>
      <Section id="nhap-them" title={bought ? "4. Nơi nhập và ghi chú (không bắt buộc)" : "4. Ghi chú (không bắt buộc)"} card>
        <div className="grid gap-6 md:grid-cols-2">
          {bought ? <TextField label="Nhập từ đâu" value={supplier} onChange={setSupplier} error={errors.supplier} autoComplete="off" /> : null}
          <TextField label="Ghi chú" value={note} onChange={setNote} error={errors.note} autoComplete="off" />
        </div>
      </Section>
      <div className="bar-save -mx-4 flex flex-col gap-3 bg-ground px-4 py-3 lift-footer sm:flex-row sm:items-center sm:justify-between lg:mx-0 lg:rounded-card lg:px-6">
        <p className="text-heading tabular-nums">{bought ? `Tiền hàng: ${formatPrice(receiptTotal(input.lines))}` : `${lines.length} mặt hàng`}</p>
        {failure ? (
          <p role="alert" className="font-semibold text-danger">
            {failure}
          </p>
        ) : null}
        <Button variant="primary" size="lg" onClick={save} disabled={saving}>
          {saving ? "Đang lưu" : "Lưu phiếu nhập kho"}
        </Button>
      </div>
    </>
  );
}
