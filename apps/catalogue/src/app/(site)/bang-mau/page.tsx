import type { Metadata } from "next";
import { Price } from "@/components/catalogue/Price";
import { PrintSheet } from "@/components/catalogue/PrintSheet";
import { Logo } from "@/components/layout/Logo";
import { Container } from "@/components/ui/Container";
import { PageTitle } from "@/components/ui/PageTitle";
import { Photo } from "@/components/ui/Photo";
import { getCategoryTree, getProductsByCategory } from "@/lib/catalog";
import { shownPrice } from "@/lib/price";
import type { Product } from "@/lib/schema";
import { shareMeta } from "@/lib/share";
import { site } from "@/lib/site.config";

// Cùng nội dung với /san-pham, chỉ để in: không đưa lên máy tìm kiếm
export const metadata: Metadata = {
  ...shareMeta({
    title: "Bảng mẫu để in",
    description: `Mọi mẫu của xưởng ${site.name} trên khổ A4, có ảnh, mã và kích thước. In cả bảng hoặc từng nhóm hàng, lưu PDF để gửi khách.`,
    path: "/bang-mau",
  }),
  robots: { index: false, follow: true },
};

/** Ảnh tải ngay (eager): ảnh lười ở dưới màn hình đầu sẽ in ra ô trống. */
function SheetGroup({ name, products }: { name: string; products: Product[] }) {
  return (
    <section aria-label={name} className="mb-8">
      <h2 className="mb-3 break-after-avoid border-b border-line py-2 font-display text-h3 uppercase">
        {name} ({products.length} mẫu)
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-4 print:gap-2">
        {products.map((product) => (
          <li key={product.sku} className="flex break-inside-avoid flex-col overflow-hidden rounded-card border border-line">
            {product.images[0] ? <Photo src={product.images[0].src} alt={product.images[0].alt} ratio="4/3" sizes="300px" eager /> : null}
            <div className="flex grow flex-col p-2">
              <p className="text-label font-bold">{product.sku}</p>
              <p className="text-small font-semibold">{product.name}</p>
              <p className="text-tag text-ink-muted">{product.mainSpec}</p>
              <div className="mt-auto hidden pt-1 group-has-checked:block">
                <Price price={shownPrice(product)} unit={product.unit} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Bảng mẫu để in hoặc lưu PDF gửi khách: header, footer của trang không in, thay bằng dòng liên hệ của xưởng.
export default async function SheetPage() {
  const tree = await getCategoryTree();
  const groups = await Promise.all(tree.map(async ({ slug, name }) => ({ slug, name, products: await getProductsByCategory(slug) })));
  const contact = [site.phone && `Điện thoại: ${site.phone}`, site.zaloWholesale && `Zalo: ${site.zaloWholesale}`, site.street ?? site.district].filter(Boolean);
  return (
    <Container className="sheet-page pt-8 print:px-1 print:py-0">
      <div className="mb-4 hidden items-center justify-between gap-6 border-b border-line pb-3 print:flex">
        <Logo />
        <ul className="text-end text-label">
          {contact.map((line) => (
            <li key={String(line)}>{line}</li>
          ))}
        </ul>
      </div>
      <PageTitle>Bảng mẫu</PageTitle>
      {groups.length ? (
        <PrintSheet canPrice={site.showPrice} groups={groups.map(({ slug, name, products }) => ({ slug, name, content: <SheetGroup name={name} products={products} /> }))} />
      ) : (
        <p>Catalogue chưa có mẫu nào.</p>
      )}
    </Container>
  );
}
