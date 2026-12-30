import type { Metadata } from "next";
import { SalesOff } from "@/components/sales/SalesOff";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { MoreRows } from "@/components/ui/MoreRows";
import { PageHead } from "@/components/ui/PageHead";
import { Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { rowsFrom } from "@/lib/admin/more";
import { dateTimeVN, todayVN } from "@/lib/sales/dates";
import { textParam } from "@/lib/sales/list-filter";
import { ACTION_GROUPS, ACTIONS, listLog, logUsers } from "@/lib/server/audit";
import { salesEnabled } from "@/lib/server/sales/customers";

export const metadata: Metadata = { title: "Nhật ký" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LogPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const filter = { nguoi: textParam(params, "nguoi"), viec: textParam(params, "viec"), ngay: textParam(params, "ngay") };
  const [{ rows, total }, users] = await Promise.all([listLog({ user: filter.nguoi, group: filter.viec, day: filter.ngay }, rowsFrom(params.dong)), logUsers()]);
  return (
    <>
      <PageHead title="Nhật ký" meta="Ai đã làm gì, lúc nào. Việc mới nhất đứng trước." />
      <FilterForm reset={filter.nguoi || filter.viec || filter.ngay ? "/nhat-ky" : false}>
        <FilterField id="loc-nguoi" label="Người làm">
          <select id="loc-nguoi" name="nguoi" defaultValue={filter.nguoi} className={filterBox}>
            <option value="">Tất cả</option>
            {users.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </FilterField>
        <FilterField id="loc-viec" label="Loại việc">
          <select id="loc-viec" name="viec" defaultValue={filter.viec} className={filterBox}>
            <option value="">Tất cả</option>
            {Object.entries(ACTION_GROUPS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </FilterField>
        <FilterField id="loc-ngay" label="Ngày">
          <input id="loc-ngay" name="ngay" type="date" defaultValue={filter.ngay} max={todayVN()} className={filterBox} />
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
      <MoreRows path="/nhat-ky" filter={filter} shown={rows.length} total={total} unit="việc" />
    </>
  );
}
