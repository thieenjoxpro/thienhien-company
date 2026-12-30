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
  const fresh = (await searchParams)["hang-moi"] !== undefined;
  const bare = !product.images.length;
  // Còn thiếu mỗi ảnh là khách thấy, hoặc vừa thêm hàng: khối Ảnh đứng trước. Hàng thêm nhanh lúc bán thì điền quy cách trước.
  const photosFirst = bare && (fresh || product.showOnWeb);
  const photos = <ProductImages product={product} />;
  return (
    <>
      <PageHead
        title={product.name}
        back={{ href: "/san-pham", label: "Sản phẩm" }}
        meta={product.sku}
        notice={fresh ? (bare && product.showOnWeb ? "Đã lưu. Thêm ảnh ngay bên dưới thì khách mới thấy mẫu này trên trang khách." : "Đã lưu.") : await noticeFrom(searchParams)}
      >
        {!bare && product.showOnWeb ? (
          <Button variant="secondary" icon="external-link" asChild>
            <a href={publicUrl(`/san-pham/${product.slug}`)}>Xem trên trang khách</a>
          </Button>
        ) : null}
      </PageHead>
      {hasMeasure(product.specs) ? null : <Alert tone="warning">Hàng thêm nhanh lúc bán, đang ẩn khỏi trang khách. Muốn đưa lên: điền kích thước hoặc độ dày, thêm ảnh, rồi bật Hiện trên trang khách.</Alert>}
      {photosFirst ? photos : null}
      <ProductForm product={product} categories={categories} materials={knownMaterials(products)} finishes={knownFinishes(products)} />
      {photosFirst ? null : photos}
      {used ? (
        <DangerZone id="xoa-sp" title="Xoá sản phẩm" note="Mặt hàng này đã bán hoặc đã nhập kho nên không xoá được. Muốn ngừng bán thì tắt Hiện trên trang khách." />
      ) : (
        <DangerZone id="xoa-sp" title="Xoá sản phẩm" note={`Xoá cả thông tin và ${product.images.length} ảnh của sản phẩm. Xoá rồi không lấy lại được.`}>
          <form action={deleteProduct}>
            <input type="hidden" name="sku" value={product.sku} />
            <ConfirmButton question={`Xoá ${product.sku} ${product.name}? Xoá rồi không lấy lại được.`}>Xoá sản phẩm</ConfirmButton>
          </form>
        </DangerZone>
      )}
    </>
  );
}
