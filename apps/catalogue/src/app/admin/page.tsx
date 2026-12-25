import type { Metadata } from "next";
import Link from "next/link";
import { OrderRows } from "@/components/crm/OrderRows";
import { PageHead } from "@/components/crm/PageHead";
import { Stats } from "@/components/crm/Stat";
import { TodoList } from "@/components/crm/TodoList";
import { WebsiteStatus } from "@/components/crm/WebsiteStatus";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { dateVN, todayVN } from "@/lib/sales/dates";
import { shortage, stockLevels } from "@/lib/sales/stock-status";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listDebtors } from "@/lib/server/sales/debts";
import { waitingInvoices } from "@/lib/server/sales/invoices";
import { dueReminders } from "@/lib/server/sales/notes";
import { listOrders } from "@/lib/server/sales/order-list";
import { salesTotals } from "@/lib/server/sales/overview";
import { stockMap } from "@/lib/server/sales/stock";
import { minimumMap } from "@/lib/server/sales/stock-moves";

export const metadata: Metadata = { title: { absolute: "Tổng quan | Quản trị Thiện Hiền" } };

/** Tổng quan: mở ra là thấy tiền bán, tiền thu, khách nợ và việc cần làm hôm nay. */
export default async function AdminHome() {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  return (
    <div className="flex flex-col gap-10 text-sale">
      {salesEnabled() ? (
        <Workshop />
      ) : (
        <>
          <PageHead title="Tổng quan" />
          <p className="max-w-prose">
            Đơn hàng, công nợ, kho cần database. Trên máy: đặt <code>DATABASE_URL=pglite://.data/pg</code> rồi chạy lại <code>pnpm dev</code>.
          </p>
        </>
      )}
      <WebsiteStatus />
    </div>
  );
}

async function Workshop() {
  const now = new Date();
  const [totals, debtors, reminders, waiting, orders, products, stock, minimums] = await Promise.all([
    salesTotals(now),
    listDebtors(now),
    dueReminders(todayVN(now)),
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
        <Button variant="dark" size="sale" asChild>
          <Link href="/admin/ban-hang">Bán đơn mới</Link>
        </Button>
        <Button variant="outline" size="sale" asChild>
          <Link href="/admin/kho/nhap">Nhập kho</Link>
        </Button>
      </PageHead>
      <Stats
        items={[
          { label: "Bán hôm nay", value: formatPrice(totals.soldToday), note: `${totals.ordersToday} đơn, thu ${formatPrice(totals.paidToday)}`, href: "/admin/don-hang" },
          { label: "Bán tháng này", value: formatPrice(totals.soldMonth) },
          { label: "Tiền thu tháng này", value: formatPrice(totals.paidMonth), note: "Gồm trả ngay và trả nợ" },
          { label: "Khách đang nợ", value: formatPrice(debt), note: `${debtors.length} người`, href: "/admin/cong-no", danger: debt > 0 },
        ]}
      />
      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="viec-can-lam" className="flex flex-col gap-4">
          <h2 id="viec-can-lam" className="text-h3">
            Việc cần làm
          </h2>
          <TodoList reminders={reminders} oldDebt={{ count: old.length, amount: old.reduce((sum, d) => sum + d.old, 0) }} short={short} waitingInvoices={waiting.length} />
        </section>
        <section aria-labelledby="don-gan-day" className="flex flex-col gap-4">
          <h2 id="don-gan-day" className="text-h3">
            Đơn gần đây
          </h2>
          {orders.length ? <OrderRows orders={orders} /> : <p>Chưa có đơn nào. Bấm Bán đơn mới để tạo đơn đầu tiên.</p>}
        </section>
      </div>
    </>
  );
}
