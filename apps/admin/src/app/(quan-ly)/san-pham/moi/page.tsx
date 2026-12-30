import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHead } from "@/components/ui/PageHead";
import { loadCategories, loadProducts } from "@/lib/admin/repo";
import { knownFinishes, knownMaterials } from "@/lib/admin/standards";

export const metadata: Metadata = { title: "Thêm sản phẩm" };

export default async function NewProduct() {
  const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
  return (
    <>
      <PageHead title="Thêm sản phẩm" back={{ href: "/san-pham", label: "Sản phẩm" }} meta="Lưu xong thì thêm ảnh. Chưa có ảnh thì khách chưa thấy mẫu này." />
      <ProductForm product={null} categories={categories} materials={knownMaterials(products)} finishes={knownFinishes(products)} />
    </>
  );
}
