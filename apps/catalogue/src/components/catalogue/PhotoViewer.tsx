"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";

interface Props {
  images: { src: string; alt: string }[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/**
 * Ảnh phóng kín màn hình bằng <dialog> gốc: Esc đóng, focus tự về nút mở, chụm hai ngón để phóng thêm như mọi trang.
 * Chỉ dựng khi khách mở, nên ảnh cỡ lớn không tải trước. Ảnh xoay vòng: khoá nút ở ảnh cuối thì focus rơi khỏi hộp,
 * phím mũi tên và Esc ngừng chạy.
 */
export function PhotoViewer({ images, index, onIndex, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = images[index];
  const many = images.length > 1;
  const turn = (step: number) => onIndex((index + step + images.length) % images.length);

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "ArrowRight") turn(1);
      if (event.key === "ArrowLeft") turn(-1);
    };
    node.addEventListener("keydown", onKey);
    return () => node.removeEventListener("keydown", onKey);
  });

  if (!image) return null;
  return (
    <dialog ref={dialog} aria-label="Ảnh lớn" onClose={onClose} className="m-0 size-full max-h-none max-w-none bg-ground p-0 text-ink">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-2">
          <p aria-live="polite" className="text-small font-semibold">
            {image.alt}
            {many ? ` (ảnh ${index + 1} trên ${images.length})` : ""}
          </p>
          <button type="button" onClick={() => dialog.current?.close()} className="flex min-h-11 shrink-0 items-center gap-2 px-2 text-small font-bold">
            <X size={20} strokeWidth={2} aria-hidden />
            Đóng ảnh
          </button>
        </div>
        <div className="relative min-h-0 grow bg-photo">
          <Image key={image.src} src={image.src} alt={image.alt} fill sizes="100vw" className="object-contain" />
        </div>
        {many ? (
          <div className="grid grid-cols-2 gap-3 border-t border-line p-3">
            <Button variant="outline" size="md" onClick={() => turn(-1)}>
              Xem ảnh trước
            </Button>
            <Button variant="outline" size="md" onClick={() => turn(1)}>
              Xem ảnh sau
            </Button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
