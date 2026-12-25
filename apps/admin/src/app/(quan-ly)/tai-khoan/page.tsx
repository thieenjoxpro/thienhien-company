import type { Metadata } from "next";
import Link from "next/link";
import { noticeFrom } from "@/components/admin/Notice";
import { PageHead } from "@/components/crm/PageHead";
import { NewUserForm } from "@/components/crm/UserForms";
import { SalesOff } from "@/components/sales/SalesOff";
import { requireAdmin } from "@/lib/admin/guard";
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
    <div className="flex flex-col gap-10 text-sale">
      <div className="flex flex-col gap-3">
        <PageHead title="Tài khoản" notice={await noticeFrom(searchParams)} />
        <p className="max-w-prose">Mỗi người một tài khoản để đơn hàng và nhật ký ghi đúng tên. Các tài khoản có quyền như nhau.</p>
      </div>
      <ul aria-label="Danh sách tài khoản" className="flex flex-col border-t border-line">
        {users.map((u) => (
          <li key={u.id} className="border-b border-line">
            <Link href={`/tai-khoan/${u.id}`} className="flex min-h-16 flex-col gap-1 py-3 hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span className="font-semibold">
                {u.username}
                {u.username === me ? " (bạn)" : ""}
              </span>
              <span className={u.disabledAt ? "text-danger" : "text-ink-soft"}>{u.disabledAt ? `Đã tắt ngày ${dateVN(u.disabledAt)}` : `Tạo ngày ${dateVN(u.createdAt)}`}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="them-nguoi" className="border-t border-line pt-8">
        <h2 id="them-nguoi" className="mb-6 text-h3">
          Thêm người dùng
        </h2>
        <NewUserForm />
      </section>
    </div>
  );
}
