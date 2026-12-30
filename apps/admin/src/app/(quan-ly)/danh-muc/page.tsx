import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { noticeFrom } from "@/lib/admin/notice";
import { loadCategories, loadProducts } from "@/lib/admin/repo";

export const metadata: Metadata = { title: "Danh mục" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminCategories({ searchParams }: Props) {
  const [categories, products] = await Promise.all([loadCategories(), loadProducts()]);
  const live = products.filter((p) => p.showOnWeb && p.images.length > 0);
  const inside = (slug: string) => new Set([slug, ...categories.filter((c) => c.parentSlug === slug).map((c) => c.slug)]);
  const count = (list: typeof products, slug: string) => list.filter((p) => inside(slug).has(p.categorySlug)).length;
  const byOrder = categories.toSorted((a, b) => a.order - b.order);
  const rows = byOrder.filter((c) => !c.parentSlug).flatMap((top) => [top, ...byOrder.filter((c) => c.parentSlug === top.slug)]);
  return (
    <>
      <PageHead title="Danh mục" notice={await noticeFrom(searchParams)}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/danh-muc/moi">Thêm danh mục</Link>
        </Button>
      </PageHead>
      {rows.length ? (
        <List head={["Danh mục", "Mặt hàng", "Trên trang khách"]}>
          {rows.map((c) => (
            <Row key={c.slug} href={`/danh-muc/${c.slug}`} title={c.name} indent={Boolean(c.parentSlug)}>
              <Cell>{count(products, c.slug)} mặt hàng</Cell>
              <Cell>{count(live, c.slug) ? `${count(live, c.slug)} mẫu đang hiện` : "Chưa hiện mẫu nào"}</Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="folder-tree">Chưa có danh mục nào.</Empty>
      )}
    </>
  );
}
