"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { submitStockReceipt } from "@/actions/stock";
import { Section } from "@/components/ui/Card";
import { ChoiceButton } from "@/components/ui/Choice";
import { scrollToError } from "@/components/ui/scroll-to-error";
import { cn } from "catalogue/cn";
import { newKey } from "@/lib/sales/client-key";
import { moneyText, parseMoney, parseQuantity, quantityText } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import { cleanReceipt, receiptTotal, SOURCE_LABEL, validateReceipt, type ReceiptErrors, type ReceiptSource, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { ProductPicker } from "./ProductPicker";
import { ReceiptLineRow } from "./ReceiptLineRow";
import { ReceiptSaveBar } from "./ReceiptSaveBar";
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
  const key = useRef<string | null>(null); // khoá của phiếu: bấm lại sau lỗi mạng thì máy chủ không cộng kho lần hai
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
    if (Object.keys(found).length) return scrollToError();
    setSaving(true);
    key.current ??= newKey();
    try {
      const result = await submitStockReceipt(input, key.current);
      if (result.ok) {
        router.push(`/kho/phieu-nhap/${result.id}?moi=1`); // giữ "Đang lưu" tới khi sang trang phiếu
        return;
      }
      if (result.errors.saved) {
        key.current = null; // đã biết phiếu cũ có rồi: bấm nữa là cố ý lưu thêm
        setFailure(result.errors.saved);
      } else {
        setErrors(result.errors);
        scrollToError();
      }
    } catch {
      setFailure("Chưa rõ phiếu đã lưu chưa. Kiểm tra mạng rồi bấm lại, máy không ghi hai lần.");
    }
    setSaving(false);
  };

  const alert = failure ?? (Object.keys(errors).length ? "Chưa lưu: sửa các ô báo đỏ rồi bấm lưu lại." : null);
  const summary = lines.map((l) => `${bySku.get(l.sku)?.name ?? l.sku}: ${l.quantity || "chưa ghi số lượng"} ${l.quantity ? (bySku.get(l.sku)?.unit ?? "") : ""}`.trim()).join(", ");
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
      <ReceiptSaveBar count={lines.length} summary={summary} total={bought ? receiptTotal(input.lines) : null} alert={alert} saving={saving} onSave={save} />
    </>
  );
}
