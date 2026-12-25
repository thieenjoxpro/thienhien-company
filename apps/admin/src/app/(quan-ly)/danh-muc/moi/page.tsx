import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { PageHead } from "@/components/ui/PageHead";
import { loadCategories } from "@/lib/admin/repo";

export const metadata: Metadata = { title: "Thêm danh mục" };

export default async function NewCategory() {
  return (
    <>
      <PageHead title="Thêm danh mục" back={{ href: "/danh-muc", label: "Danh mục" }} />
      <CategoryForm category={null} categories={await loadCategories()} />
    </>
  );
}
