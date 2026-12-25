import type { Metadata } from "next";
import Link from "next/link";
import { OrderRows } from "@/components/crm/OrderRows";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listOrders, orderFilterFrom } from "@/lib/server/sales/order-list";

export const metadata: Metadata = { title: "Đơn hàng" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OrdersPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const filter = orderFilterFrom(await searchParams);
  const orders = await listOrders(filter);
  const query = new URLSearchParams(Object.entries(filter).flatMap(([k, v]) => (v ? [[k, String(v)]] : []))).toString();
  return (
    <>
      <PageHead title="Đơn hàng">
        <Button variant="primary" icon="shopping-cart" asChild>
          <Link href="/ban-hang">Bán đơn mới</Link>
        </Button>
        <Button variant="secondary" icon="download" asChild>
          <a href={`/api/export/don-hang.xlsx${query ? `?${query}` : ""}`}>Tải file Excel</a>
        </Button>
      </PageHead>
      <FilterForm reset={query ? "/don-hang" : false}>
        <FilterField id="loc-q" label="Tên khách, số điện thoại hoặc số phiếu" wide>
          <input id="loc-q" name="q" type="search" defaultValue={filter.q} className={filterBox} />
        </FilterField>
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
      </FilterForm>
      {orders.length ? <OrderRows orders={orders} /> : <Empty icon="receipt-text">Chưa có đơn nào khớp bộ lọc.</Empty>}
    </>
  );
}
