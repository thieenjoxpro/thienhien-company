"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { submitStockReceipt } from "@/actions/stock";
import { scrollToError } from "@/components/ui/scroll-to-error";
import { newKey } from "@/lib/sales/client-key";
import { moneyText, parseMoney, parseQuantity, quantityText } from "@/lib/sales/money";
import type { SaleLine } from "@/lib/sales/sale-state";
import { cleanReceipt, validateReceipt, type ReceiptErrors, type ReceiptSource, type StockReceiptInput } from "@/lib/sales/stock-receipt";
import type { SaleProduct } from "@/lib/sales/types";
import { useHeldReceipt } from "./use-held-receipt";

/** Phiếu điền sẵn. `quantity` null: để trống cho người dùng gõ. */
export interface ReceiptStart {
  source: ReceiptSource;
  note: string;
  lines: { sku: string; quantity: number | null }[];
}

/** Bỏ các khoá lỗi đã sửa. */
const without = (errors: ReceiptErrors, ...keys: string[]): ReceiptErrors => Object.fromEntries(Object.entries(errors).filter(([k]) => !keys.includes(k)));

/** Phiếu nhập đang gõ: thêm bớt dòng, kiểm, gửi máy chủ, và giữ lại khi gửi mà không có trả lời. */
export function useStockReceipt(lastCosts: Record<string, number>, start: ReceiptStart | undefined) {
  const router = useRouter();
  const [source, setSource] = useState<ReceiptSource>(start?.source ?? "xuong-lam");
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState(start?.note ?? "");
  const [lines, setLines] = useState<SaleLine[]>(() => (start?.lines ?? []).map(({ sku, quantity }) => ({ sku, quantity: quantity === null ? "" : quantityText(quantity), price: moneyText(lastCosts[sku] ?? 0) })));
  const [errors, setErrors] = useState<ReceiptErrors>({});
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const key = useRef<string | null>(null); // khoá của phiếu: bấm lại sau lỗi mạng thì máy chủ không cộng kho lần hai
  const { held, keep } = useHeldReceipt((receipt) => {
    key.current = receipt.key;
    setSource(receipt.source);
    setSupplier(receipt.supplier);
    setNote(receipt.note);
    setLines(receipt.lines);
  });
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
    const sent = (key.current ??= newKey());
    try {
      const result = await submitStockReceipt(input, sent);
      if (result.ok || result.errors.saved) keep(null); // máy chủ đã trả lời: không còn gì chưa rõ
      if (result.ok) {
        router.push(`/kho/phieu-nhap/${result.id}?moi=1${result.again ? "&lai=1" : ""}`); // giữ "Đang lưu" tới khi sang trang phiếu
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
      keep({ key: sent, source, supplier, note, lines });
      setFailure("Chưa rõ phiếu đã lưu chưa. Kiểm tra mạng rồi bấm lại, máy không ghi hai lần. Vẫn không được thì tải lại trang, phiếu còn nguyên.");
    }
    setSaving(false);
  };

  const discard = () => {
    keep(null);
    window.location.reload();
  };

  const alert = failure ?? (Object.keys(errors).length ? "Chưa lưu: sửa các ô báo đỏ rồi bấm lưu lại." : null);
  return { source, setSource, supplier, setSupplier, note, setNote, lines, input, errors, add, update, remove, save, saving, alert, held, discard };
}
