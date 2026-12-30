"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Status";

interface Props {
  orderId: number;
  customerId: number;
  fileName: string;
}

type Status = { tone: "info" | "error"; text: string } | null;

/** In phiếu, gửi ảnh phiếu qua Zalo (chia sẻ file nếu máy hỗ trợ, không thì tải ảnh về), tải PDF. */
export function ReceiptActions({ orderId, customerId, fileName }: Props) {
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  const sendZalo = async () => {
    setBusy(true);
    setStatus({ tone: "info", text: "Đang làm ảnh phiếu" });
    try {
      const response = await fetch(`/api/orders/${orderId}/receipt.png`);
      if (!response.ok) throw new Error(await response.text());
      const blob = await response.blob();
      const file = new File([blob], `${fileName}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Phiếu bán hàng" });
          setStatus(null);
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") throw error;
          // máy không cho chia sẻ (hết lượt chạm sau khi tải ảnh, hay gặp trên iPhone): tải ảnh về như máy tính
        }
      }
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
      link.click();
      URL.revokeObjectURL(url);
      setStatus({ tone: "info", text: "Ảnh đã lưu, mở Zalo và gửi ảnh này cho khách." });
    } catch (error) {
      // người dùng tự đóng bảng chia sẻ thì không báo lỗi
      if (error instanceof DOMException && error.name === "AbortError") setStatus(null);
      else setStatus({ tone: "error", text: "Chưa làm được ảnh phiếu. Bấm In phiếu hoặc thử lại." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="action-row xl:flex-col max-sm:*:px-3">
        <Button variant="primary" size="lg" icon="printer" onClick={() => window.print()} className="max-sm:min-w-full">
          In phiếu
        </Button>
        <Button variant="zalo" size="lg" onClick={sendZalo} disabled={busy}>
          Gửi Zalo
        </Button>
        <Button variant="secondary" size="lg" icon="download" asChild>
          <a href={`/api/orders/${orderId}/receipt.pdf?tai=1`} download={`${fileName}.pdf`}>
            Tải PDF
          </a>
        </Button>
      </div>
      {status ? (
        <Alert tone={status.tone === "error" ? "danger" : "booked"} role={status.tone === "error" ? "alert" : "status"}>
          {status.text}
        </Alert>
      ) : null}
      <div className="action-row border-t border-line pt-4 xl:flex-col max-sm:*:px-3">
        <Button variant="secondary" asChild>
          <Link href="/ban-hang">Bán đơn mới</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href={`/ban-hang?tu=${orderId}`}>Tạo lại từ đơn này</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href={`/khach-hang/${customerId}`}>Xem sổ nợ của khách</Link>
        </Button>
      </div>
    </Card>
  );
}
