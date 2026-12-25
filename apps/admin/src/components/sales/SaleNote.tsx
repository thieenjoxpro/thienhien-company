"use client";

import { useRef, useState, type Dispatch } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Field, Textarea, control } from "@/components/ui/Field";
import { BRAND } from "@/lib/brand";
import { dateVN } from "@/lib/sales/dates";
import { moneyText } from "@/lib/sales/money";
import { parsePastedOrder } from "@/lib/sales/paste-order";
import { quoteText } from "@/lib/sales/quote-text";
import type { SaleAction, SaleState } from "@/lib/sales/sale-state";
import type { SaleProduct } from "@/lib/sales/types";

interface Props {
  state: SaleState;
  products: Map<string, SaleProduct>;
  priceOf: (product: SaleProduct) => number;
  dispatch: Dispatch<SaleAction>;
  /** Bỏ cả đơn; null khi đơn đang trống và là đơn duy nhất. */
  onDrop: (() => void) | null;
}

type Panel = { kind: "paste"; error?: string } | { kind: "missed"; added: number; lines: string[] } | { kind: "message"; tone: "text-success" | "text-danger"; text: string } | { kind: "copy"; text: string };

/** Chân khung trái: ghi chú, bỏ đơn, và hai việc với Zalo. Đơn trống thì dán tin khách hỏi vào, đơn có hàng thì copy báo giá. */
export function SaleNote({ state, products, priceOf, dispatch, onDrop }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const empty = state.lines.length === 0;

  const openPaste = () => {
    flushSync(() => setPanel({ kind: "paste" }));
    box.current?.querySelector("textarea")?.focus();
  };

  const paste = () => {
    const { lines, missed, note } = parsePastedOrder(text, [...products.values()]);
    if (!lines.length) return setPanel({ kind: "paste", error: "Chưa nhận ra mặt hàng nào. Tin cần có mã hoặc tên hàng, mỗi món một dòng." });
    dispatch({ type: "paste", lines: lines.flatMap((l) => (products.has(l.sku) ? [{ ...l, price: moneyText(priceOf(products.get(l.sku) as SaleProduct)) }] : [])), note });
    setText("");
    setPanel(missed.length ? { kind: "missed", added: lines.length, lines: missed } : { kind: "message", tone: "text-success", text: `Đã thêm ${lines.length} món. Xem lại số lượng và giá trước khi chốt.` });
  };
  const copy = async () => {
    const quote = quoteText(state, products, BRAND, dateVN(new Date().toISOString()));
    if (!quote) return setPanel({ kind: "message", tone: "text-danger", text: "Có món chưa điền số lượng. Điền xong rồi copy báo giá." });
    try {
      await navigator.clipboard.writeText(quote);
      setPanel({ kind: "message", tone: "text-success", text: "Đã copy báo giá. Mở Zalo của khách rồi dán vào." });
    } catch {
      setPanel({ kind: "copy", text: quote });
    }
  };

  return (
    <div className="flex flex-col gap-3 lg:order-2">
      {panel ? (
        <div ref={box} className="flex flex-col gap-3 rounded-input border border-line p-3">
          {panel.kind === "paste" ? (
            <Textarea label="Dán tin khách nhắn vào đây" rows={3} value={text} onChange={(event) => setText(event.target.value)} error={panel.error} hint="Mỗi món một dòng, ví dụ: 50 cái bản lề cối 16 ly." />
          ) : panel.kind === "missed" ? (
            <div role="status">
              <p className="font-semibold text-danger">Đã thêm {panel.added} món. Còn dòng chưa nhận ra, tìm rồi thêm tay:</p>
              <ul className="list-disc pl-6">
                {panel.lines.map((line, i) => (
                  <li key={i} className="wrap-anywhere">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ) : panel.kind === "copy" ? (
            <Textarea label="Máy không cho copy tự động. Giữ vào đoạn dưới để copy" rows={5} readOnly value={panel.text} />
          ) : (
            <p role="status" className={`font-semibold ${panel.tone}`}>
              {panel.text}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {panel.kind === "paste" ? (
              <Button variant="primary" icon="plus" fit onClick={paste}>
                Thêm vào đơn
              </Button>
            ) : null}
            <Button variant="secondary" fit onClick={() => setPanel(null)}>
              Đóng lại
            </Button>
          </div>
        </div>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Field label="Ghi chú" layout="side" className="sm:grow">
          {(a11y) => <input {...a11y} autoComplete="off" placeholder="In trên phiếu" value={state.note} onChange={(event) => dispatch({ type: "note", text: event.target.value })} className={control(undefined, "side")} />}
        </Field>
        {empty ? (
          <Button variant="secondary" icon="inbox" onClick={openPaste}>
            Dán tin Zalo
          </Button>
        ) : (
          <Button variant="secondary" icon="file-text" onClick={copy}>
            Copy báo giá
          </Button>
        )}
        {onDrop ? (
          <Button variant="danger" icon="trash" onClick={onDrop}>
            Bỏ đơn này
          </Button>
        ) : null}
      </div>
    </div>
  );
}
