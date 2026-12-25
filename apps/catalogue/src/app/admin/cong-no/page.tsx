import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/crm/PageHead";
import { Stats } from "@/components/crm/Stat";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { formatPrice } from "@/lib/format";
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

/** Ai đang nợ, nợ bao lâu, hẹn trả ngày nào. Nợ nhiều đứng trước. */
export default async function DebtsPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { loc } = await searchParams;
  const tab = TABS.find((t) => t.key === loc)?.key ?? "";
  const debtors = await listDebtors();
  const shown = debtors.filter((d) => matches(d, tab));
  const today = todayVN();
  const [late, old] = [sum(debtors, (d) => d.late), sum(debtors, (d) => d.old)];
  return (
    <div className="flex flex-col gap-8 text-sale">
      <PageHead title="Công nợ">
        <Button variant="outline" size="sale" asChild>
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
              <Link
                href={t.key ? `/admin/cong-no?loc=${t.key}` : "/admin/cong-no"}
                aria-current={t.key === tab ? "true" : undefined}
                className={t.key === tab ? "flex min-h-12 items-center rounded-btn border-2 border-ink bg-ink px-4 font-semibold text-on-ink" : "flex min-h-12 items-center rounded-btn border-2 border-line-strong px-4 hover:bg-surface"}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {shown.length ? (
        <ul className="flex flex-col border-t border-line">
          {shown.map((d) => (
            <li key={d.customer.id} className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <Link href={`/admin/khach-hang/${d.customer.id}`} className="flex min-h-11 grow flex-col justify-center hover:underline">
                <span className="font-semibold">{d.customer.name}</span>
                <span className="text-ink-soft">
                  {[d.customer.phone, d.customer.area].filter(Boolean).join(" · ")}
                </span>
              </Link>
              <div className="tabular-nums sm:text-end">
                <p className="text-sale-lg font-bold text-danger">{formatPrice(d.customer.debt)}</p>
                <p className="text-ink-soft">
                  {d.oldestDays > 0 ? `Nợ lâu nhất ${d.oldestDays} ngày` : "Mới nợ hôm nay"}
                  {d.lastPaidAt ? `, trả gần nhất ${dateVN(d.lastPaidAt)}` : ", chưa trả lần nào"}
                </p>
                {d.remindOn ? <p className={d.remindOn < today ? "font-semibold text-danger" : "font-semibold"}>{d.remindOn < today ? `Quá hẹn ${dateVN(d.remindOn)}` : `Hẹn ${dateVN(d.remindOn)}`}</p> : null}
              </div>
              <Button variant="outline" size="sale" asChild>
                <Link href={`/admin/khach-hang/${d.customer.id}#thu-no`}>Thu nợ</Link>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p>{debtors.length ? "Không có khách nào khớp bộ lọc." : "Không khách nào đang nợ."}</p>
      )}
      <p className="max-w-prose text-ink-soft">Tuổi nợ tính từ ngày mua. Tiền khách trả riêng trừ vào khoản nợ cũ nhất trước.</p>
    </div>
  );
}
