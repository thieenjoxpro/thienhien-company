"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabPanel {
  slug: string;
  label: string;
  /** Lưới thẻ của nhóm, dựng sẵn ở server. */
  content: ReactNode;
}

/**
 * Nút chọn nhóm hàng cho khối "Mẫu đang có tại xưởng". Thẻ của mọi nhóm đã render ở server,
 * ở đây chỉ ẩn hiện, nên đổi tab không tải gì thêm và tắt JS vẫn thấy nhóm đầu.
 * Dưới 768px hàng nút cuộn ngang tràn ra sát hai mép màn hình: nút bị cắt ở mép là dấu còn nhóm nữa.
 * Từ 768px nhiều nhóm quá một hàng thì xuống dòng.
 */
export function ProductTabs({ panels }: { panels: TabPanel[] }) {
  const [active, setActive] = useState(panels[0]?.slug);
  return (
    <>
      <div className="mb-3 flex gap-2 py-1 md:flex-wrap max-md:-mx-4 max-md:scroll-px-4 max-md:overflow-x-auto max-md:px-4">
        {panels.map((panel) => (
          <button
            key={panel.slug}
            type="button"
            aria-pressed={panel.slug === active}
            aria-controls={`tab-${panel.slug}`}
            onClick={(event) => {
              setActive(panel.slug);
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
            className={cn(
              "flex h-11 shrink-0 items-center rounded-btn border-2 border-ink px-4 text-small font-semibold whitespace-nowrap",
              panel.slug === active ? "bg-ink text-on-ink" : "bg-ground text-ink hover:bg-surface",
            )}
          >
            {panel.label}
          </button>
        ))}
      </div>
      {panels.map((panel) => (
        <div key={panel.slug} id={`tab-${panel.slug}`} hidden={panel.slug !== active}>
          {panel.content}
        </div>
      ))}
    </>
  );
}
