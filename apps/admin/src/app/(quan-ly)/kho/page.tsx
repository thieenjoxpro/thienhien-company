import { formatNumber, normalizeVietnamese } from "@thien-hien/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { SalesOff } from "@/components/sales/SalesOff";
import { Button } from "@/components/ui/Button";
import { FilterField, FilterForm, filterBox } from "@/components/ui/FilterForm";
import { Cell, List, Row } from "@/components/ui/List";
import { PageHead } from "@/components/ui/PageHead";
import { Chip, Empty } from "@/components/ui/Status";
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
  const imported = Number(params.excel);
  const shortCount = levels.filter((s) => shortage(s) > 0).length;
  return (
    <>
      <PageHead title="Kho" notice={imported > 0 ? `Đã ghi số hàng đang có cho ${imported} mặt hàng.` : null}>
        <Button variant="primary" icon="plus" asChild>
          <Link href="/kho/nhap">Nhập kho</Link>
        </Button>
        <Button variant="secondary" icon="history" asChild>
          <Link href="/kho/phieu-nhap">Xem phiếu nhập</Link>
        </Button>
        {products.some((p) => !(p.sku in stock)) ? (
          <Button variant="secondary" icon="file-text" asChild>
            <Link href="/kho/dau-ky">Ghi số hàng đang có</Link>
          </Button>
        ) : null}
      </PageHead>
      <FilterForm
        reset={q || onlyShort ? "/kho" : false}
        moreOpen={onlyShort}
        more={
          <FilterField id="loc-kho" label="Tình trạng">
            <select id="loc-kho" name="loc" defaultValue={onlyShort ? "thieu" : ""} className={filterBox}>
              <option value="">Tất cả</option>
              <option value="thieu">Cần làm thêm ({shortCount})</option>
            </select>
          </FilterField>
        }
      >
        <FilterField id="tim-kho" label="Tìm theo mã hoặc tên" wide>
          <input id="tim-kho" name="q" type="search" defaultValue={q} className={filterBox} />
        </FilterField>
      </FilterForm>
      {shown.length ? (
        <List head={["Mặt hàng", "Đang có"]}>
          {shown.map((s) => {
            const status = stockStatus(s);
            return (
              <Row
                key={s.sku}
                href={`/kho/mat-hang/${encodeURIComponent(s.sku)}`}
                title={s.name}
                chip={status === "du" ? null : <Chip tone={status === "am" ? "danger" : "warning"}>{status === "am" ? "Bán vượt tồn" : `Cần thêm ${formatNumber(shortage(s))}`}</Chip>}
                meta={`${s.sku}${s.minimum > 0 ? `, giữ ít nhất ${formatNumber(s.minimum)} ${s.unit}` : ""}`}
              >
                <Cell strong danger={status !== "du"}>
                  {formatNumber(s.quantity)} {s.unit}
                </Cell>
              </Row>
            );
          })}
        </List>
      ) : (
        <Empty icon="warehouse">{levels.length ? "Không có mặt hàng nào khớp bộ lọc." : "Chưa có mặt hàng nào. Thêm ở trang Sản phẩm."}</Empty>
      )}
    </>
  );
}
