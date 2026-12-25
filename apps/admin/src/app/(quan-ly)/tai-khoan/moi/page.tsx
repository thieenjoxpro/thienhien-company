import type { Metadata } from "next";
import { NewUserForm } from "@/components/crm/UserForms";
import { SalesOff } from "@/components/sales/SalesOff";
import { PageHead } from "@/components/ui/PageHead";
import { requireAdmin } from "@/lib/admin/guard";
import { salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Thêm người dùng" };

export default async function NewUserPage() {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền
  if (!salesEnabled()) return <SalesOff />;
  return (
    <>
      <PageHead title="Thêm người dùng" back={{ href: "/tai-khoan", label: "Tài khoản" }} />
      <NewUserForm />
    </>
  );
}
