"use client";

import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { ChoiceButton } from "@/components/ui/Choice";
import { Alert } from "@/components/ui/Status";
import { cn } from "catalogue/cn";
import { receiptTotal, SOURCE_LABEL, type ReceiptSource } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { ProductPicker } from "./ProductPicker";
import { ReceiptLineRow } from "./ReceiptLineRow";
import { ReceiptSaveBar } from "./ReceiptSaveBar";
import { TextField } from "./TextField";
import { useStockReceipt, type ReceiptStart } from "./use-stock-receipt";

interface Props {
  products: SaleProduct[];
  /** Mặt hàng nhập gần đây, hiện sẵn để chạm một lần là thêm. */
  top: SaleProduct[];
  lastCosts: Record<string, number>;
  /** Bấm "Nhập thêm" từ trang một mặt hàng, hoặc "Nhập hàng mua về" ở phiếu bán. */
  start?: ReceiptStart | undefined;
}

const SOURCES = Object.keys(SOURCE_LABEL) as ReceiptSource[];

/** Form phiếu nhập kho: hàng xưởng làm ra hoặc mua về (kèm giá nhập, nơi nhập không bắt buộc), lưu là cộng tồn ngay. */
export function StockReceiptForm({ products, top, lastCosts, start }: Props) {
  const { source, setSource, supplier, setSupplier, note, setNote, lines, input, errors, add, update, remove, save, saving, alert, held, discard } = useStockReceipt(lastCosts, start);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const bought = source === "mua-ve";
  const summary = lines.map((l) => `${bySku.get(l.sku)?.name ?? l.sku}: ${l.quantity || "chưa ghi số lượng"} ${l.quantity ? (bySku.get(l.sku)?.unit ?? "") : ""}`.trim()).join(", ");
  return (
    <>
      {held ? (
        <Alert
          tone="booked"
          role="status"
          action={
            <Button variant="secondary" onClick={discard}>
              Bỏ phiếu này
            </Button>
          }
        >
          Đang tiếp tục phiếu chưa rõ đã lưu chưa. Bấm lưu lần nữa, máy không ghi hai lần.
        </Alert>
      ) : null}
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
