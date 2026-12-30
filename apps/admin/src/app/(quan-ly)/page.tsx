import type { Metadata } from "next";
import Link from "next/link";
import { BigTasks } from "@/components/crm/BigTasks";
import { OrderRows } from "@/components/crm/OrderRows";
import { QuickSearch } from "@/components/crm/QuickSearch";
import { TodoList } from "@/components/crm/TodoList";
import { WebsiteStatus } from "@/components/crm/WebsiteStatus";
import { Button } from "@/components/ui/Button";
import { Card, Section } from "@/components/ui/Card";
import { Money } from "@/components/ui/Money";
import { PageHead } from "@/components/ui/PageHead";
import { Stats } from "@/components/ui/Stats";
import { Empty } from "@/components/ui/Status";
import { formatPrice } from "@thien-hien/shared";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { dateVN, todayVN } from "@/lib/sales/dates";
import { withFilter } from "@/lib/sales/list-filter";
import { shortage, stockLevels } from "@/lib/sales/stock-status";
import { largeType } from "@/lib/server/display";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listDebtors } from "@/lib/server/sales/debts";
import { waitingInvoices } from "@/lib/server/sales/invoices";
import { dueReminders } from "@/lib/server/sales/notes";
import { listOrders } from "@/lib/server/sales/order-list";
import { salesTotals } from "@/lib/server/sales/overview";
import { stockMap } from "@/lib/server/sales/stock";
import { minimumMap } from "@/lib/server/sales/stock-moves";

export const metadata: Metadata = { title: "Tổng quan" };

/** Tổng quan: mở ra là thấy tiền bán, tiền thu, khách nợ và việc cần làm hôm nay. */
export default async function AdminHome() {
  const large = await largeType();
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  return (
    <>
      {salesEnabled() ? (
        <Workshop large={large} />
      ) : (
        <>
          <PageHead title="Tổng quan" />
          <Card>
            Đơn hàng, công nợ, kho cần database: đặt <code>DATABASE_URL</code> như trong <code>.env.development</code> rồi chạy lại <code>pnpm dev</code>.
          </Card>
        </>
      )}
      {/* Nhắc việc dựng trang web là chuyện của người bảo trì, không bày ra cho người dùng chữ lớn */}
      {large ? null : <WebsiteStatus />}
    </>
  );
}

async function Workshop({ large }: { large: boolean }) {
  const now = new Date();
  const today = todayVN(now);
  const [totals, debtors, reminders, waiting, orders, products, stock, minimums] = await Promise.all([
    salesTotals(now),
    listDebtors(now),
    dueReminders(today),
    waitingInvoices(),
    listOrders({ status: "ok" }, 5),
    loadProducts(),
    stockMap(),
    minimumMap(),
  ]);
  const old = debtors.filter((d) => d.old > 0);
  const short = stockLevels(products, stock, minimums)
    .filter((s) => shortage(s) > 0)
    .toSorted((a, b) => shortage(b) - shortage(a));
  const debt = debtors.reduce((sum, d) => sum + d.customer.debt, 0);
  return (
    <>
      <PageHead title={`Tổng quan ngày ${dateVN(now.toISOString())}`}>
        {large ? null : (
          <>
            <Button variant="primary" icon="shopping-cart" asChild>
              <Link href="/ban-hang">Bán đơn mới</Link>
            </Button>
            <Button variant="secondary" icon="warehouse" asChild>
              <Link href="/kho/nhap">Nhập kho</Link>
            </Button>
          </>
        )}
      </PageHead>
      <QuickSearch />
      {large ? <BigTasks /> : null}
      <Stats
        items={[
          { label: "Bán hôm nay", value: formatPrice(totals.soldToday), note: `${totals.ordersToday} đơn`, href: withFilter("/don-hang", { from: today, to: today, status: "ok" }) },
          { label: "Thu hôm nay", value: formatPrice(totals.paidToday), note: "Gồm trả ngay và trả nợ", href: "/so-tien" },
          {
            label: "Bán tháng này",
            value: formatPrice(totals.soldMonth),
            note: (
              <>
                Thu về <Money value={totals.paidMonth} />
              </>
            ),
            href: "/tong-ket",
          },
          { label: "Khách đang nợ", value: formatPrice(debt), note: `${debtors.length} người`, href: "/cong-no", danger: debt > 0 },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <Section id="viec-can-lam" title="Việc cần làm">
          <TodoList reminders={reminders} today={today} oldDebt={{ count: old.length, amount: old.reduce((sum, d) => sum + d.old, 0) }} short={short} waitingInvoices={waiting.length} />
        </Section>
        <Section id="don-gan-day" title="Đơn gần đây">
          {orders.length ? <OrderRows orders={orders} /> : <Empty icon="receipt-text">Chưa có đơn nào. Bấm Bán đơn mới để tạo đơn đầu tiên.</Empty>}
        </Section>
      </div>
    </>
  );
}
