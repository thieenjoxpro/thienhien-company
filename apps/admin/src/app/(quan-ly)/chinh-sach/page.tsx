import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { noticeFrom } from "@/lib/admin/notice";
import { loadPolicies } from "@/lib/admin/repo";
import { dateVN } from "@/lib/sales/dates";

export const metadata: Metadata = { title: "Chính sách" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminPolicies({ searchParams }: Props) {
  const policies = await loadPolicies();
  return (
    <>
      <PageHead title="Chính sách" notice={await noticeFrom(searchParams)}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/chinh-sach/moi">Thêm chính sách</Link>
        </Button>
      </PageHead>
      {policies.length ? (
        <List>
          {policies.map((p) => (
            <Row key={p.slug} icon="scroll-text" href={`/chinh-sach/${p.slug}`} title={p.title} meta={`Sửa ngày ${dateVN(p.updatedAt)}`} />
          ))}
        </List>
      ) : (
        <Empty icon="scroll-text">Chưa có chính sách nào. Thêm bài thì cuối trang khách mới có cột Chính sách.</Empty>
      )}
    </>
  );
}
