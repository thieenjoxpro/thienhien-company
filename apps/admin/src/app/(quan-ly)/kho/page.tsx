import { formatNumber, normalizeVietnamese } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterField, FilterForm, filterBox } from "@/components/crm/FilterForm";
import { PageHead } from "@/components/crm/PageHead";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "catalogue/ui/Button";
import { requireAdmin } from "@/lib/admin/guard";
import { loadProducts } from "@/lib/admin/repo";
import { shortage, stockLevels, stockStatus } from "@/lib/sales/stock-status";
import { salesEnabled } from "@/lib/server/sales/customers";
import { stockMap } from "@/lib/server/sales/stock";
import { minimumMap } from "@/lib/server/sales/stock-moves";

export const metadata: Metadata = { title: "Kho" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Tồn kho tính từ lịch sử: nhập cộng, bán trừ, huỷ đơn trả lại, đếm kho ghi phần chênh.
export default async function StockPage({ searchParams }: Props) {
  await requireAdmin(); // layout và page render song song: trang tự kiểm quyền trước khi đọc dữ liệu
  if (!salesEnabled()) return <SalesOff />;
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const onlyShort = params.loc === "thieu";
  const [products, stock, minimums] = await Promise.all([loadProducts(), stockMap(), minimumMap()]);
  const levels = stockLevels(products, stock, minimums);
  const needle = normalizeVietnamese(q);
  const shown = levels.filter((s) => (!onlyShort || shortage(s) > 0) && normalizeVietnamese(`${s.sku} ${s.name}`).includes(needle));
  const shortCount = levels.filter((s) => shortage(s) > 0).length;
  return (
    <div className="flex flex-col gap-8 text-sale">
      <PageHead title="Kho" >
        <Button variant="dark" size="sale" asChild>
          <Link href="/kho/nhap">Nhập kho</Link>
        </Button>
        <Button variant="outline" size="sale" asChild>
          <Link href="/kho/phieu-nhap">Xem phiếu nhập</Link>
        </Button>
      </PageHead>
      <FilterForm>
        <FilterField id="tim-kho" label="Tìm theo mã hoặc tên">
          <input id="tim-kho" name="q" type="search" defaultValue={q} className={filterBox} />
        </FilterField>
        <FilterField id="loc-kho" label="Tình trạng">
          <select id="loc-kho" name="loc" defaultValue={onlyShort ? "thieu" : ""} className={filterBox}>
            <option value="">Tất cả</option>
            <option value="thieu">Cần làm thêm ({shortCount})</option>
          </select>
        </FilterField>
      </FilterForm>
      {shown.length ? (
        <ul className="flex flex-col border-t border-line">
          {shown.map((s) => {
            const status = stockStatus(s);
            return (
              <li key={s.sku} className="border-b border-line">
                <Link href={`/kho/mat-hang/${encodeURIComponent(s.sku)}`} className="flex min-h-16 items-center justify-between gap-4 py-3 hover:bg-surface">
                  <span>
                    <span className="block font-semibold">{s.name}</span>
                    <span className="text-ink-soft">
                      {s.sku}
                      {s.minimum > 0 ? ` · giữ ít nhất ${formatNumber(s.minimum)} ${s.unit}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-end tabular-nums">
                    <span className={status === "du" ? "block font-semibold" : "block font-semibold text-danger"}>
                      {formatNumber(s.quantity)} {s.unit}
                    </span>
                    {status === "du" ? null : <span className="text-danger">{status === "am" ? "Bán vượt tồn" : `Cần thêm ${formatNumber(shortage(s))}`}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>{levels.length ? "Không có mặt hàng nào khớp bộ lọc." : "Chưa có mặt hàng nào. Thêm ở trang Sản phẩm."}</p>
      )}
    </div>
  );
}
