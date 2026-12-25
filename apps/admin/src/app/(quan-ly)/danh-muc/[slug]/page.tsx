import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { PageHead } from "@/components/ui/PageHead";
import { noticeFrom } from "@/lib/admin/notice";
import { loadCategories } from "@/lib/admin/repo";

export const metadata: Metadata = { title: "Sửa danh mục" };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EditCategory({ params, searchParams }: Props) {
  const { slug } = await params;
  const categories = await loadCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return (
    <>
      <PageHead title={category.name} back={{ href: "/danh-muc", label: "Danh mục" }} notice={await noticeFrom(searchParams)} />
      <CategoryForm category={category} categories={categories} />
    </>
  );
}
