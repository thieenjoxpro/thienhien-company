import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { getCategoryTree } from "@/lib/catalog";
import { PageTitle } from "@/components/ui/PageTitle";

// 404 (mục 5.6): ô tìm (form GET tới /san-pham) và các nhóm hàng đang có.
export async function NotFoundContent() {
  const groups = await getCategoryTree();
  return (
    <Section>
      <PageTitle>Không có trang này</PageTitle>
      <p className="mb-6 max-w-prose">Link đã cũ hoặc gõ sai địa chỉ. Tìm lại mẫu theo mã, hoặc mở một nhóm hàng.</p>
      <form action="/san-pham" className="mb-8 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
        <div className="grow">
          <label htmlFor="tim-404" className="mb-2 block text-label">
            Tìm theo mã hoặc tên
          </label>
          <input id="tim-404" name="q" type="search" className="h-12 w-full rounded-btn border border-ink-muted bg-surface px-4" />
        </div>
        <Button variant="dark" size="md" type="submit">
          Xem mẫu khớp
        </Button>
      </form>
      {groups.length ? (
        <ul className="flex flex-wrap gap-3">
          {groups.map((group) => (
            <li key={group.slug}>
              <Link href={`/danh-muc/${group.slug}`} className="flex h-12 items-center rounded-btn border-2 border-line-strong px-4 text-small font-semibold hover:border-ink">
                {group.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}
