import Link from "next/link";
import { Section } from "@/components/ui/Section";
import { Photo } from "@/components/ui/Photo";
import { MoreLink } from "@/components/ui/SectionHeading";
import { FORWARD } from "./ProductCard";
import { getCategoryTree, getProductsByCategory } from "@/lib/catalog";

const COUNT_WORDS = ["", "Một", "Hai", "Ba", "Bốn", "Năm", "Sáu"];

/**
 * Khối "Bốn nhóm hàng": một thẻ nằm ngang cho mỗi nhóm hàng cấp đầu, hai thẻ một hàng từ 768px để khác hẳn
 * lưới mẫu bên dưới. Ảnh vuông (ảnh danh mục, chưa có thì ảnh mẫu đầu tiên), tên viết hoa cỡ lớn, số mẫu đếm
 * từ dữ liệu, các loại trong nhóm.
 */
export async function CategoryGrid() {
  const groups = await getCategoryTree();
  const cards = await Promise.all(
    groups.map(async (group) => {
      const products = await getProductsByCategory(group.slug);
      const image = group.image ? { src: group.image, alt: group.name } : products[0]?.images[0];
      // "Bản lề cối, bản lề lá": danh mục con, không có thì tên vài mẫu. Chỉ hạ chữ đầu của mục đứng sau để "CT3" còn nguyên
      const names = (group.children.length ? group.children : products.slice(0, 3)).map((item) => item.name);
      const kinds = names.map((name, index) => (index ? name.charAt(0).toLowerCase() + name.slice(1) : name)).join(", ");
      return image && products.length ? { group, image, count: products.length, kinds } : null;
    }),
  );
  const visible = cards.filter((card) => card !== null);
  if (!visible.length) return null;
  const total = (await Promise.all(groups.map((g) => getProductsByCategory(g.slug)))).reduce((sum, list) => sum + list.length, 0);

  return (
    <Section heading={`${COUNT_WORDS[visible.length] ?? visible.length} nhóm hàng`} headingAside={<MoreLink href="/san-pham">{`Xem tất cả ${total} mẫu`}</MoreLink>}>
      <ul className="grid gap-3 md:grid-cols-2 lg:gap-4">
        {visible.map(({ group, image, count, kinds }) => (
          <li key={group.slug} className="m-reveal">
            <Link href={`/danh-muc/${group.slug}`} transitionTypes={FORWARD} className="m-lift flex h-full overflow-hidden rounded-card border border-line hover:border-ink">
              <Photo src={image.src} alt={image.alt} ratio="1/1" sizes="(min-width: 1024px) 250px, 40vw" className="m-zoom w-2/5 shrink-0" />
              <span className="flex min-w-0 grow flex-col justify-center gap-1 p-4 lg:gap-2 lg:p-8">
                <span className="font-display text-h2 uppercase xl:text-h1">{group.name}</span>
                <span className="text-base font-bold lg:text-lead">{count} mẫu</span>
                <span className="text-small text-pretty text-ink-muted lg:text-base">{kinds}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
