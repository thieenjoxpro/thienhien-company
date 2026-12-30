import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { choice } from "@/components/ui/Choice";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Icon } from "@/components/ui/Icon";
import { Cell, List, Row } from "@/components/ui/List";
import { Money } from "@/components/ui/Money";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Stats } from "@/components/ui/Stats";
import { Chip, Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { dayMonthVN, todayVN } from "@/lib/sales/dates";
import { DEBT_TABS, debtFilterFrom, filterDebtors, fromDebts, textParam, withFilter } from "@/lib/sales/list-filter";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listDebtors, type Debtor } from "@/lib/server/sales/debts";

export const metadata: Metadata = { title: "Công nợ" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const sum = (list: Debtor[], pick: (d: Debtor) => number) => list.reduce((total, d) => total + pick(d), 0);

function RemindChip({ on, today }: { on: string; today: string }) {
  return on < today ? <Chip tone="danger">Quá hẹn {dayMonthVN(on, today)}</Chip> : <Chip tone="booked">Hẹn {dayMonthVN(on, today)}</Chip>;
}

/** Ai đang nợ, nợ bao lâu, hẹn trả ngày nào. Nợ nhiều đứng trước. */
export default async function DebtsPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const filter = debtFilterFrom(params);
  const { q, loc } = filter;
  const debtors = await listDebtors();
  const found = filterDebtors(debtors, filter);
  const shown = found.slice(0, rowsFrom(params.dong));
  const today = todayVN();
  const [late, old] = [sum(debtors, (d) => d.late), sum(debtors, (d) => d.old)];
  const open = (d: Debtor) => fromDebts(d.customer.id, { ...filter, dong: textParam(params, "dong") });
  return (
    <>
      <PageHead title="Công nợ">
        <Button variant="secondary" icon="download" asChild>
          <a href={withFilter("/api/export/cong-no.xlsx", filter)}>Tải file Excel</a>
        </Button>
      </PageHead>
      <FilterForm reset={q ? withFilter("/cong-no", { loc }) : false}>
        {loc ? <input type="hidden" name="loc" value={loc} /> : null}
        <FilterField id="tim-no" label="Tên hoặc số điện thoại">
          <input id="tim-no" name="q" type="search" defaultValue={q} className={filterBox} />
        </FilterField>
      </FilterForm>
      {/* Đang tìm một người thì bỏ bốn số tổng, để kết quả nằm ngay màn hình đầu */}
      {q ? null : (
        <Stats
          items={[
            { label: "Khách đang nợ", value: formatPrice(sum(debtors, (d) => d.customer.debt)), note: `${debtors.length} người` },
            { label: "Trong 30 ngày", value: formatPrice(sum(debtors, (d) => d.fresh)) },
            { label: "31 đến 60 ngày", value: formatPrice(late) },
            { label: "Trên 60 ngày", value: formatPrice(old), danger: old > 0 },
          ]}
        />
      )}
      <nav aria-label="Lọc công nợ">
        <ul className="flex flex-wrap gap-3">
          {DEBT_TABS.map((t) => (
            <li key={t.key}>
              <Link href={withFilter("/cong-no", { q, loc: t.key })} aria-current={t.key === loc ? "true" : undefined} className={choice(t.key === loc)}>
                {t.key === loc ? <Icon name="check" className="size-5" /> : null}
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {found.length && (q || loc) ? (
        <p className="font-semibold tabular-nums">
          {found.length} khách, đang nợ <Money value={sum(found, (d) => d.customer.debt)} />
        </p>
      ) : null}
      {shown.length ? (
        <List head={["Khách", "Đang nợ", "Tuổi nợ"]}>
          {shown.map((d) => (
            <Row
              key={d.customer.id}
              href={open(d)}
              title={d.customer.name}
              chip={d.remindOn ? <RemindChip on={d.remindOn} today={today} /> : null}
              meta={[d.customer.phone, d.customer.area].filter(Boolean).join(", ")}
              action={
                <Button variant="secondary" fit asChild>
                  <Link href={`${open(d)}#thu-no`} aria-label={`Thu nợ: ${d.customer.name}`}>
                    Thu nợ
                  </Link>
                </Button>
              }
            >
              <Cell strong danger>
                {formatPrice(d.customer.debt)}
              </Cell>
              <Cell note={d.lastPaidAt ? `Trả gần nhất ${dayMonthVN(d.lastPaidAt, today)}` : "Chưa trả lần nào"}>{d.oldestDays > 0 ? `Lâu nhất ${d.oldestDays} ngày` : "Mới nợ hôm nay"}</Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="wallet">{debtors.length ? "Không có khách nào khớp bộ lọc." : "Không khách nào đang nợ."}</Empty>
      )}
      <MoreRows path="/cong-no" filter={filter} shown={shown.length} total={found.length} unit="khách" />
      <p className="max-w-prose text-meta text-ink-muted">Tuổi nợ tính từ ngày mua. Tiền khách trả riêng trừ vào khoản nợ cũ nhất trước.</p>
    </>
  );
}
