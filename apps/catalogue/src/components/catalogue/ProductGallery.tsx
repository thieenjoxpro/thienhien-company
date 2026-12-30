"use client";

import { Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState, ViewTransition } from "react";
import { Photo } from "@/components/ui/Photo";
import { cn } from "@/lib/cn";
import { PhotoViewer } from "./PhotoViewer";
import { photoTransition } from "./ProductCard";

/**
 * Ảnh chính 1:1 trong khung viền, bấm vào thì phóng kín màn hình (PhotoViewer), và hàng ảnh nhỏ bấm để đổi (64px, từ 768px là 96px).
 * Ảnh chính mang tên view transition theo mã: bấm thẻ ở lưới thì ảnh thẻ biến thành ảnh này.
 */
export function ProductGallery({ sku, images }: { sku: string; images: { src: string; alt: string }[] }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const current = images[active] ?? images[0];
  if (!current) return null;
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <ViewTransition name={photoTransition(sku)}>
          <Photo
            key={current.src}
            src={current.src}
            alt={current.alt}
            ratio="1/1"
            sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw"
            priority
            className="rounded-card border border-line"
          />
        </ViewTransition>
        {/* Cả ô ảnh là vùng bấm, nhãn nằm ở góc */}
        <button type="button" aria-haspopup="dialog" onClick={() => setZoomed(true)} className="absolute inset-0 flex cursor-zoom-in items-end justify-end p-3">
          <span className="flex h-11 items-center gap-2 rounded-btn border border-line bg-ground px-3 text-small font-semibold">
            <Maximize2 size={16} strokeWidth={2} aria-hidden />
            Phóng to ảnh
          </span>
        </button>
      </div>
      {zoomed ? <PhotoViewer images={images} index={active} onIndex={setActive} onClose={() => setZoomed(false)} /> : null}
      {images.length > 1 ? (
        <ul aria-label="Chọn ảnh" className="flex gap-3">
          {images.map((image, index) => (
            <li key={image.src}>
              <button
                type="button"
                aria-label={`Xem ảnh ${index + 1}`}
                aria-pressed={index === active}
                onClick={() => setActive(index)}
                className={cn("relative block size-16 overflow-hidden rounded-btn border-2 bg-photo md:size-24", index === active ? "border-ink" : "border-line")}
              >
                <Image src={image.src} alt="" fill sizes="96px" className="object-contain" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
