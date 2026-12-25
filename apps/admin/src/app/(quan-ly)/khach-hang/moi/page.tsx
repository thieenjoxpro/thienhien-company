import type { Metadata } from "next";
import { CustomerForm } from "@/components/sales/CustomerForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { PageHead } from "@/components/ui/PageHead";
import { requireAdmin } from "@/lib/admin/guard";
import { todayVN } from "@/lib/sales/dates";
import { areasOf } from "@/lib/sales/search";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Thêm khách mới" };

export default async function NewCustomerPage() {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  return (
    <>
      <PageHead title="Thêm khách mới" back={{ href: "/khach-hang", label: "Khách hàng" }} />
      <CustomerForm areas={areasOf(await listCustomers())} today={todayVN()} />
    </>
  );
}
