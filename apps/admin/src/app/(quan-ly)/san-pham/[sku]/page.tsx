import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteProduct } from "@/actions/products";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductImages } from "@/components/admin/ProductImages";
import { Button } from "@/components/ui/Button";
import { DangerZone } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { Alert } from "@/components/ui/Status";
import { noticeFrom } from "@/lib/admin/notice";
import { hasMeasure } from "@/lib/admin/quy-cach";
import { loadCategories, loadProducts } from "@/lib/admin/repo";
import { knownFinishes, knownMaterials } from "@/lib/admin/standards";
import { publicUrl } from "@/lib/brand";
import { salesEnabled } from "@/lib/server/sales/customers";
import { skuInUse } from "@/lib/server/sales/stock-moves";

type Props = { params: Promise<{ sku: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Sửa ${(await params).sku}` };
}

export default async function EditProduct({ params, searchParams }: Props) {
  const { sku } = await params;
  const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
  const product = products.find((p) => p.sku === decodeURIComponent(sku));
  if (!product) notFound();
  const used = salesEnabled() && (await skuInUse(product.sku));
  return (
    <>
      <PageHead title={product.name} back={{ href: "/san-pham", label: "Sản phẩm" }} meta={product.sku} notice={await noticeFrom(searchParams)}>
        {product.images.length && product.showOnWeb ? (
          <Button variant="secondary" icon="external-link" asChild>
            <a href={publicUrl(`/san-pham/${product.slug}`)}>Xem trên trang khách</a>
          </Button>
        ) : null}
      </PageHead>
      {hasMeasure(product.specs) ? null : <Alert tone="warning">Hàng thêm nhanh lúc bán, đang ẩn khỏi trang web. Muốn đưa lên web: điền kích thước hoặc độ dày, thêm ảnh, rồi bật Hiện trên trang web.</Alert>}
      <ProductForm product={product} categories={categories} materials={knownMaterials(products)} finishes={knownFinishes(products)} />
      <ProductImages product={product} />
      {used ? (
        <DangerZone id="xoa-sp" title="Xoá sản phẩm" note="Mẫu này đã có đơn hoặc phát sinh kho nên không xoá được. Muốn ngừng bán thì tắt Hiện trên trang web." />
      ) : (
        <DangerZone id="xoa-sp" title="Xoá sản phẩm" note={`Xoá cả ${product.images.length} file ảnh của sản phẩm. Không hoàn tác được.`}>
          <form action={deleteProduct}>
            <input type="hidden" name="sku" value={product.sku} />
            <ConfirmButton question={`Xoá ${product.sku} ${product.name}? Không hoàn tác được.`}>Xoá sản phẩm</ConfirmButton>
          </form>
        </DangerZone>
      )}
    </>
  );
}
