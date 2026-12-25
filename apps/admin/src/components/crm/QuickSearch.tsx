import { Button } from "@/components/ui/Button";
import { FilterField, filterBox } from "@/components/ui/FilterForm";

/** Một ô tìm cho cả khách, đơn và mặt hàng: ở Tổng quan và đầu trang kết quả. */
export function QuickSearch({ query = "" }: { query?: string }) {
  return (
    <form action="/tim" role="search" className="flex flex-col gap-4 rounded-card bg-ground p-4 lift-card sm:flex-row sm:items-end">
      <FilterField id="tim-nhanh" label="Tìm khách, số phiếu hoặc mặt hàng" wide>
        <input id="tim-nhanh" name="q" type="search" autoComplete="off" defaultValue={query} className={filterBox} />
      </FilterField>
      <div className="action-row">
        <Button variant="secondary" icon="search" type="submit">
          Tìm ngay
        </Button>
      </div>
    </form>
  );
}
