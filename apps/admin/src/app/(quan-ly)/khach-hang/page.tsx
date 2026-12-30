import { formatNumber, formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { dateVN } from "@/lib/sales/dates";
import { areasOf, matchCustomer } from "@/lib/sales/search";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Khách hàng" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CustomersPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const get = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const [query, kind, area] = [get("q"), get("loai"), get("khu")];
  const all = await listCustomers();
  const areas = areasOf(all);
  const customers = all.filter(
    (c) => matchCustomer(c, query) && (!area || c.area === area) && (kind === "si" || kind === "le" ? c.kind === kind && !c.walkIn : kind === "no" ? c.debt > 0 : true),
  );
  const shown = customers.slice(0, rowsFrom(params.dong));
  const imported = Number(get("excel"));
  const totalDebt = customers.reduce((sum, c) => sum + Math.max(0, c.debt), 0);
  return (
    <>
      <PageHead title="Khách hàng" notice={imported > 0 ? `Đã nhập ${imported} khách từ Excel.` : null}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/khach-hang/moi">Thêm khách mới</Link>
        </Button>
        <Button variant="secondary" icon="download" asChild>
          <a href="/api/export/khach-hang.xlsx">Tải file Excel</a>
        </Button>
        <Button variant="secondary" icon="file-text" asChild>
          <Link href="/khach-hang/nhap">Nhập từ Excel</Link>
        </Button>
      </PageHead>
      <FilterForm reset={query || kind || area ? "/khach-hang" : false}>
        <FilterField id="tim-khach" label="Tên, công ty hoặc số điện thoại" wide>
          <input id="tim-khach" name="q" type="search" defaultValue={query} className={filterBox} />
        </FilterField>
        <FilterField id="loc-loai" label="Loại khách">
          <select id="loc-loai" name="loai" defaultValue={kind} className={filterBox}>
            <option value="">Tất cả</option>
            <option value="si">Khách sỉ</option>
            <option value="le">Khách lẻ</option>
            <option value="no">Đang nợ</option>
          </select>
        </FilterField>
        {areas.length ? (
          <FilterField id="loc-khu" label="Khu vực">
            <select id="loc-khu" name="khu" defaultValue={area} className={filterBox}>
              <option value="">Tất cả</option>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </FilterField>
        ) : null}
      </FilterForm>
      <p className="font-semibold tabular-nums">
        {formatNumber(customers.length)} khách trong danh sách, còn nợ {formatPrice(totalDebt)}
      </p>
      {customers.length ? (
        <List head={["Khách", "Đã mua", "Công nợ"]}>
          {shown.map((c) => (
            <Row
              key={c.id}
              href={`/khach-hang/${c.id}`}
              title={c.name}
              meta={[c.walkIn ? "vãng lai" : c.kind === "si" ? "khách sỉ" : "khách lẻ", c.phone, c.area, c.company].filter(Boolean).join(" · ")}
            >
              <Cell note={c.lastOrderAt ? `Gần nhất ${dateVN(c.lastOrderAt)}` : null}>{c.orderCount} đơn</Cell>
              <Cell strong={c.debt !== 0} danger={c.debt > 0}>
                {c.debt > 0 ? `Nợ ${formatPrice(c.debt)}` : c.debt < 0 ? `Trả dư ${formatPrice(-c.debt)}` : "Không nợ"}
              </Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="users">Không thấy khách nào khớp bộ lọc.</Empty>
      )}
      <MoreRows path="/khach-hang" filter={{ q: query, loai: kind, khu: area }} shown={shown.length} total={customers.length} unit="khách" />
    </>
  );
}
