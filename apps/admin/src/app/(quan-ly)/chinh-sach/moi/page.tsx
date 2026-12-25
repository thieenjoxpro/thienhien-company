import type { Metadata } from "next";
import { PolicyForm } from "@/components/admin/PolicyForm";
import { PageHead } from "@/components/ui/PageHead";

export const metadata: Metadata = { title: "Thêm chính sách" };

export default function NewPolicy() {
  return (
    <>
      <PageHead title="Thêm chính sách" back={{ href: "/chinh-sach", label: "Chính sách" }} />
      <PolicyForm policy={null} />
    </>
  );
}
