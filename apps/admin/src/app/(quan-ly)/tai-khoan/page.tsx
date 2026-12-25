import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Chip } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { noticeFrom } from "@/lib/admin/notice";
import { dateVN } from "@/lib/sales/dates";
import { salesEnabled } from "@/lib/server/sales/customers";
import { currentUser } from "@/lib/server/sales/user";
import { listUsers } from "@/lib/server/users";

export const metadata: Metadata = { title: "Tài khoản" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AccountsPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const [users, me] = await Promise.all([listUsers(), currentUser()]);
  return (
    <>
      <PageHead title="Tài khoản" meta="Mỗi người một tài khoản để đơn hàng và nhật ký ghi đúng tên. Các tài khoản có quyền như nhau." notice={await noticeFrom(searchParams)}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/tai-khoan/moi">Thêm người dùng</Link>
        </Button>
      </PageHead>
      <List label="Danh sách tài khoản" head={["Tên đăng nhập", "Tình trạng"]}>
        {users.map((u) => (
          <Row key={u.id} href={`/tai-khoan/${u.id}`} title={`${u.username}${u.username === me ? " (bạn)" : ""}`} meta={`Tạo ngày ${dateVN(u.createdAt)}`}>
            <Cell>{u.disabledAt ? <Chip tone="idle">Đã tắt ngày {dateVN(u.disabledAt)}</Chip> : <Chip tone="success">Đang dùng</Chip>}</Cell>
          </Row>
        ))}
      </List>
    </>
  );
}
