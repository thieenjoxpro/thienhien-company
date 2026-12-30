import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import { cancelExpenseAction } from "@/actions/expenses";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ExpenseForm } from "@/components/crm/ExpenseForm";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Card";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { Money } from "@/components/ui/Money";
import { PageHead } from "@/components/ui/PageHead";
import { Chip, Empty } from "@/components/ui/Status";
import { requireAdmin } from "@/lib/admin/guard";
import { noticeFrom } from "@/lib/admin/notice";
import { dateVN, monthRange, monthVN, todayVN } from "@/lib/sales/dates";
import { EXPENSE_CATEGORIES } from "@/lib/sales/expenses";
import { salesEnabled } from "@/lib/server/sales/customers";
import { listExpenses } from "@/lib/server/sales/expenses";

export const metadata: Metadata = { title: "Chi tiêu" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ExpensesPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const { thang } = await searchParams;
  const { month, from, to } = monthRange(typeof thang === "string" ? thang : "");
  const expenses = await listExpenses(from, to);
  const live = expenses.filter((e) => !e.cancelled);
  return (
    <>
      <PageHead title="Chi tiêu" notice={await noticeFrom(searchParams)} />
      <Section id="ghi-chi" title="Ghi khoản chi" card>
        <ExpenseForm key={`${month}-${expenses.length}`} today={todayVN()} />
      </Section>
      <Section
        id="da-chi"
        title={
          <>
            Tháng {monthVN(month)}: đã chi <Money value={live.reduce((sum, e) => sum + e.amount, 0)} />
          </>
        }
        aside={
          <Button variant="secondary" icon="download" asChild>
            <a href={`/api/export/chi-tieu.xlsx?thang=${month}`}>Tải file Excel</a>
          </Button>
        }
      >
        <FilterForm reset={typeof thang === "string" ? "/chi-tieu" : false} submitLabel="Xem tháng" resetLabel="Về tháng này">
          <FilterField id="loc-thang" label="Xem tháng khác">
            <input id="loc-thang" name="thang" type="month" defaultValue={month} className={filterBox} />
          </FilterField>
        </FilterForm>
        {expenses.length ? (
          <List head={["Khoản chi", "Số tiền"]}>
            {expenses.map((e) => (
              <Row
                key={e.id}
                title={EXPENSE_CATEGORIES[e.category]}
                meta={[dateVN(e.on), e.note, e.user].filter(Boolean).join(", ")}
                action={
                  e.cancelled ? (
                    <Chip tone="danger" icon="ban">
                      Đã huỷ
                    </Chip>
                  ) : (
                    <form action={cancelExpenseAction}>
                      <input type="hidden" name="thang" value={month} />
                      <ConfirmButton icon="ban" label="Huỷ khoản này" name="id" value={String(e.id)} question={`Huỷ khoản chi ${formatPrice(e.amount)} này?`}>
                        Huỷ
                      </ConfirmButton>
                    </form>
                  )
                }
              >
                <Cell strong={!e.cancelled}>{e.cancelled ? <s>{formatPrice(e.amount)}</s> : formatPrice(e.amount)}</Cell>
              </Row>
            ))}
          </List>
        ) : (
          <Empty icon="banknote">Chưa ghi khoản chi nào trong tháng này.</Empty>
        )}
      </Section>
    </>
  );
}
