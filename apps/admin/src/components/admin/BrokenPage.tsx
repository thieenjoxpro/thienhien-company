"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

/** Trang hỏng vì mất mạng hay lỗi máy chủ: nói phải làm gì tiếp, nhất là khi vừa bấm lưu. Dùng ở các file error.tsx. */
export function BrokenPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Card className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="text-title">Trang này chưa mở được</h1>
      <div className="flex flex-col gap-2">
        <p>Kiểm tra mạng rồi bấm Tải lại trang.</p>
        <p>Nếu vừa bấm lưu hay huỷ, xem lại danh sách đã có chưa rồi hãy làm lại.</p>
      </div>
      <div className="action-row">
        <Button variant="primary" size="lg" onClick={retry}>
          Tải lại trang
        </Button>
        <Button variant="secondary" size="lg" asChild>
          <Link href="/">Về trang chủ</Link>
        </Button>
      </div>
    </Card>
  );
}
