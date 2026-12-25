import type { Metadata } from "next";
import Link from "next/link";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { CustomerForm } from "@/components/sales/CustomerForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { formatPrice } from "@/lib/format";
import { dateVN, todayVN } from "@/lib/sales/dates";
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
  const totalDebt = customers.reduce((sum, c) => sum + Math.max(0, c.debt), 0);
  return (
    <div className="flex flex-col gap-8 text-sale">
      <PageHead title="Khách hàng">
        <Button variant="dark" size="sale" asChild>
          <a href="#khach-moi">Thêm khách mới</a>
        </Button>
        <Button variant="outline" size="sale" asChild>
          <a href="/api/export/khach-hang.xlsx">Tải file Excel</a>
        </Button>
      </PageHead>
      <FilterForm>
        <FilterField id="tim-khach" label="Tên, công ty hoặc số điện thoại">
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
        {customers.length} khách trong danh sách, còn nợ {formatPrice(totalDebt)}
      </p>
      {customers.length ? (
        <ul className="flex flex-col border-t border-line">
          {customers.map((c) => (
            <li key={c.id} className="border-b border-line">
              <Link href={`/admin/khach-hang/${c.id}`} className="flex min-h-16 flex-col gap-1 py-3 hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span>
                  <span className="block font-semibold">{c.name}</span>
                  <span className="text-ink-soft">{[c.walkIn ? "vãng lai" : c.kind === "si" ? "khách sỉ" : "khách lẻ", c.phone, c.area, c.company].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="shrink-0 tabular-nums sm:text-end">
                  <span className={c.debt > 0 ? "block font-semibold text-danger" : "block"}>
                    {c.debt > 0 ? `Nợ ${formatPrice(c.debt)}` : c.debt < 0 ? `Trả dư ${formatPrice(-c.debt)}` : "Không nợ"}
                  </span>
                  <span className="text-ink-soft">
                    {c.orderCount} đơn{c.lastOrderAt ? `, gần nhất ${dateVN(c.lastOrderAt)}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Không thấy khách nào khớp bộ lọc.</p>
      )}
      <section aria-labelledby="khach-moi" className="border-t border-line pt-8">
        <h2 id="khach-moi" className="mb-6 text-h3">
          Thêm khách mới
        </h2>
        <CustomerForm areas={areas} today={todayVN()} />
      </section>
    </div>
  );
}
