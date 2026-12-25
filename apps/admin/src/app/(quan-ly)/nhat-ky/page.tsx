import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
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
    <>
      <PageHead title="Nhật ký" meta="Ai đã làm gì, lúc nào. Việc mới nhất đứng trước." />
      <FilterForm reset={user || group ? "/nhat-ky" : false}>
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
        <List label="Các việc đã làm" head={["Việc đã làm", "Người làm", "Lúc"]}>
          {rows.map((row) => (
            <Row key={row.id} title={[Object.hasOwn(ACTIONS, row.action) ? ACTIONS[row.action as keyof typeof ACTIONS] : row.action, row.target].filter(Boolean).join(": ")} meta={row.detail}>
              <Cell>{row.user}</Cell>
              <Cell>{dateTimeVN(row.at)}</Cell>
            </Row>
          ))}
        </List>
      ) : (
        <Empty icon="history">Chưa có việc nào khớp bộ lọc.</Empty>
      )}
      {more && limit < MOST ? (
        <div className="action-row">
          <Button variant="secondary" asChild>
            <Link href={`/nhat-ky?${new URLSearchParams({ nguoi: user, viec: group, dong: String(limit + STEP) })}`} scroll={false}>
              Hiện thêm
            </Link>
          </Button>
        </div>
      ) : null}
    </>
  );
}
