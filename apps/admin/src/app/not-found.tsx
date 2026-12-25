import Link from "next/link";
import { PlainPage } from "@/components/admin/PlainPage";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <PlainPage title="Không có trang này">
      <p>Đường dẫn sai, hoặc mục này đã bị xoá.</p>
      <Button variant="primary" size="lg" asChild>
        <Link href="/">Về trang quản lý</Link>
      </Button>
    </PlainPage>
  );
}
