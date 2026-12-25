"use client";

import { Printer } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { cn } from "@/lib/cn";

interface Props {
  /** Bảng của từng nhóm, dựng sẵn ở server; ô giá trong đó có class "hidden group-has-checked:block". */
  groups: { slug: string; name: string; content: ReactNode }[];
  /** Site đang hiện giá thì mới có lựa chọn in kèm giá. */
  canPrice: boolean;
}

/** Ảnh chưa tải xong thì in ra ô trống: chờ hết rồi mới mở hộp in. Ảnh hỏng thì bỏ qua, không giữ nút mãi. */
async function printSheet() {
  await Promise.all([...document.querySelectorAll<HTMLImageElement>("main img")].map((img) => img.decode().catch(() => undefined)));
  window.print();
}

/** Chọn in tất cả hay một nhóm, có giá hay không, rồi in hoặc lưu PDF bằng hộp in của trình duyệt. */
export function PrintSheet({ groups, canPrice }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const options = [{ slug: null, name: "Tất cả" }, ...groups];
  return (
    <div className="group">
      <div className="mb-8 flex flex-col gap-3 rounded-card bg-surface p-4 print:hidden">
        <div role="group" aria-label="Nhóm hàng cần in" className="flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option.slug}
              type="button"
              aria-pressed={option.slug === picked}
              onClick={() => setPicked(option.slug)}
              className={cn(
                "flex h-11 items-center rounded-btn border-2 border-ink px-4 text-small font-semibold",
                option.slug === picked ? "bg-ink text-on-ink" : "bg-ground text-ink hover:bg-surface",
              )}
            >
              {option.name}
            </button>
          ))}
        </div>
        {canPrice ? <Checkbox label="In kèm giá lẻ" defaultChecked /> : null}
        <div>
          <Button variant="dark" onClick={() => void printSheet()}>
            <Printer size={18} strokeWidth={2} aria-hidden />
            In bảng mẫu
          </Button>
          <p className="mt-2 text-small text-ink-muted">Muốn có file để gửi Zalo: ở hộp in, chọn máy in là &quot;Lưu dưới dạng PDF&quot;.</p>
        </div>
      </div>
      {groups.map((group) => (
        <div key={group.slug} hidden={picked !== null && picked !== group.slug}>
          {group.content}
        </div>
      ))}
    </div>
  );
}
