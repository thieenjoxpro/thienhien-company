import { formatNumber, formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { Stats } from "@/components/crm/Stat";
import { SalesOff } from "@/components/sales/SalesOff";
import { requireAdmin } from "@/lib/admin/guard";
import { monthRange, monthVN } from "@/lib/sales/dates";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listDebtors } from "@/lib/server/sales/debts";
import { monthReport } from "@/lib/server/sales/report";

export const metadata: Metadata = { title: "Tổng kết tháng" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const ROW = "flex min-h-14 items-center justify-between gap-4 border-b border-line py-3";

export default async function MonthPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { thang } = await searchParams;
  const { month, from, to } = monthRange(typeof thang === "string" ? thang : "");
  const [report, debtors] = await Promise.all([monthReport(from, to), listDebtors()]);
  const left = report.paid - report.spent;
  return (
    <div className="flex flex-col gap-10 text-sale">
      <PageHead title={`Tổng kết tháng ${monthVN(month)}`} />
      <FilterForm>
        <FilterField id="loc-thang" label="Xem tháng khác">
          <input id="loc-thang" name="thang" type="month" defaultValue={month} className={filterBox} />
        </FilterField>
      </FilterForm>
      <Stats
        items={[
          { label: "Tiền bán", value: formatPrice(report.sold), note: `${report.orders} đơn` },
          { label: "Tiền thu về", value: formatPrice(report.paid), note: "Gồm trả ngay và trả nợ" },
          { label: "Tiền chi", value: formatPrice(report.spent), href: `/chi-tieu?thang=${month}` },
          { label: "Khách còn nợ hôm nay", value: formatPrice(debtors.reduce((sum, d) => sum + d.customer.debt, 0)), note: `${debtors.length} người`, href: "/cong-no", danger: debtors.length > 0 },
        ]}
      />
      <div className="flex flex-col gap-2">
        <p className="text-sale-lg font-bold tabular-nums">
          Thu trừ chi: <span className={left < 0 ? "text-danger" : undefined}>{formatPrice(left)}</span>
        </p>
        <p className="max-w-prose text-ink-soft">Đây là tiền vào trừ tiền ra, chưa phải tiền lãi. Tiền chi chỉ tính các khoản ghi ở trang Chi tiêu, không tự cộng tiền hàng trên phiếu nhập kho.</p>
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="ban-nhieu">
          <h2 id="ban-nhieu" className="mb-4 text-h3">
            Bán nhiều nhất
          </h2>
          {report.top.length ? (
            <ul className="border-t border-line">
              {report.top.map((p) => (
                <li key={p.sku} className={ROW}>
                  <span>
                    <span className="block font-semibold">{p.name}</span>
                    <span className="text-ink-soft">
                      {formatNumber(p.quantity)} {p.unit}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatPrice(p.amount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Tháng này chưa có đơn nào.</p>
          )}
        </section>
        <section aria-labelledby="no-nhieu">
          <h2 id="no-nhieu" className="mb-4 text-h3">
            Nợ nhiều nhất hôm nay
          </h2>
          {debtors.length ? (
            <ul className="border-t border-line">
              {debtors.slice(0, 5).map((d) => (
                <li key={d.customer.id}>
                  <Link href={`/khach-hang/${d.customer.id}`} className={`${ROW} hover:bg-surface`}>
                    <span className="font-semibold">{d.customer.name}</span>
                    <span className="shrink-0 font-semibold text-danger tabular-nums">{formatPrice(d.customer.debt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Không ai còn nợ.</p>
          )}
        </section>
      </div>
    </div>
  );
}
