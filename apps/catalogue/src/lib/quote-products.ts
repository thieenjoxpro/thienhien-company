import { getProducts } from "@/lib/catalog";
import { shownPrice } from "@/lib/price";
import type { QuoteProduct } from "@/lib/quote-ui";

/** Bản gọn của mọi mẫu cho bảng hỏi giá (trang /hoi-gia và popup). */
export async function getQuoteProducts(): Promise<QuoteProduct[]> {
  return (await getProducts()).map((product) => ({
    sku: product.sku,
    slug: product.slug,
    name: product.name,
    spec: product.mainSpec,
    unit: product.unit,
    price: shownPrice(product),
    image: product.images[0]?.src ?? null,
  }));
}
