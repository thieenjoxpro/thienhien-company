import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CustomerForm } from "@/components/sales/CustomerForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { PageHead } from "@/components/ui/PageHead";
import { requireAdmin } from "@/lib/admin/guard";
import { todayVN } from "@/lib/sales/dates";
import { areasOf } from "@/lib/sales/search";
import { listCustomers, salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Sửa thông tin khách" };

type Props = { params: Promise<{ id: string }> };

export default async function EditCustomerPage({ params }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const id = Number((await params).id);
  const everyone = await listCustomers();
  const customer = everyone.find((c) => c.id === id);
  if (!customer || customer.walkIn) notFound(); // khách vãng lai dùng chung, không có hồ sơ để sửa
  return (
    <>
      <PageHead title="Sửa thông tin khách" back={{ href: `/khach-hang/${id}`, label: customer.name }} />
      <CustomerForm customer={customer} areas={areasOf(everyone)} today={todayVN()} />
    </>
  );
}
