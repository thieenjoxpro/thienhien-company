import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Cell, List, Row } from "@/components/ui/List";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Stats } from "@/components/ui/Stats";
import { Chip, Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { dateVN, todayVN } from "@/lib/sales/dates";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listDebtors, type Debtor } from "@/lib/server/sales/debts";

export const metadata: Metadata = { title: "Công nợ" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TABS = [
  { key: "", label: "Tất cả" },
  { key: "30", label: "Trên 30 ngày" },
  { key: "60", label: "Trên 60 ngày" },
  { key: "hen", label: "Có hẹn trả" },
];

const matches = (d: Debtor, tab: string) => (tab === "30" ? d.late + d.old > 0 : tab === "60" ? d.old > 0 : tab === "hen" ? d.remindOn !== null : true);
const sum = (list: Debtor[], pick: (d: Debtor) => number) => list.reduce((total, d) => total + pick(d), 0);

function RemindChip({ on, today }: { on: string; today: string }) {
  return on < today ? <Chip tone="danger">Quá hẹn {dateVN(on)}</Chip> : <Chip tone="booked">Hẹn {dateVN(on)}</Chip>;
}

/** Ai đang nợ, nợ bao lâu, hẹn trả ngày nào. Nợ nhiều đứng trước. */
export default async function DebtsPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { loc, dong } = await searchParams;
  const tab = TABS.find((t) => t.key === loc)?.key ?? "";
  const debtors = await listDebtors();
  const found = debtors.filter((d) => matches(d, tab));
  const shown = found.slice(0, rowsFrom(dong));
  const today = todayVN();
  const [late, old] = [sum(debtors, (d) => d.late), sum(debtors, (d) => d.old)];
  return (
    <>
      <PageHead title="Công nợ">
        <Button variant="secondary" icon="download" asChild>
          <a href="/api/export/cong-no.xlsx">Tải file Excel</a>
        </Button>
      </PageHead>
      <Stats
        items={[
          { label: "Khách đang nợ", value: formatPrice(sum(debtors, (d) => d.customer.debt)), note: `${debtors.length} người` },
          { label: "Trong 30 ngày", value: formatPrice(sum(debtors, (d) => d.fresh)) },
          { label: "31 đến 60 ngày", value: formatPrice(late) },
          { label: "Trên 60 ngày", value: formatPrice(old), danger: old > 0 },
        ]}
      />
      <nav aria-label="Lọc công nợ">
        <ul className="flex flex-wrap gap-3">
          {TABS.map((t) => (
            <li key={t.key}>
              <Link href={t.key ? `/cong-no?loc=${t.key}` : "/cong-no"} aria-current={t.key === tab ? "true" : undefined} className={choice(t.key === tab)}>
                {t.key === tab ? <Icon name="check" className="size-5" /> : null}
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {shown.length ? (
        <List head={["Khách", "Đang nợ", "Tuổi nợ"]}>
          {shown.map((d) => (
            <Row
              key={d.customer.id}
              href={`/khach-hang/${d.customer.id}`}
              title={d.customer.name}
              chip={d.remindOn ? <RemindChip on={d.remindOn} today={today} /> : null}
              meta={[d.customer.phone, d.customer.area].filter(Boolean).join(" · ")}
              action={
                <Button variant="secondary" asChild>
                  <Link href={`/khach-hang/${d.customer.id}#thu-no`}>Thu nợ</Link>
                </Button>
              }
            >
              <Cell strong danger>
                {formatPrice(d.customer.debt)}
              </Cell>
              <Cell note={d.lastPaidAt ? `Trả gần nhất ${dateVN(d.lastPaidAt)}` : "Chưa trả lần nào"}>{d.oldestDays > 0 ? `Nợ lâu nhất ${d.oldestDays} ngày` : "Mới nợ hôm nay"}</Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="wallet">{debtors.length ? "Không có khách nào khớp bộ lọc." : "Không khách nào đang nợ."}</Empty>
      )}
      <MoreRows path="/cong-no" filter={{ loc: tab }} shown={shown.length} total={found.length} unit="khách" />
      <p className="max-w-prose text-meta text-ink-muted">Tuổi nợ tính từ ngày mua. Tiền khách trả riêng trừ vào khoản nợ cũ nhất trước.</p>
    </>
  );
}
