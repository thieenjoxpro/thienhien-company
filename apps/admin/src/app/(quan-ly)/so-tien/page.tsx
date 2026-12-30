import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { CancelledPaid } from "@/components/crm/CancelledPaid";
import { CashCount } from "@/components/crm/CashCount";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Stats } from "@/components/ui/Stats";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { dateVN, shiftDay, timeVN, todayVN } from "@/lib/sales/dates";
import { EXPENSE_CATEGORIES } from "@/lib/sales/expenses";
import { PAY_METHOD, receiptCode } from "@/lib/sales/order";
import { salesEnabled } from "@/lib/server/sales/customers";
import { cancelledPaid, dayPayments } from "@/lib/server/sales/daybook";
import { listExpenses } from "@/lib/server/sales/expenses";
import { isDay } from "@/lib/server/sales/sql";

export const metadata: Metadata = { title: "Sổ tiền" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Tiền vào, tiền ra của một ngày, chia theo cách trả, và ô đếm két để đối chiếu cuối ngày. */
export default async function DaybookPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { ngay } = await searchParams;
  const today = todayVN();
  const day = typeof ngay === "string" && isDay(ngay) ? ngay : today;
  const [payments, expenses, cancelled] = await Promise.all([dayPayments(day), listExpenses(day, shiftDay(day, 1)), cancelledPaid(day)]);
  const live = expenses.filter((e) => !e.cancelled);
  const sum = (list: { amount: number }[]) => list.reduce((total, item) => total + item.amount, 0);
  const cash = sum(payments.filter((p) => p.method === "tien-mat"));
  const unknown = sum(payments.filter((p) => !p.method));
  const spent = sum(live);
  return (
    <>
      <PageHead title={`Sổ tiền ngày ${dateVN(day)}`}>
        <Button variant="secondary" asChild>
          <Link href={`/so-tien?ngay=${shiftDay(day, -1)}`}>Xem hôm trước</Link>
        </Button>
        {day < today ? (
          <Button variant="secondary" asChild>
            <Link href={`/so-tien?ngay=${shiftDay(day, 1)}`}>Xem hôm sau</Link>
          </Button>
        ) : null}
      </PageHead>
      <Stats
        items={[
          { label: "Thu tiền mặt", value: formatPrice(cash) },
          { label: "Thu chuyển khoản", value: formatPrice(sum(payments.filter((p) => p.method === "chuyen-khoan"))) },
          ...(unknown ? [{ label: "Thu chưa ghi cách trả", value: formatPrice(unknown), note: "Không tính vào két bên dưới" }] : []),
          { label: "Đã chi", value: formatPrice(spent), href: `/chi-tieu?thang=${day.slice(0, 7)}` },
        ]}
      />
      <Section id="dem-ket" title="Đếm két cuối ngày" note="Gõ tiền có sẵn đầu ngày và tiền đếm được, máy tính ra thừa hay thiếu. Các số này không lưu lại." card>
        {cancelled.length ? <CancelledPaid orders={cancelled} /> : null}
        <CashCount key={`${day}-${cash}-${spent}`} cash={cash} spent={spent} />
      </Section>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <Section id="khoan-thu" title={`Tiền thu (${payments.length} khoản)`}>
          {payments.length ? (
            <List>
              {payments.map((p) => (
                <Row
                  key={p.id}
                  href={p.orderId ? `/don-hang/${p.orderId}` : `/khach-hang/${p.customerId}`}
                  title={p.customer}
                  meta={[timeVN(p.at), p.orderId ? `Phiếu ${receiptCode(p.orderId)}` : (p.note ?? "Trả nợ"), p.user].filter(Boolean).join(", ")}
                >
                  <Cell strong note={p.method ? PAY_METHOD[p.method] : "Chưa ghi cách trả"}>
                    {formatPrice(p.amount)}
                  </Cell>
                </Row>
              ))}
            </List>
          ) : (
            <Empty icon="coins">Ngày này chưa thu khoản nào.</Empty>
          )}
        </Section>
        <Section id="khoan-chi" title={`Tiền chi (${live.length} khoản)`}>
          {live.length ? (
            <List>
              {live.map((e) => (
                <Row key={e.id} title={EXPENSE_CATEGORIES[e.category]} meta={[e.note, e.user].filter(Boolean).join(", ")}>
                  <Cell strong>{formatPrice(e.amount)}</Cell>
                </Row>
              ))}
            </List>
          ) : (
            <Empty icon="banknote">Ngày này chưa ghi khoản chi nào.</Empty>
          )}
        </Section>
      </div>
      <FilterForm reset={day === today ? false : "/so-tien"} submitLabel="Xem ngày" resetLabel="Về hôm nay">
        <FilterField id="loc-ngay" label="Xem ngày khác">
          <input id="loc-ngay" name="ngay" type="date" defaultValue={day} max={today} className={filterBox} />
        </FilterField>
      </FilterForm>
    </>
  );
}
