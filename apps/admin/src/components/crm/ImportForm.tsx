"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { FileInput } from "@/components/ui/FileInput";
import { List, Row } from "@/components/ui/List";
import { Alert } from "@/components/ui/Status";
import type { PlanRow } from "@/lib/admin/import-columns";
import { excelProblem } from "@/lib/admin/upload-file";
import type { ImportState } from "@/lib/server/import-step";
import { cn } from "catalogue/cn";

const SHOWN = 200;

interface Props {
  action: (prev: ImportState, formData: FormData) => Promise<ImportState>;
  /** Gọi tên thứ được nhập: "mặt hàng", "khách". */
  noun: string;
  /** Tên hai nhóm trong bảng xem trước. */
  fresh: string;
  changed?: string;
}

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
                  Dòng {row.line} trong Excel{row.code ? `, ${row.code}` : ""}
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
export function ImportForm({ action: run, noun, fresh, changed = "" }: Props) {
  const [state, action, pending] = useActionState(run, null);
  const plan = state?.ok ? state : null;
  const of = (status: PlanRow["status"]) => plan?.rows.filter((row) => row.status === status) ?? [];
  const wrong = of("loi").length;
  const count = of("moi").length + of("sua").length;
  return (
    <>
      <Section id="chon-file" title="2. Chọn file đã điền" card>
        {/* noValidate: ô này là việc chính của form, thiếu file thì máy chủ báo "Chọn file Excel trước" */}
        <form action={action} noValidate className="flex flex-col gap-4">
          <FileInput label="File Excel (.xlsx)" name="file" accept=".xlsx" check={excelProblem} error={state && !state.ok ? state.message : undefined} />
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
            {plan.unchanged ? <p>{plan.unchanged} {noun} giữ nguyên.</p> : null}
            {plan.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
            {plan.ignored.length ? <p>Cột không dùng tới: {plan.ignored.join(", ")}.</p> : null}
          </Alert>
          <Group status="loi" title="Dòng cần sửa" rows={of("loi")} />
          <Group status="moi" title={fresh} rows={of("moi")} />
          <Group status="sua" title={changed} rows={of("sua")} />
          <Group status="bo" title="Bỏ qua, không nhập" rows={of("bo")} />
          {!wrong && count ? (
            <form action={action} className="action-row">
              <input type="hidden" name="table" value={plan.table} />
              <input type="hidden" name="seal" value={plan.seal} />
              <Button variant="primary" size="lg" type="submit" disabled={pending}>
                {pending ? "Đang nhập" : `Nhập ${count} ${noun}`}
              </Button>
            </form>
          ) : null}
        </>
      ) : null}
    </>
  );
}
