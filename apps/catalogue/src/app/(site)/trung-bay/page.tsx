import type { Metadata } from "next";
import { Breadcrumb } from "@/components/catalogue/Breadcrumb";
import { ShowcaseShelf } from "@/components/catalogue/ShowcaseShelf";
import { PageSlide } from "@/components/layout/PageSlide";
import { QuoteStrip } from "@/components/quote/QuoteStrip";
import { Container } from "@/components/ui/Container";
import { PageTitle } from "@/components/ui/PageTitle";
import { MoreLink } from "@/components/ui/SectionHeading";
import { getCategoryTree, getProducts, getProductsByCategory, getShowcase } from "@/lib/catalog";
import { featuredThenNewest } from "@/lib/menu";
import { shareMeta } from "@/lib/share";

export const metadata: Metadata = shareMeta({
  title: "Mẫu trưng bày",
  description: "Xem ảnh lớn các mẫu pano, bản lề, tôn, mâm cầu thang của xưởng, theo từng bộ và từng nhóm hàng.",
  path: "/trung-bay",
});

const PER_GROUP = 5;

// Trang trưng bày: trước là các bộ chủ xưởng tự xếp ở trang quản lý, sau là từng nhóm hàng (mẫu nổi bật đứng trước).
export default async function ShowcasePage() {
  const [sets, tree, all] = await Promise.all([getShowcase(), getCategoryTree(), getProducts()]);
  const groups = await Promise.all(tree.map(async ({ slug, name }) => ({ slug, name, products: await getProductsByCategory(slug) })));
  const shelves = [
    ...sets.map((set) => ({ id: set.slug, title: set.title, note: set.note, products: set.products, more: undefined })),
    ...groups.map(({ slug, name, products }) => ({
      id: `nhom-${slug}`,
      title: name,
      note: undefined,
      products: products.toSorted(featuredThenNewest).slice(0, PER_GROUP),
      more: { href: `/danh-muc/${slug}`, label: `Xem tất cả ${products.length} mẫu` },
    })),
  ];
  return (
    <PageSlide>
      <Container>
        <Breadcrumb
          items={[
            { name: "Trang chủ", href: "/" },
            { name: "Mẫu trưng bày", href: "/trung-bay" },
          ]}
        />
        <PageTitle>Mẫu trưng bày</PageTitle>
        {shelves.length ? (
          <>
            <p className="max-w-prose text-body text-ink-soft">{all.length} mẫu đang có tại xưởng. Bấm vào ảnh để xem thông số, thêm vào danh sách hỏi giá.</p>
            <MoreLink href="/bang-mau">Xem bảng mẫu để in</MoreLink>
            <nav aria-label="Các kệ trưng bày" className="mt-3">
              <ul className="flex flex-wrap gap-2">
                {shelves.map((shelf) => (
                  <li key={shelf.id}>
                    <a href={`#${shelf.id}`} className="flex h-11 items-center rounded-btn border-2 border-ink px-4 text-small font-semibold hover:bg-surface">
                      {shelf.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        ) : (
          <p>Catalogue chưa có mẫu nào.</p>
        )}
      </Container>
      {shelves.map((shelf, index) => (
        <ShowcaseShelf key={shelf.id} {...shelf} flip={index % 2 === 1} />
      ))}
      <Container className="pt-6">
        <QuoteStrip />
      </Container>
    </PageSlide>
  );
}
