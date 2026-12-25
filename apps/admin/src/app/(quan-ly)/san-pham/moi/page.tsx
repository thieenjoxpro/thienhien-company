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
      <PageHead title="Thêm sản phẩm" back={{ href: "/san-pham", label: "Sản phẩm" }} meta="Lưu xong mới thêm được ảnh. Sản phẩm chưa có ảnh thì chưa hiện trên site." />
      <ProductForm product={null} categories={categories} materials={knownMaterials(products)} finishes={knownFinishes(products)} />
    </>
  );
}
