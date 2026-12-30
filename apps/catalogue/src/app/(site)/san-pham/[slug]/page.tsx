import type { Metadata } from "next";
import { PageSlide } from "@/components/layout/PageSlide";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/catalogue/Breadcrumb";
import { ProductGallery } from "@/components/catalogue/ProductGallery";
import { ProductInfo } from "@/components/catalogue/ProductInfo";
import { ProductPager } from "@/components/catalogue/ProductPager";
import { RecentlyViewed } from "@/components/catalogue/RecentlyViewed";
import { RelatedProducts } from "@/components/catalogue/RelatedProducts";
import { JsonLd } from "@/components/seo/JsonLd";
import { SpecTable } from "@/components/catalogue/SpecTable";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCategory, getProduct, getProducts } from "@/lib/catalog";
import { breadcrumbLd, productLd } from "@/lib/seo";
import { shareMeta } from "@/lib/share";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getProducts()).map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  // Ảnh gốc, không qua /_next/image: ở đó bên đọc không nhận webp thì được JPEG, nền trong thành nền đen
  return shareMeta({ title: `${product.name} ${product.sku}`, description: product.summary, path: `/san-pham/${product.slug}`, image: product.images[0] });
}

// Trang chi tiết (design 3): ảnh | thông tin và mua; thông số kỹ thuật; cùng nhóm; mẫu vừa xem.
export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const category = await getCategory(product.categorySlug);
  const group = category?.parentSlug ? await getCategory(category.parentSlug) : category;
  const crumbs = [
    { name: "Trang chủ", href: "/" },
    ...(group ? [{ name: group.name, href: `/danh-muc/${group.slug}` }] : []),
    ...(category && category !== group ? [{ name: category.name, href: `/danh-muc/${category.slug}` }] : []),
    { name: product.name, href: `/san-pham/${product.slug}` },
  ];
  return (
    <>
      <PageSlide>
        <Container>
          <Breadcrumb items={crumbs} />
          <div className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
            <div>
              <ProductGallery sku={product.sku} images={product.images} />
              {group ? <ProductPager product={product} group={group.name} /> : null}
            </div>
            <ProductInfo product={product} category={category} />
          </div>
          <section aria-labelledby="thong-so" className="mt-12 max-w-3xl lg:mt-14">
            <SectionHeading id="thong-so" rule={false} className="mb-4">
              Thông số kỹ thuật
            </SectionHeading>
            <SpecTable sku={product.sku} specs={product.specs} />
          </section>
        </Container>
        {group ? <RelatedProducts product={product} group={group} /> : null}
        <RecentlyViewed current={product} />
        <JsonLd data={breadcrumbLd(crumbs)} />
        <JsonLd data={productLd(product)} />
      </PageSlide>
    </>
  );
}
