import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { noticeFrom } from "@/components/admin/Notice";
import { PageHead } from "@/components/crm/PageHead";
import { PasswordForm, ToggleUserForm } from "@/components/crm/UserForms";
import { requireAdmin } from "@/lib/admin/guard";
import { salesEnabled } from "@/lib/server/sales/customers";
import { currentUser } from "@/lib/server/sales/user";
import { listUsers } from "@/lib/server/users";

export const metadata: Metadata = { title: "Tài khoản" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AccountPage({ params, searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  const { id } = await params;
  const account = salesEnabled() ? (await listUsers()).find((u) => String(u.id) === id) : undefined;
  if (!account) notFound();
  const mine = account.username === (await currentUser());
  return (
    <div className="flex flex-col gap-10 text-sale">
      <div>
        <Link href="/tai-khoan" className="flex min-h-11 items-center text-ink-soft underline underline-offset-4">
          Tài khoản
        </Link>
        <PageHead title={account.username} notice={await noticeFrom(searchParams)} />
      </div>
      <section aria-labelledby="doi-mat-khau">
        <h2 id="doi-mat-khau" className="mb-2 text-h3">
          Mật khẩu
        </h2>
        <p className="mb-6 max-w-prose text-ink-soft">{mine ? "Đổi xong thì các máy khác đang dùng tài khoản này phải đăng nhập lại, máy này thì không." : "Đổi xong thì mọi máy đang dùng tài khoản này phải đăng nhập lại."}</p>
        <PasswordForm id={account.id} />
      </section>
      {mine ? null : (
        <section aria-labelledby="tat-tai-khoan" className="border-t border-line pt-8">
          <h2 id="tat-tai-khoan" className="mb-2 text-h3">
            {account.disabledAt ? "Tài khoản đang tắt" : "Người này không còn dùng nữa"}
          </h2>
          <p className="mb-4 max-w-prose text-ink-soft">{account.disabledAt ? "Bật lại thì đăng nhập được bằng mật khẩu cũ." : "Tắt thì người này bị đăng xuất ngay. Đơn và nhật ký cũ vẫn còn tên."}</p>
          <ToggleUserForm id={account.id} disabled={account.disabledAt !== null} />
        </section>
      )}
    </div>
  );
}
