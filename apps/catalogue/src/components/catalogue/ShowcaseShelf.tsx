import Link from "next/link";
import { useId, type ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { MoreLink, SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/cn";
import type { Product } from "@/lib/schema";
import { FORWARD } from "./ProductCard";

interface ShelfProps {
  id: string;
  title: string;
  products: Product[];
  /** Kệ nằm ngay màn hình đầu: ảnh hiện rõ luôn, không chờ cuộn mới hiện dần. */
  first?: boolean;
}

/** Từ 5 mẫu: mẫu đầu to gấp đôi, bốn mẫu xếp cạnh. Ít hơn thì chia đều một hàng, không để ô trống. */
const EVEN: Record<number, string> = { 1: "md:grid-cols-2", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };

/** Cỡ chữ theo cỡ thẻ: `big` là mẫu lớn, `wide` là bộ chỉ có một, hai mẫu (thẻ nhỏ trên điện thoại, lớn trên máy tính). */
const TEXT = {
  big: { box: "gap-1 p-4 lg:px-5", name: "font-display text-h3 uppercase", spec: "text-h2", code: "text-label" },
  wide: { box: "p-3 lg:gap-1 lg:p-5", name: "text-base font-semibold text-balance lg:font-display lg:text-h3 lg:uppercase", spec: "text-lead lg:text-h2", code: "text-tag lg:text-label" },
  small: { box: "p-3 lg:px-4", name: "text-base font-semibold text-balance", spec: "text-lead", code: "text-tag" },
} as const;

/** Mảng tối đầu trang chứa các bộ chủ xưởng tự xếp. Ảnh hàng vẫn nằm trong thẻ sáng, không đặt thẳng lên hoa văn. */
export function ShowcasePanel({ children }: { children: ReactNode }) {
  return (
    <Container>
      <div className="bg-pattern flex flex-col gap-10 rounded-card p-4 pt-5 text-on-ink sm:p-6 lg:gap-14 lg:p-8">{children}</div>
    </Container>
  );
}

/** Một bộ của chủ xưởng, đặt trong ShowcasePanel. */
export function ShowcaseSet({ id, title, note, products, first }: ShelfProps & { note: string }) {
  const headingId = useId();
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-6">
      <SectionHeading id={headingId} rule={false}>
        {title}
      </SectionHeading>
      {note ? <p className="mt-3 max-w-prose text-base text-on-ink-muted lg:text-body">{note}</p> : null}
      <Shelf products={products} first={first} className="mt-4 lg:mt-6" />
    </section>
  );
}

/** Một kệ nhóm hàng nền trắng: vài mẫu đầu của nhóm và link xem hết. `flip`: mẫu lớn nằm bên phải, các kệ liền nhau xen kẽ hai bên. */
export function ShowcaseShelf({ id, title, products, first, more, flip }: ShelfProps & { more: { href: string; label: string }; flip: boolean }) {
  return (
    <Section id={id} heading={title} headingAside={<MoreLink href={more.href}>{more.label}</MoreLink>}>
      <Shelf products={products} first={first} flip={flip} />
    </Section>
  );
}

/** Lưới mẫu: xem ảnh là chính, chữ to dành cho số đo, chưa nói giá; bấm vào mẫu để xem thông số và hỏi giá. */
function Shelf({ products, first = false, flip = false, className }: { products: Product[]; first?: boolean; flip?: boolean; className?: string }) {
  const lead = products.length >= 5;
  return (
    <ul className={cn("grid grid-cols-2 gap-3 lg:gap-4", lead ? "md:grid-cols-4" : EVEN[products.length], className)}>
      {products.map((product, index) => {
        const [image] = product.images;
        const big = lead && index === 0;
        const text = TEXT[big ? "big" : products.length <= 2 ? "wide" : "small"];
        return image ? (
          <li key={product.sku} className={cn(!first && "m-reveal", big && "col-span-2 row-span-2", big && flip && "md:col-start-3 md:row-start-1")}>
            <Link
              href={`/san-pham/${product.slug}`}
              transitionTypes={FORWARD}
              className="m-lift flex h-full flex-col overflow-hidden rounded-card border border-line bg-ground text-ink hover:border-ink"
            >
              <Photo src={image.src} alt="" ratio="1/1" sizes={big ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"} priority={first && index === 0} className="m-zoom grow" />
              <span className={cn("flex flex-col", text.box)}>
                <span className={text.name}>{product.name}</span>
                <span className={cn("font-display text-balance", text.spec)}>{product.mainSpec}</span>
                <span className={cn("text-ink-muted", text.code)}>Mã {product.sku}</span>
              </span>
            </Link>
          </li>
        ) : null;
      })}
    </ul>
  );
}
