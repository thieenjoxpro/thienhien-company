import { formatPrice } from "@thien-hien/shared";
import type { Metadata } from "next";
import { cancelExpenseAction } from "@/actions/expenses";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { noticeFrom } from "@/components/admin/Notice";
import { ExpenseForm } from "@/components/crm/ExpenseForm";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "catalogue/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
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
    <div className="flex flex-col gap-10 text-sale">
      <PageHead title="Chi tiêu" notice={await noticeFrom(searchParams)} />
      <section aria-labelledby="ghi-chi">
        <h2 id="ghi-chi" className="mb-4 text-h3">
          Ghi khoản chi
        </h2>
        <ExpenseForm key={`${month}-${expenses.length}`} today={todayVN()} />
      </section>
      <section aria-labelledby="da-chi" className="flex flex-col gap-4 border-t border-line pt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="da-chi" className="text-h3">
            Tháng {monthVN(month)}: đã chi <span className="whitespace-nowrap">{formatPrice(live.reduce((sum, e) => sum + e.amount, 0))}</span>
          </h2>
          <Button variant="outline" size="sale" asChild>
            <a href={`/api/export/chi-tieu.xlsx?thang=${month}`}>Tải file Excel</a>
          </Button>
        </div>
        <FilterForm>
          <FilterField id="loc-thang" label="Xem tháng khác">
            <input id="loc-thang" name="thang" type="month" defaultValue={month} className={filterBox} />
          </FilterField>
        </FilterForm>
        {expenses.length ? (
          <ul className="flex flex-col border-t border-line">
            {expenses.map((e) => (
              <li key={e.id} className="flex flex-col gap-3 border-b border-line py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <span className="grow">
                  <span className="block font-semibold">{EXPENSE_CATEGORIES[e.category]}</span>
                  <span className="text-ink-soft">{[dateVN(e.on), e.note, e.user].filter(Boolean).join(" · ")}</span>
                </span>
                {e.cancelled ? (
                  <span className="shrink-0 text-ink-soft tabular-nums">
                    <s>{formatPrice(e.amount)}</s> đã huỷ
                  </span>
                ) : (
                  <>
                    <span className="shrink-0 font-semibold tabular-nums">{formatPrice(e.amount)}</span>
                    <form action={cancelExpenseAction}>
                      <input type="hidden" name="thang" value={month} />
                      <ConfirmButton name="id" value={String(e.id)} question={`Huỷ khoản chi ${formatPrice(e.amount)} này?`}>
                        Huỷ khoản này
                      </ConfirmButton>
                    </form>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>Chưa ghi khoản chi nào trong tháng này.</p>
        )}
      </section>
    </div>
  );
}
