import { formatNumber, formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { Money } from "@/components/ui/Money";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { dateVN } from "@/lib/sales/dates";
import { customerFilterFrom, filterCustomers, withFilter } from "@/lib/sales/list-filter";
import { areasOf } from "@/lib/sales/search";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Khách hàng" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CustomersPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const filter = customerFilterFrom(params);
  const all = await listCustomers();
  const areas = areasOf(all);
  const customers = filterCustomers(all, filter);
  const shown = customers.slice(0, rowsFrom(params.dong));
  const imported = Number(params.excel);
  const totalDebt = customers.reduce((sum, c) => sum + Math.max(0, c.debt), 0);
  return (
    <>
      <PageHead title="Khách hàng" notice={imported > 0 ? `Đã nhập ${imported} khách từ Excel.` : null}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/khach-hang/moi">Thêm khách mới</Link>
        </Button>
        <Button variant="secondary" icon="download" asChild>
          <a href={withFilter("/api/export/khach-hang.xlsx", filter)}>Tải file Excel</a>
        </Button>
        <Button variant="secondary" icon="file-text" asChild>
          <Link href="/khach-hang/nhap">Nhập từ Excel</Link>
        </Button>
      </PageHead>
      <FilterForm
        reset={filter.q || filter.loai || filter.khu ? "/khach-hang" : false}
        moreOpen={Boolean(filter.loai || filter.khu)}
        more={
          <>
            <FilterField id="loc-loai" label="Loại khách">
              <select id="loc-loai" name="loai" defaultValue={filter.loai} className={filterBox}>
                <option value="">Tất cả</option>
                <option value="si">Khách sỉ</option>
                <option value="le">Khách lẻ</option>
                <option value="no">Đang nợ</option>
              </select>
            </FilterField>
            {areas.length ? (
              <FilterField id="loc-khu" label="Khu vực">
                <select id="loc-khu" name="khu" defaultValue={filter.khu} className={filterBox}>
                  <option value="">Tất cả</option>
                  {areas.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </FilterField>
            ) : null}
          </>
        }
      >
        <FilterField id="tim-khach" label="Tên, công ty hoặc số điện thoại" wide>
          <input id="tim-khach" name="q" type="search" defaultValue={filter.q} className={filterBox} />
        </FilterField>
      </FilterForm>
      {customers.length ? (
        <p className="font-semibold tabular-nums">
          {formatNumber(customers.length)} khách trong danh sách, còn nợ <Money value={totalDebt} />
        </p>
      ) : null}
      {customers.length ? (
        <List head={["Khách", "Đã mua", "Công nợ"]}>
          {shown.map((c) => (
            <Row
              key={c.id}
              href={`/khach-hang/${c.id}`}
              title={c.name}
              meta={[c.walkIn ? "vãng lai" : c.kind === "si" ? "khách sỉ" : "khách lẻ", c.phone, c.area, c.company].filter(Boolean).join(", ")}
            >
              <Cell wideOnly note={c.lastOrderAt ? `Gần nhất ${dateVN(c.lastOrderAt)}` : null}>{c.orderCount} đơn</Cell>
              <Cell strong={c.debt !== 0} danger={c.debt > 0} below={c.debt !== 0}>
                {c.debt > 0 ? `Nợ ${formatPrice(c.debt)}` : c.debt < 0 ? `Trả dư ${formatPrice(-c.debt)}` : "Không nợ"}
              </Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="users">Không thấy khách nào khớp bộ lọc.</Empty>
      )}
      <MoreRows path="/khach-hang" filter={filter} shown={shown.length} total={customers.length} unit="khách" />
    </>
  );
}
