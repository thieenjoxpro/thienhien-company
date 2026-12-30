"use client";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/**
 * Nội dung trang hỏng giữa chừng (mất mạng, máy chủ lỗi). Header và chân trang vẫn còn, kèm link gọi và Zalo, nên ở
 * đây chỉ cần nút tải lại. Mã này nằm trong JS lượt đầu của mọi trang: chỉ dùng thành phần header đã tải sẵn.
 */
export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Container className="py-10 lg:py-14">
      <h1 className="mb-4 font-display text-h1 uppercase">Trang này chưa mở được</h1>
      <p className="mb-8 max-w-prose">Kiểm tra mạng rồi tải lại trang. Danh sách hỏi giá đã chọn vẫn còn trên máy.</p>
      <Button variant="dark" onClick={retry}>
        Tải lại trang
      </Button>
    </Container>
  );
}
