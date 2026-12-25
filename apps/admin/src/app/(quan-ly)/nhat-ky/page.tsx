import type { Metadata } from "next";
import Link from "next/link";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "catalogue/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { dateTimeVN } from "@/lib/sales/dates";
import { ACTION_GROUPS, ACTIONS, listLog, logUsers } from "@/lib/server/audit";
import { salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Nhật ký" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const STEP = 100;
const MOST = 2000;

export default async function LogPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const get = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const [user, group] = [get("nguoi"), get("viec")];
  const limit = Math.min(MOST, Math.max(STEP, Math.trunc(Number(get("dong"))) || STEP));
  const [{ rows, more }, users] = await Promise.all([listLog({ user, group }, limit), logUsers()]);
  return (
    <div className="flex flex-col gap-8 text-sale">
      <PageHead title="Nhật ký" />
      <FilterForm>
        <FilterField id="loc-nguoi" label="Người làm">
          <select id="loc-nguoi" name="nguoi" defaultValue={user} className={filterBox}>
            <option value="">Tất cả</option>
            {users.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </FilterField>
        <FilterField id="loc-viec" label="Loại việc">
          <select id="loc-viec" name="viec" defaultValue={group} className={filterBox}>
            <option value="">Tất cả</option>
            {Object.entries(ACTION_GROUPS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </FilterField>
      </FilterForm>
      {rows.length ? (
        <ul aria-label="Các việc đã làm" className="flex flex-col border-t border-line">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-1 border-b border-line py-3 sm:flex-row sm:justify-between sm:gap-6">
              <span className="min-w-0 wrap-anywhere">
                <span className="block font-semibold">{[Object.hasOwn(ACTIONS, row.action) ? ACTIONS[row.action as keyof typeof ACTIONS] : row.action, row.target].filter(Boolean).join(": ")}</span>
                {row.detail ? <span className="text-ink-soft tabular-nums">{row.detail}</span> : null}
              </span>
              <span className="shrink-0 text-ink-soft tabular-nums sm:text-end">
                {row.user} · {dateTimeVN(row.at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>Chưa có việc nào khớp bộ lọc.</p>
      )}
      {more && limit < MOST ? (
        <div>
          <Button variant="outline" size="sale" asChild>
            <Link href={`/nhat-ky?${new URLSearchParams({ nguoi: user, viec: group, dong: String(limit + STEP) })}`} scroll={false}>
              Hiện thêm
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
