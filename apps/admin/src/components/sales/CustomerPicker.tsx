"use client";

import { formatPrice } from "@thien-hien/shared";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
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

export function CustomerPicker({ customers, frequent, selected, context, error, onPick, onClear, onRepeat }: Props) {
  return (
    <div data-error={error ? "" : undefined}>
      <Section id="buoc-khach" title="Khách" card>
        {selected ? <Selected customer={selected} context={context} onClear={onClear} onRepeat={onRepeat} /> : <Choose customers={customers} frequent={frequent} onPick={onPick} />}
        {error ? <p className="font-semibold text-danger">{error}</p> : null}
      </Section>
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
      <div className="flex flex-col gap-2">
        <p className="text-sale-total font-bold wrap-anywhere">{customer.name}</p>
        <p className="text-ink-muted">{customer.walkIn ? "Khách vãng lai, trả đủ khi mua" : [kindOf(customer), customer.phone].filter(Boolean).join(" · ")}</p>
        {customer.walkIn ? null : (
          <p aria-live="polite">
            <DebtChip context={context} />
          </p>
        )}
        {last ? (
          <p id="lan-truoc" className="text-ink-muted">
            Lần mua trước: ngày {dateVN(last.createdAt)}, {last.lines.length} món
          </p>
        ) : null}
      </div>
      <div className="action-row">
        {last ? (
          <Button variant="secondary" icon="history" onClick={onRepeat} aria-describedby="lan-truoc">
            Bán giống lần trước
          </Button>
        ) : null}
        <Button variant="secondary" onClick={onClear}>
          Đổi khách
        </Button>
      </div>
    </>
  );
}

function Choose({ customers, frequent, onPick }: Pick<Props, "customers" | "frequent" | "onPick">) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const typed = query.trim();
  const found = typed ? customers.filter((c) => matchCustomer(c, query)).slice(0, 8) : [];
  const hasDigit = /\d/.test(query);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Khách hay mua">
        {frequent.map((c) => (
          <li key={c.id}>
            <PickButton title={c.name} note={c.walkIn ? "Không ghi nợ" : (c.phone ?? kindOf(c))} onClick={() => onPick(c)} />
          </li>
        ))}
      </ul>
      <SearchField label="Tìm khách khác (tên không dấu hoặc số điện thoại)" value={query} onChange={setQuery} />
      {typed && found.length ? (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Khách tìm được">
          {found.map((c) => (
            <li key={c.id}>
              <PickButton title={c.name} note={c.phone ?? kindOf(c)} onClick={() => onPick(c)} />
            </li>
          ))}
        </ul>
      ) : null}
      {typed && !found.length ? <p>Không thấy khách nào tên hoặc số như vậy.</p> : null}
      {adding ? (
        <NewCustomerForm initialName={hasDigit ? "" : query} initialPhone={hasDigit ? query : ""} onDone={onPick} onCancel={() => setAdding(false)} />
      ) : (
        <div className="action-row">
          <Button variant="secondary" icon="plus" onClick={() => setAdding(true)}>
            Thêm khách mới
          </Button>
        </div>
      )}
    </>
  );
}
