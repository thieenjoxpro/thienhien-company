"use client";

import { useActionState } from "react";
import { importProducts } from "@/app/admin/_actions/import";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { PlanRow } from "@/lib/admin/import-plan";
import { cn } from "@/lib/cn";

const SHOWN = 200;

const GROUPS: { status: PlanRow["status"]; title: string }[] = [
  { status: "loi", title: "Dòng cần sửa" },
  { status: "moi", title: "Mẫu mới" },
  { status: "sua", title: "Mẫu được sửa" },
];

function Group({ title, rows }: { title: string; rows: PlanRow[] }) {
  if (!rows.length) return null;
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-h3">
        {title} ({rows.length})
      </h2>
      <ul className="border-t border-line">
        {rows.slice(0, SHOWN).map((row) => (
          <li key={row.line} className="border-b border-line py-3">
            <p className="font-semibold">{row.name || "Chưa có tên"}</p>
            <p className="text-ink-soft tabular-nums">
              Dòng {row.line} trong Excel{row.sku ? ` · ${row.sku}` : ""}
            </p>
            {[...row.errors, ...row.details].map((text) => (
              <p key={text} className={cn("tabular-nums", row.errors.length > 0 && "font-semibold text-danger")}>
                {text}
              </p>
            ))}
          </li>
        ))}
      </ul>
      {rows.length > SHOWN ? <p className="mt-3 text-ink-soft">Còn {rows.length - SHOWN} dòng nữa cùng nhóm này.</p> : null}
    </section>
  );
}

/** Bước 1 chọn file để xem trước, bước 2 mới ghi. Còn dòng sai thì chưa có nút nhập. */
export function ImportForm() {
  const [state, action, pending] = useActionState(importProducts, null);
  const plan = state?.ok ? state : null;
  const wrong = plan?.rows.filter((row) => row.status === "loi").length ?? 0;
  const count = plan ? plan.rows.length - wrong : 0;
  return (
    <div className="flex flex-col gap-8">
      <form action={action} className="flex max-w-3xl flex-col gap-4">
        <Input big label="File Excel (.xlsx)" name="file" type="file" accept=".xlsx" error={state && !state.ok ? state.message : undefined} />
        <div>
          <Button variant={plan ? "outline" : "dark"} size="xl" type="submit" disabled={pending}>
            {pending ? "Đang đọc" : "Kiểm file này"}
          </Button>
        </div>
      </form>
      {plan ? (
        <div className="flex max-w-3xl flex-col gap-8">
          <div role="status" className="flex flex-col gap-2">
            {plan.message ? <p className="font-semibold">{plan.message}</p> : null}
            <p className="font-semibold">
              {wrong ? `Có ${wrong} dòng cần sửa, chưa ghi gì. Sửa trong Excel rồi chọn lại file.` : count ? "Chưa ghi gì. Xem lại danh sách dưới đây rồi bấm nhập." : "Không có gì thay đổi so với danh sách đang có."}
            </p>
            {plan.unchanged ? <p>{plan.unchanged} mặt hàng giữ nguyên.</p> : null}
            {plan.ignored.length ? <p>Cột không dùng tới: {plan.ignored.join(", ")}.</p> : null}
          </div>
          {GROUPS.map(({ status, title }) => (
            <Group key={status} title={title} rows={plan.rows.filter((row) => row.status === status)} />
          ))}
          {!wrong && count ? (
            <form action={action}>
              <input type="hidden" name="table" value={plan.table} />
              <input type="hidden" name="seal" value={plan.seal} />
              <Button variant="dark" size="xl" type="submit" disabled={pending}>
                {pending ? "Đang nhập" : `Nhập ${count} mặt hàng`}
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
