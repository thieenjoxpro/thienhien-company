import Link from "next/link";
import { Container } from "catalogue/ui/Container";

export default function NotFound() {
  return (
    <main id="noi-dung">
      <Container className="py-16">
        <h1 className="mb-4 text-h2">Không có trang này</h1>
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Về trang quản lý
        </Link>
      </Container>
    </main>
  );
}
