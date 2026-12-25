import Link from "next/link";
import { Section } from "@/components/ui/Section";
import { MoreLink } from "@/components/ui/SectionHeading";
import { Photo } from "@/components/ui/Photo";
import { cn } from "@/lib/cn";
import type { Product } from "@/lib/schema";
import { FORWARD } from "./ProductCard";

interface Props {
  id: string;
  title: string;
  note?: string;
  products: Product[];
  /** Link cạnh tiêu đề, cho kệ chỉ hiện vài mẫu đầu của nhóm. */
  more?: { href: string; label: string };
  /** Mẫu lớn nằm bên phải: các kệ liền nhau xen kẽ hai bên. */
  flip?: boolean;
}

/** Từ 5 mẫu: mẫu đầu to gấp đôi, bốn mẫu xếp cạnh. Ít hơn thì chia đều một hàng, không để ô trống. */
const EVEN: Record<number, string> = { 1: "lg:grid-cols-2", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

/** Một kệ của trang trưng bày: xem ảnh là chính, chưa nói giá; bấm vào mẫu để xem thông số và hỏi giá. */
export function ShowcaseShelf({ id, title, note, products, more, flip = false }: Props) {
  const lead = products.length >= 5;
  return (
    <Section id={id} heading={title} headingAside={more ? <MoreLink href={more.href}>{more.label}</MoreLink> : null}>
      {note ? <p className="mb-5 max-w-prose text-body text-ink-soft">{note}</p> : null}
      <ul className={cn("grid grid-cols-2 gap-3 lg:gap-4", lead ? "lg:grid-cols-4" : EVEN[products.length])}>
        {products.map((product, index) => {
          const [image] = product.images;
          const big = lead && index === 0;
          return image ? (
            <li key={product.sku} className={cn("m-reveal", big && "col-span-2 row-span-2", big && flip && "lg:col-start-3 lg:row-start-1")}>
              <Link href={`/san-pham/${product.slug}`} transitionTypes={FORWARD} className="m-lift flex h-full flex-col overflow-hidden rounded-card border border-line bg-ground hover:border-ink">
                <Photo src={image.src} alt="" ratio="1/1" sizes={big ? "(min-width: 1024px) 620px, 100vw" : "(min-width: 1024px) 300px, 50vw"} className="m-zoom grow" />
                <span className="flex flex-col p-3 lg:px-4">
                  <span className={cn("font-semibold", big ? "text-lead" : "text-base")}>{product.name}</span>
                  <span className="text-label text-ink-muted">
                    {product.sku} · {product.mainSpec}
                  </span>
                </span>
              </Link>
            </li>
          ) : null;
        })}
      </ul>
    </Section>
  );
}
