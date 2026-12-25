"use client";

import { useActionState } from "react";
import { importProducts } from "@/actions/import";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { List, Row } from "@/components/ui/List";
import { Alert } from "@/components/ui/Status";
import type { PlanRow } from "@/lib/admin/import-plan";
import { cn } from "catalogue/cn";

const SHOWN = 200;

const GROUPS: { status: PlanRow["status"]; title: string }[] = [
  { status: "loi", title: "Dòng cần sửa" },
  { status: "moi", title: "Mẫu mới" },
  { status: "sua", title: "Mẫu được sửa" },
];

function Group({ status, title, rows }: { status: PlanRow["status"]; title: string; rows: PlanRow[] }) {
  if (!rows.length) return null;
  return (
    <Section id={`nhom-${status}`} title={`${title} (${rows.length})`} note={rows.length > SHOWN ? `Đang hiện ${SHOWN} dòng đầu của nhóm này.` : undefined}>
      <List>
        {rows.slice(0, SHOWN).map((row) => (
          <Row
            key={row.line}
            title={row.name || "Chưa có tên"}
            meta={
              <>
                <span className="block tabular-nums">
                  Dòng {row.line} trong Excel{row.sku ? ` · ${row.sku}` : ""}
                </span>
                {[...row.errors, ...row.details].map((text) => (
                  <span key={text} className={cn("block tabular-nums", row.errors.length > 0 ? "font-semibold text-danger" : "text-ink")}>
                    {text}
                  </span>
                ))}
              </>
            }
          />
        ))}
      </List>
    </Section>
  );
}

/** Bước 2 chọn file để xem trước, bước 3 mới ghi. Còn dòng sai thì chưa có nút nhập. */
export function ImportForm() {
  const [state, action, pending] = useActionState(importProducts, null);
  const plan = state?.ok ? state : null;
  const wrong = plan?.rows.filter((row) => row.status === "loi").length ?? 0;
  const count = plan ? plan.rows.length - wrong : 0;
  return (
    <>
      <Section id="chon-file" title="2. Chọn file đã điền" card>
        <form action={action} className="flex flex-col gap-4">
          <Input label="File Excel (.xlsx)" name="file" type="file" accept=".xlsx" error={state && !state.ok ? state.message : undefined} />
          <div className="action-row">
            <Button variant={plan && !wrong && count ? "secondary" : "primary"} size="lg" type="submit" disabled={pending}>
              {pending ? "Đang đọc" : "Kiểm file này"}
            </Button>
          </div>
        </form>
      </Section>
      {plan ? (
        <>
          <Alert tone={wrong ? "danger" : "booked"} role="status">
            {plan.message ? <p>{plan.message}</p> : null}
            <p>{wrong ? `Có ${wrong} dòng cần sửa, chưa ghi gì. Sửa trong Excel rồi chọn lại file.` : count ? "Chưa ghi gì. Xem lại danh sách dưới đây rồi bấm nhập." : "Không có gì thay đổi so với danh sách đang có."}</p>
            {plan.unchanged ? <p>{plan.unchanged} mặt hàng giữ nguyên.</p> : null}
            {plan.ignored.length ? <p>Cột không dùng tới: {plan.ignored.join(", ")}.</p> : null}
          </Alert>
          {GROUPS.map(({ status, title }) => (
            <Group key={status} status={status} title={title} rows={plan.rows.filter((row) => row.status === status)} />
          ))}
          {!wrong && count ? (
            <form action={action} className="action-row">
              <input type="hidden" name="table" value={plan.table} />
              <input type="hidden" name="seal" value={plan.seal} />
              <Button variant="primary" size="lg" type="submit" disabled={pending}>
                {pending ? "Đang nhập" : `Nhập ${count} mặt hàng`}
              </Button>
            </form>
          ) : null}
        </>
      ) : null}
    </>
  );
}
