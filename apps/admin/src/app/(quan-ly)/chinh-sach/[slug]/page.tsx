import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deletePolicy } from "@/actions/content";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PolicyForm } from "@/components/admin/PolicyForm";
import { DangerZone } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { noticeFrom } from "@/lib/admin/notice";
import { loadPolicies } from "@/lib/admin/repo";
import { dateVN } from "@/lib/sales/dates";

export const metadata: Metadata = { title: "Sửa chính sách" };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EditPolicy({ params, searchParams }: Props) {
  const { slug } = await params;
  const policy = (await loadPolicies()).find((p) => p.slug === slug);
  if (!policy) notFound();
  return (
    <>
      <PageHead title={policy.title} back={{ href: "/chinh-sach", label: "Chính sách" }} meta={`Sửa ngày ${dateVN(policy.updatedAt)}`} notice={await noticeFrom(searchParams)} />
      <PolicyForm policy={policy} />
      <DangerZone id="xoa-cs" title="Xoá chính sách" note="Khách không xem được bài này nữa, link ở cuối trang khách cũng mất. Xoá rồi không lấy lại được.">
        <form action={deletePolicy}>
          <input type="hidden" name="slug" value={policy.slug} />
          <ConfirmButton question={`Xoá chính sách ${policy.title}?`}>Xoá chính sách</ConfirmButton>
        </form>
      </DangerZone>
    </>
  );
}
