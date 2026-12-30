"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Bản đồ Google của chân trang, chỉ gắn iframe khi khách cuộn tới gần: `loading="lazy"` của Chrome tính "gần"
 * tới vài nghìn px nên trang nào cũng tải bản đồ ngay lúc mở. Chưa gắn thì ô nền giữ đúng chiều cao để trang không nhảy.
 */
export function FooterMap({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near || !box.current) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: "200px" });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [near]);

  return (
    <div ref={box} className="h-48 overflow-hidden rounded-card bg-ink-soft md:h-72 lg:h-80">
      {near ? <iframe src={src} title={title} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="block size-full border-0" /> : null}
    </div>
  );
}
