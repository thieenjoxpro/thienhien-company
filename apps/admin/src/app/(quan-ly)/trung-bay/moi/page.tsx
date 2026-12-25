import type { Metadata } from "next";
import { ShowcaseForm } from "@/components/admin/ShowcaseForm";
import { PageHead } from "@/components/ui/PageHead";
import { pickProducts } from "@/lib/admin/pick-products";
import { loadProducts } from "@/lib/admin/repo";

export const metadata: Metadata = { title: "Thêm bộ trưng bày" };

export default async function NewShowcase() {
  return (
    <>
      <PageHead title="Thêm bộ trưng bày" back={{ href: "/trung-bay", label: "Trưng bày" }} />
      <ShowcaseForm set={null} products={pickProducts(await loadProducts())} />
    </>
  );
}
