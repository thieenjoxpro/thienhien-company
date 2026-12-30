import { formatNumber, formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import { DayRows } from "@/components/crm/DayRows";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Card, Section } from "@/components/ui/Card";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { Money } from "@/components/ui/Money";
import { PageHead } from "@/components/ui/PageHead";
import { Stats } from "@/components/ui/Stats";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { monthRange, monthVN } from "@/lib/sales/dates";
import { salesEnabled } from "@/lib/server/sales/customers";
import { dailyTotals } from "@/lib/server/sales/daybook";
import { listDebtors } from "@/lib/server/sales/debts";
import { monthReport } from "@/lib/server/sales/report";

export const metadata: Metadata = { title: "Tổng kết tháng" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function MonthPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { thang } = await searchParams;
  const { month, from, to } = monthRange(typeof thang === "string" ? thang : "");
  const [report, debtors, days] = await Promise.all([monthReport(from, to), listDebtors(), dailyTotals(from, to)]);
  const left = report.paid - report.spent;
  return (
    <>
      <PageHead title={`Tổng kết tháng ${monthVN(month)}`}>
        <Button variant="secondary" icon="download" asChild>
          <a href={`/api/export/tong-ket.xlsx?thang=${month}`}>Tải file Excel</a>
        </Button>
      </PageHead>
      <FilterForm reset={typeof thang === "string" ? "/tong-ket" : false} submitLabel="Xem tháng" resetLabel="Về tháng này">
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
      <Card>
        <p className="text-heading tabular-nums">
          Thu trừ chi: <Money value={left} className={left < 0 ? "text-danger" : undefined} />
        </p>
        {report.cancelledLater.count ? (
          <p className="mt-1 max-w-prose text-meta">
            {report.cancelledLater.count} đơn của tháng này bị huỷ sau khi hết tháng, tổng <Money value={report.cancelledLater.total} />. Các số trên đã trừ ra nên khác lúc xem cuối tháng.
          </p>
        ) : null}
        {report.paidCancelledLater.count ? (
          <p className="mt-1 max-w-prose text-meta">
            {report.paidCancelledLater.count} khoản trả nợ ghi trong tháng này bị huỷ sau khi hết tháng, tổng <Money value={report.paidCancelledLater.total} />. Tiền thu về đã trừ ra.
          </p>
        ) : null}
        <p className="mt-1 max-w-prose text-meta text-ink-muted">Đây là tiền vào trừ tiền ra, chưa phải tiền lãi. Tiền chi chỉ tính các khoản ghi ở trang Chi tiêu, không tự cộng tiền hàng trên phiếu nhập kho.</p>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <Section id="ban-nhieu" title="Bán nhiều nhất">
          {report.top.length ? (
            <List>
              {report.top.map((p) => (
                <Row key={p.sku} title={p.name} meta={`${formatNumber(p.quantity)} ${p.unit}`}>
                  <Cell strong>{formatPrice(p.amount)}</Cell>
                </Row>
              ))}
            </List>
          ) : (
            <Empty icon="chart-column">Tháng này chưa có đơn nào.</Empty>
          )}
        </Section>
        <Section id="no-nhieu" title="Nợ nhiều nhất hôm nay">
          {debtors.length ? (
            <List>
              {debtors.slice(0, 5).map((d) => (
                <Row key={d.customer.id} href={`/khach-hang/${d.customer.id}`} title={d.customer.name}>
                  <Cell strong danger below>
                    {formatPrice(d.customer.debt)}
                  </Cell>
                </Row>
              ))}
            </List>
          ) : (
            <Empty icon="wallet">Không ai còn nợ.</Empty>
          )}
        </Section>
      </div>
      <Section id="tung-ngay" title="Từng ngày" note="Chạm vào một ngày để xem từng khoản thu, chi và đếm két.">
        <DayRows days={days} />
      </Section>
    </>
  );
}
