import { normalizeVietnamese } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { noticeFrom } from "@/components/admin/Notice";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { ProductTable, webState, type WebState } from "@/components/crm/ProductTable";
import { Button } from "@/components/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { loadCategories, loadProducts } from "@/lib/admin/repo";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";

export const metadata: Metadata = { title: "Sản phẩm" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const STATES: Record<string, WebState> = { hien: "hien", an: "an", "thieu-anh": "thieu-anh" };

/** Một danh sách cho cả bán hàng và trang web: giá, tồn, và nút đưa lên hoặc ẩn khỏi web. */
export default async function AdminProducts({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;
  const get = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const [q, category, web] = [get("q"), get("nhom"), get("web")];
  const [products, categories, stock] = await Promise.all([loadProducts(), loadCategories(), salesEnabled() ? stockMap() : null]);
  const ordered = categories.toSorted((a, b) => a.order - b.order);
  const inside = new Set([category, ...categories.filter((c) => c.parentSlug === category).map((c) => c.slug)]);
  const needle = normalizeVietnamese(q);
  const shown = products.filter(
    (p) => normalizeVietnamese(`${p.sku} ${p.name}`).includes(needle) && (!category || inside.has(p.categorySlug)) && (!STATES[web] || webState(p) === STATES[web]),
  );
  const imported = Number(get("excel"));
  const notice = imported > 0 ? `Đã nhập ${imported} mặt hàng từ Excel. Mẫu mới cần thêm ảnh thì mới hiện trên web.` : await noticeFrom(searchParams);
  return (
    <div className="flex flex-col gap-8 text-sale">
      <PageHead title="Sản phẩm" notice={notice}>
        <Button variant="outline" size="sale" asChild>
          <Link href="/admin/san-pham/nhap">Nhập từ Excel</Link>
        </Button>
        <Button variant="dark" size="sale" asChild>
          <Link href="/admin/san-pham/moi">Thêm sản phẩm</Link>
        </Button>
      </PageHead>
      <FilterForm>
        <FilterField id="tim-sp" label="Tìm theo mã hoặc tên">
          <input id="tim-sp" name="q" type="search" defaultValue={q} className={filterBox} />
        </FilterField>
        <FilterField id="loc-nhom" label="Danh mục">
          <select id="loc-nhom" name="nhom" defaultValue={category} className={filterBox}>
            <option value="">Tất cả</option>
            {ordered
              .filter((c) => !c.parentSlug)
              .flatMap((top) => [top, ...ordered.filter((c) => c.parentSlug === top.slug)])
              .map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.parentSlug ? `${categories.find((t) => t.slug === c.parentSlug)?.name} / ${c.name}` : c.name}
                </option>
              ))}
          </select>
        </FilterField>
        <FilterField id="loc-web" label="Trên web">
          <select id="loc-web" name="web" defaultValue={web} className={filterBox}>
            <option value="">Tất cả</option>
            <option value="hien">Đang hiện</option>
            <option value="an">Đang ẩn</option>
            <option value="thieu-anh">Chưa có ảnh</option>
          </select>
        </FilterField>
      </FilterForm>
      {shown.length ? (
        <ProductTable products={shown} categories={categories} stock={stock} />
      ) : (
        <p>{products.length ? "Không có sản phẩm khớp bộ lọc." : "Chưa có sản phẩm nào. Bấm Thêm sản phẩm để nhập mẫu đầu tiên."}</p>
      )}
    </div>
  );
}
