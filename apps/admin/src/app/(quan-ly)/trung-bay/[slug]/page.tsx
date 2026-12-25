import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteShowcase } from "@/actions/showcase";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ShowcaseForm } from "@/components/admin/ShowcaseForm";
import { DangerZone } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { pickProducts } from "@/lib/admin/pick-products";
import { loadProducts, loadShowcase } from "@/lib/admin/repo";

export const metadata: Metadata = { title: "Sửa bộ trưng bày" };

export default async function EditShowcase({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [sets, products] = await Promise.all([loadShowcase(), loadProducts()]);
  const set = sets.find((s) => s.slug === slug);
  if (!set) notFound();
  return (
    <>
      <PageHead title={set.title} back={{ href: "/trung-bay", label: "Trưng bày" }} />
      <ShowcaseForm set={set} products={pickProducts(products)} />
      <DangerZone id="xoa-bo" title="Xoá bộ trưng bày" note="Chỉ bỏ bộ này khỏi trang trưng bày; sản phẩm trong bộ vẫn còn.">
        <form action={deleteShowcase}>
          <input type="hidden" name="slug" value={set.slug} />
          <ConfirmButton question={`Xoá bộ ${set.title}?`}>Xoá bộ này</ConfirmButton>
        </form>
      </DangerZone>
    </>
  );
}
