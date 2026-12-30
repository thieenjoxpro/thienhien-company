"use client";

import { MessageCircle } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { buildQuoteMessage, type QuoteLine } from "@/lib/quote-message";
import { site } from "@/lib/site.config";

export interface QuoteContact {
  /** Link zalo.me của số chính; null thì không có nút gửi Zalo. */
  zalo: string | null;
  tel: string | null;
  phone: string | null;
}

/** Phần gửi của danh sách hỏi giá: ghi chú, xem trước tin nhắn, nút copy danh sách rồi mở Zalo, gọi xưởng. */
export function QuoteSend({ lines, contact }: { lines: QuoteLine[]; contact: QuoteContact }) {
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const manual = useRef<HTMLTextAreaElement>(null);
  const message = buildQuoteMessage(site.name, lines, note);
  const send = () => {
    // Copy bắt đầu trước khi mở tab Zalo (trang còn focus), mở tab ngay trong cú bấm để không bị chặn popup
    // Trình duyệt không có clipboard (http, vài app nhắn tin) thì coi như copy hỏng, không im lặng
    (navigator.clipboard?.writeText(message) ?? Promise.reject(new Error("Không có clipboard")))
      .then(() => {
        setCopied(message);
        setFailed(false);
      })
      .catch(() => {
        setFailed(true);
        requestAnimationFrame(() => manual.current?.select());
      });
    if (contact.zalo) window.open(contact.zalo, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-col gap-4">
      <Input label="Ghi chú thêm (không bắt buộc)" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: giao Bình Chánh" />
      <details className="rounded-btn border border-line bg-ground">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 text-small font-semibold">Xem tin nhắn sẽ gửi</summary>
        <p className="px-4 pb-4 text-small whitespace-pre-wrap text-ink-soft">{message}</p>
      </details>
      <div role="status">
        {/* Sửa số lượng hay ghi chú sau khi copy thì bản trong máy đã cũ: cất câu "Đã copy" đi */}
        {!failed && copied === message ? (
          <p className="rounded-btn border border-success bg-ground px-4 py-3 text-small">
            Đã copy danh sách. Trong Zalo, <span className="lg:pointer-fine:hidden">bấm giữ vào ô nhập tin nhắn, chọn Dán, rồi bấm gửi.</span>
            <span className="hidden lg:pointer-fine:inline">bấm vào ô nhập tin nhắn, bấm Ctrl V, rồi bấm gửi.</span>
            {contact.zalo ? (
              <>
                {" "}
                Zalo chưa mở?{" "}
                <a href={contact.zalo} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold text-link underline">
                  Mở Zalo {contact.phone}
                </a>
              </>
            ) : null}
          </p>
        ) : null}
        {failed ? (
          <>
            <p className="mb-2 text-small">Máy không cho copy tự động. Chọn cả đoạn dưới đây, bấm Sao chép, rồi dán vào ô nhập tin nhắn trong Zalo.</p>
            <textarea ref={manual} readOnly aria-label="Tin nhắn hỏi giá" value={message} rows={message.split("\n").length + 1} className="w-full rounded-btn border border-ink-muted bg-ground p-4 text-base" />
          </>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-3">
        {contact.zalo ? (
          <Button variant="zalo" onClick={send} className="grow">
            <MessageCircle size={20} strokeWidth={2} aria-hidden />
            Copy danh sách, mở Zalo
          </Button>
        ) : null}
        {contact.tel ? (
          <Button asChild variant="outline" className="grow">
            <a href={contact.tel}>Gọi {contact.phone}</a>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
