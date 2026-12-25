import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PasswordForm, ToggleUserForm } from "@/components/crm/UserForms";
import { DangerZone, Section } from "@/components/ui/Card";
import { PageHead } from "@/components/ui/PageHead";
import { Chip } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { noticeFrom } from "@/lib/admin/notice";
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
  const off = account.disabledAt !== null;
  return (
    <>
      <PageHead
        title={account.username}
        back={{ href: "/tai-khoan", label: "Tài khoản" }}
        chip={off ? <Chip tone="idle">Đã tắt</Chip> : <Chip tone="success">Đang dùng</Chip>}
        notice={await noticeFrom(searchParams)}
      />
      <Section
        id="doi-mat-khau"
        title="Đổi mật khẩu"
        note={mine ? "Đổi xong thì các máy khác đang dùng tài khoản này phải đăng nhập lại, máy này thì không." : "Đổi xong thì mọi máy đang dùng tài khoản này phải đăng nhập lại."}
        card
      >
        <PasswordForm id={account.id} />
      </Section>
      {mine ? null : (
        <DangerZone
          id="tat-tai-khoan"
          title={off ? "Tài khoản đang tắt" : "Người này không còn dùng nữa"}
          note={off ? "Bật lại thì đăng nhập được bằng mật khẩu cũ." : "Tắt thì người này bị đăng xuất ngay. Đơn và nhật ký cũ vẫn còn tên."}
        >
          <ToggleUserForm id={account.id} disabled={off} />
        </DangerZone>
      )}
    </>
  );
}
