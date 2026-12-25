"use client";

import { formatPrice } from "@thien-hien/shared";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Status";
import { dateVN } from "@/lib/sales/dates";
import { matchCustomer } from "@/lib/sales/search";
import type { CustomerContext, SaleCustomer } from "@/lib/sales/types";
import { NewCustomerForm } from "./NewCustomerForm";
import { PickButton } from "./PickButton";
import { SearchField } from "./SearchField";

interface Props {
  customers: SaleCustomer[];
  frequent: SaleCustomer[];
  selected: SaleCustomer | null;
  context: CustomerContext | null;
  error?: string;
  onPick: (customer: SaleCustomer) => void;
  onClear: () => void;
  onRepeat: () => void;
}

const kindOf = (c: SaleCustomer) => (c.kind === "si" ? "Khách sỉ" : "Khách lẻ");

/** Chọn khách: chưa chọn thì hiện khách quen và ô tìm, chọn rồi thì gọn lại còn tên, nợ cũ và hai nút. */
export function CustomerPicker({ customers, frequent, selected, context, error, onPick, onClear, onRepeat }: Props) {
  return (
    <div data-error={error ? "" : undefined} className="flex flex-col gap-3">
      {error ? <p className="font-semibold text-danger">{error}</p> : null}
      {selected ? <Selected customer={selected} context={context} onClear={onClear} onRepeat={onRepeat} /> : <Choose customers={customers} frequent={frequent} onPick={onPick} />}
    </div>
  );
}

function DebtChip({ context }: { context: CustomerContext | null }) {
  if (!context) return <Chip tone="idle">Đang xem nợ cũ</Chip>;
  if (context.debt > 0) return <Chip tone="danger">Nợ cũ: {formatPrice(context.debt)}</Chip>;
  return <Chip tone="success">{context.debt < 0 ? `Đang trả dư: ${formatPrice(-context.debt)}` : "Không nợ cũ"}</Chip>;
}

function Selected({ customer, context, onClear, onRepeat }: { customer: SaleCustomer; context: CustomerContext | null; onClear: () => void; onRepeat: () => void }) {
  const last = customer.walkIn ? null : context?.lastOrder;
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sale-lg font-bold wrap-anywhere">{customer.name}</p>
          <p className="text-ink-muted">{customer.walkIn ? "Khách vãng lai, trả đủ khi mua" : [kindOf(customer), customer.phone].filter(Boolean).join(" · ")}</p>
        </div>
        <Button variant="secondary" fit onClick={onClear}>
          Đổi khách
        </Button>
      </div>
      {customer.walkIn ? null : (
        <p aria-live="polite">
          <DebtChip context={context} />
        </p>
      )}
      {last ? (
        <div>
          <Button variant="secondary" icon="history" onClick={onRepeat} aria-describedby="lan-truoc" className="lg:w-full">
            Bán giống lần trước
          </Button>
          <p id="lan-truoc" className="mt-1 text-meta text-ink-muted">
            Lần trước: ngày {dateVN(last.createdAt)}, {last.lines.length} món
          </p>
        </div>
      ) : null}
    </>
  );
}

function Choose({ customers, frequent, onPick }: Pick<Props, "customers" | "frequent" | "onPick">) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const typed = query.trim();
  const found = typed ? customers.filter((c) => matchCustomer(c, query)).slice(0, 8) : [];
  const hasDigit = /\d/.test(query);
  if (adding) return <NewCustomerForm initialName={hasDigit ? "" : query} initialPhone={hasDigit ? query : ""} onDone={onPick} onCancel={() => setAdding(false)} />;
  return (
    <>
      <ul className="grid grid-cols-2 gap-3" aria-label="Khách hay mua">
        {frequent.map((c) => (
          <li key={c.id}>
            <PickButton title={c.name} note={c.walkIn ? "Không ghi nợ" : (c.phone ?? kindOf(c))} onClick={() => onPick(c)} />
          </li>
        ))}
      </ul>
      <SearchField label="Tìm khách (tên hoặc số điện thoại)" value={query} onChange={setQuery} />
      {typed && found.length ? (
        <ul className="grid grid-cols-2 gap-3" aria-label="Khách tìm được">
          {found.map((c) => (
            <li key={c.id}>
              <PickButton title={c.name} note={c.phone ?? kindOf(c)} onClick={() => onPick(c)} />
            </li>
          ))}
        </ul>
      ) : null}
      {typed && !found.length ? <p>Không thấy khách nào tên hoặc số như vậy.</p> : null}
      <Button variant="secondary" icon="plus" onClick={() => setAdding(true)} className="lg:w-full">
        Thêm khách mới
      </Button>
    </>
  );
}
