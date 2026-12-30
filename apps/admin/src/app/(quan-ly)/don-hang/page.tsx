import { formatNumber } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderRows } from "@/components/crm/OrderRows";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Money } from "@/components/ui/Money";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { getCustomer, salesEnabled } from "@/lib/server/sales/customers";
import { orderFilterFrom, orderPage } from "@/lib/server/sales/order-list";

export const metadata: Metadata = { title: "Đơn hàng" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OrdersPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const filter = orderFilterFrom(params);
  const { customerId, ...typed } = filter;
  const [{ orders, count, cancelled, sold }, customer] = await Promise.all([orderPage(filter, rowsFrom(params.dong)), customerId ? getCustomer(customerId) : null]);
  const kept = { ...typed, khach: customerId ? String(customerId) : "" };
  const query = new URLSearchParams(Object.entries(kept).filter(([, value]) => value)).toString();
  return (
    <>
      <PageHead title={customer ? `Đơn hàng của ${customer.name}` : "Đơn hàng"} back={customer ? { href: `/khach-hang/${customer.id}`, label: "Hồ sơ khách" } : undefined}>
        <Button variant="primary" icon="shopping-cart" asChild>
          <Link href="/ban-hang">Bán đơn mới</Link>
        </Button>
        <Button variant="secondary" icon="download" asChild>
          <a href={`/api/export/don-hang.xlsx${query ? `?${query}` : ""}`}>Tải file Excel</a>
        </Button>
      </PageHead>
      <FilterForm
        reset={query ? "/don-hang" : false}
        moreOpen={Boolean(filter.from || filter.to || filter.status)}
        more={
          <>
            <FilterField id="loc-tu" label="Từ ngày">
              <input id="loc-tu" name="from" type="date" defaultValue={filter.from} className={filterBox} />
            </FilterField>
            <FilterField id="loc-den" label="Đến ngày">
              <input id="loc-den" name="to" type="date" defaultValue={filter.to} className={filterBox} />
            </FilterField>
            <FilterField id="loc-tt" label="Trạng thái">
              <select id="loc-tt" name="status" defaultValue={filter.status} className={filterBox}>
                <option value="">Tất cả</option>
                <option value="ok">Còn hiệu lực</option>
                <option value="huy">Đã huỷ</option>
              </select>
            </FilterField>
          </>
        }
      >
        {customerId ? <input type="hidden" name="khach" value={customerId} /> : null}
        <FilterField id="loc-q" label="Tên khách, số điện thoại hoặc số phiếu" wide>
          <input id="loc-q" name="q" type="search" defaultValue={filter.q} className={filterBox} />
        </FilterField>
      </FilterForm>
      {orders.length ? (
        <>
          <p className="font-semibold tabular-nums">
            {formatNumber(count)} đơn trong danh sách, tổng tiền <Money value={sold} />
            {cancelled ? ` (không tính ${formatNumber(cancelled)} đơn đã huỷ)` : ""}
          </p>
          <OrderRows orders={orders} />
          <MoreRows path="/don-hang" filter={kept} shown={orders.length} total={count} unit="đơn" />
        </>
      ) : <Empty icon="receipt-text">Chưa có đơn nào khớp bộ lọc.</Empty>}
    </>
  );
}
