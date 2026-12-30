import type { Metadata } from "next";
import { Breadcrumb } from "@/components/catalogue/Breadcrumb";
import { ShowcasePanel, ShowcaseSet, ShowcaseShelf } from "@/components/catalogue/ShowcaseShelf";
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

// Trang trưng bày: trước là các bộ chủ xưởng tự xếp ở trang quản lý, trong một mảng tối; sau là từng nhóm hàng (mẫu nổi bật đứng trước).
export default async function ShowcasePage() {
  const [sets, tree, all] = await Promise.all([getShowcase(), getCategoryTree(), getProducts()]);
  const groups = await Promise.all(tree.map(async ({ slug, name }) => ({ id: `nhom-${slug}`, slug, title: name, products: await getProductsByCategory(slug) })));
  const anchors = [...sets.map((set) => ({ id: set.slug, title: set.title })), ...groups];
  return (
    <PageSlide>
      <Container>
        <Breadcrumb
          items={[
            { name: "Trang chủ", href: "/" },
            { name: "Mẫu trưng bày", href: "/trung-bay" },
          ]}
        />
        <PageTitle tight>Mẫu trưng bày</PageTitle>
        {anchors.length ? (
          <>
            <p className="max-w-prose text-base text-ink-soft lg:text-body">{all.length} mẫu đang có tại xưởng. Bấm vào ảnh để xem thông số, thêm vào danh sách hỏi giá.</p>
            <nav aria-label="Các kệ trưng bày" className="mt-2 mb-4">
              {/* Một dòng cuộn ngang trên điện thoại, tràn hết bề ngang để thấy còn nút phía sau */}
              <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:-mx-8 lg:px-8">
                {anchors.map((shelf) => (
                  <li key={shelf.id} className="shrink-0">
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
      {sets.length ? (
        <ShowcasePanel>
          {sets.map((set, index) => (
            <ShowcaseSet key={set.slug} id={set.slug} title={set.title} note={set.note} products={set.products} first={index === 0} />
          ))}
        </ShowcasePanel>
      ) : null}
      {groups.map(({ id, slug, title, products }, index) => (
        <ShowcaseShelf
          key={id}
          id={id}
          title={title}
          products={products.toSorted(featuredThenNewest).slice(0, PER_GROUP)}
          more={{ href: `/danh-muc/${slug}`, label: `Xem tất cả ${products.length} mẫu` }}
          first={!sets.length && index === 0}
          flip={(sets.length + index) % 2 === 1}
        />
      ))}
      <Container className="pt-6">
        <QuoteStrip />
        {anchors.length ? (
          <div className="mt-2">
            <MoreLink href="/bang-mau">Xem bảng mẫu để in</MoreLink>
          </div>
        ) : null}
      </Container>
    </PageSlide>
  );
}
