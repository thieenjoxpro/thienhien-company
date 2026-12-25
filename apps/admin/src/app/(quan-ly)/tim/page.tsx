import { formatNumber, formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderRows } from "@/components/crm/OrderRows";
import { QuickSearch } from "@/components/crm/QuickSearch";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { findProducts, matchCustomer } from "@/lib/sales/search";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";
import { listOrders } from "@/lib/server/sales/order-list";
import { stockMap } from "@/lib/server/sales/stock";

export const metadata: Metadata = { title: "Tìm nhanh" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const SHOWN = 8;

/** Gõ một lần, tìm cả ba nơi: khách, đơn, mặt hàng. Mỗi nơi tám kết quả, nhiều hơn thì sang danh sách đầy đủ. */
export default async function SearchPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 60) : "";
  const [customers, orders, products, stock] = query ? await Promise.all([listCustomers(), listOrders({ q: query }, SHOWN + 1), loadProducts(), stockMap()]) : [[], [], [], {} as Record<string, number>];
  const people = customers.filter((c) => matchCustomer(c, query));
  const goods = findProducts(products, query, SHOWN);
  const more = (href: string) => (
    <Button variant="secondary" asChild>
      <Link href={`${href}?q=${encodeURIComponent(query)}`}>Xem hết danh sách</Link>
    </Button>
  );
  return (
    <>
      <PageHead title={query ? `Tìm “${query}”` : "Tìm nhanh"} />
      <QuickSearch key={query} query={query} />
      {query && !people.length && !orders.length && !goods.length ? <Empty icon="search">Không thấy gì khớp. Thử gõ ít chữ hơn, hoặc gõ số điện thoại, số phiếu.</Empty> : null}
      {people.length ? (
        <Section id="tim-khach" title={`Khách hàng (${people.length})`} aside={people.length > SHOWN ? more("/khach-hang") : null}>
          <List>
            {people.slice(0, SHOWN).map((c) => (
              <Row key={c.id} href={`/khach-hang/${c.id}`} title={c.name} meta={[c.phone, c.area, c.company].filter(Boolean).join(" · ")}>
                <Cell strong={c.debt > 0} danger={c.debt > 0}>
                  {c.debt > 0 ? `Nợ ${formatPrice(c.debt)}` : "Không nợ"}
                </Cell>
              </Row>
            ))}
          </List>
        </Section>
      ) : null}
      {goods.length ? (
        <Section id="tim-hang" title="Mặt hàng">
          <List>
            {goods.map((p) => (
              <Row key={p.sku} href={`/kho/mat-hang/${p.sku}`} title={p.name} meta={`${p.sku} · ${p.priceFrom ? formatPrice(p.priceFrom) : "chưa có giá"}`}>
                <Cell strong>
                  Kho còn {formatNumber(stock[p.sku] ?? 0)} {p.unit}
                </Cell>
              </Row>
            ))}
          </List>
        </Section>
      ) : null}
      {orders.length ? (
        <Section id="tim-don" title="Đơn hàng" aside={orders.length > SHOWN ? more("/don-hang") : null}>
          <OrderRows orders={orders.slice(0, SHOWN)} />
        </Section>
      ) : null}
    </>
  );
}
