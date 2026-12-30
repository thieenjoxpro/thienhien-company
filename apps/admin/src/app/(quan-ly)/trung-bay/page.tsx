import type { Metadata } from "next";
import Link from "next/link";
import { moveShowcase } from "@/actions/showcase";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { noticeFrom } from "@/lib/admin/notice";
import { loadProducts, loadShowcase } from "@/lib/admin/repo";
import { publicUrl } from "@/lib/brand";

export const metadata: Metadata = { title: "Trưng bày" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Sắp xếp trang Mẫu trưng bày của trang khách: các bộ tự chọn, và mẫu nào đứng đầu mỗi nhóm.
export default async function AdminShowcase({ searchParams }: Props) {
  const [sets, products] = await Promise.all([loadShowcase(), loadProducts()]);
  const live = new Set(products.filter((p) => p.showOnWeb && p.images.length > 0).map((p) => p.sku));
  const featured = products.filter((p) => p.isFeatured);
  return (
    <>
      <PageHead title="Trưng bày" notice={await noticeFrom(searchParams)}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/trung-bay/moi">Thêm bộ trưng bày</Link>
        </Button>
        <Button variant="secondary" icon="external-link" asChild>
          <a href={publicUrl("/trung-bay")} target="_blank" rel="noopener noreferrer">
            Xem trang trưng bày
          </a>
        </Button>
        <Button variant="secondary" icon="printer" asChild>
          <a href={publicUrl("/bang-mau")} target="_blank" rel="noopener noreferrer">
            In bảng mẫu
          </a>
        </Button>
      </PageHead>
      <Section id="bo" title="Bộ tự chọn" note="Đứng đầu trang Mẫu trưng bày, theo đúng thứ tự này.">
        {sets.length ? (
          <List>
            {sets.map((set, index) => {
              const shown = set.skus.filter((sku) => live.has(sku)).length;
              return (
                <Row
                  key={set.slug}
                  href={`/trung-bay/${set.slug}`}
                  title={set.title}
                  meta={set.note}
                  action={
                    <form action={moveShowcase} className="flex gap-2">
                      <input type="hidden" name="slug" value={set.slug} />
                      <Button variant="secondary" fit type="submit" name="huong" value="len" disabled={index === 0} aria-label={`Đưa lên: ${set.title}`}>
                        Đưa lên
                      </Button>
                      <Button variant="secondary" fit type="submit" name="huong" value="xuong" disabled={index === sets.length - 1} aria-label={`Đưa xuống: ${set.title}`}>
                        Đưa xuống
                      </Button>
                    </form>
                  }
                >
                  <Cell note={shown < set.skus.length ? `${set.skus.length - shown} mẫu khách chưa thấy` : null}>{shown ? `${shown} mẫu đang hiện` : "Chưa hiện: không có mẫu nào trên trang khách"}</Cell>
                </Row>
              );
            })}
          </List>
        ) : (
          <Empty icon="layout-grid">Chưa có bộ nào. Trang trưng bày đang tự xếp theo nhóm hàng.</Empty>
        )}
      </Section>
      <Section id="noi-bat" title="Mẫu đứng đầu nhóm" note='Đứng trước trong từng nhóm ở trang chủ và trang trưng bày. Bật, tắt bằng ô "Đưa lên trang chủ" trong trang sửa sản phẩm.'>
        {featured.length ? (
          <List>
            {featured.map((p) => (
              <Row key={p.sku} href={`/san-pham/${p.sku}`} title={p.name} meta={p.sku} />
            ))}
          </List>
        ) : (
          <Empty icon="package">Chưa chọn mẫu nào: mẫu mới sửa gần đây đứng trước.</Empty>
        )}
      </Section>
    </>
  );
}
