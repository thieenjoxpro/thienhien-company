"use client";

import { formatPrice } from "@thien-hien/shared";
import { useState } from "react";
import { MoneyInput } from "@/components/sales/MoneyInput";
import { moneyText, parseMoney } from "@/lib/sales/money";

/** Đếm két cuối ngày: tiền phải có so với tiền đếm được. Chỉ để đối chiếu tại chỗ, không lưu. */
export function CashCount({ cash, spent }: { cash: number; spent: number }) {
  const [opening, setOpening] = useState("");
  const [out, setOut] = useState(moneyText(spent));
  const [counted, setCounted] = useState("");
  const expected = parseMoney(opening) + cash - parseMoney(out);
  const gap = parseMoney(counted) - expected;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <MoneyInput label="Tiền có sẵn đầu ngày" value={opening} onChange={setOpening} />
        <MoneyInput label="Đã chi bằng tiền mặt" value={out} onChange={setOut} />
        <MoneyInput label="Đếm được trong két" value={counted} onChange={setCounted} />
      </div>
      <div aria-live="polite" className="border-t border-line pt-4">
        <p className="flex flex-wrap justify-between gap-x-4 tabular-nums">
          <span>Trong két phải có</span>
          <span className="font-semibold">{formatPrice(expected)}</span>
        </p>
        {counted ? (
          <p className={gap === 0 ? "mt-2 text-heading text-success" : "mt-2 text-heading text-danger"}>{gap === 0 ? "Khớp." : gap < 0 ? `Thiếu ${formatPrice(-gap)}.` : `Thừa ${formatPrice(gap)}.`}</p>
        ) : null}
      </div>
    </div>
  );
}
