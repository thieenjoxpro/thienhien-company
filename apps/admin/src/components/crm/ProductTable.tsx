import { formatNumber, formatPrice } from "@thien-hien/shared";
import Link from "next/link";
import { toggleProductWeb } from "@/actions/products";
import { Button } from "@/components/ui/Button";
import type { IconName } from "@/components/ui/Icon";
import { Cell, List, Row } from "@/components/ui/List";
import { Chip, type Tone } from "@/components/ui/Status";
import { hasMeasure } from "@/lib/admin/quy-cach";
import type { Category, Product } from "catalogue/schema";

export type WebState = "hien" | "an" | "thieu-anh";

export const webState = (p: Product): WebState => (!p.showOnWeb ? "an" : p.images.length ? "hien" : "thieu-anh");

const STATE: Record<WebState, { label: string; tone: Tone; icon: IconName }> = {
  hien: { label: "Đang hiện", tone: "success", icon: "circle-check" },
  an: { label: "Đang ẩn", tone: "idle", icon: "eye-off" },
  "thieu-anh": { label: "Chưa hiện: thiếu ảnh", tone: "warning", icon: "image-off" },
};

interface Props {
  products: Product[];
  categories: Category[];
  /** Tồn theo mã; null khi chưa có database. */
  stock: Record<string, number> | null;
}

/** Dòng sản phẩm: bấm tên để sửa, nút bên phải đưa lên hoặc ẩn khỏi trang web ngay tại danh sách. Hàng thêm nhanh lúc bán thì phải bổ sung quy cách trước. */
export function ProductTable({ products, categories, stock }: Props) {
  const names = new Map(categories.map((c) => [c.slug, c.name]));
  // Chưa có phát sinh nào thì chưa biết còn hay hết, nên không báo đỏ
  const stockText = (quantity: number | undefined) =>
    quantity === undefined ? "Chưa nhập kho" : quantity > 0 ? `Tồn ${formatNumber(quantity)}` : <span className="text-danger">Hết hàng</span>;
  return (
    <List head={["Sản phẩm", stock ? "Giá lẻ, tồn kho" : "Giá lẻ", "Trên web"]}>
      {products.map((p) => {
        const { label, tone, icon } = STATE[webState(p)];
        return (
          <Row
            key={p.sku}
            href={`/san-pham/${p.sku}`}
            title={p.name}
            meta={[p.sku, names.get(p.categorySlug) ?? p.categorySlug, p.mainSpec].filter(Boolean).join(" · ")}
            action={
              !p.showOnWeb && !hasMeasure(p.specs) ? (
                <div className="action-row">
                  <Button variant="secondary" asChild>
                    <Link href={`/san-pham/${p.sku}`} aria-label={`Bổ sung thông tin: ${p.name}`}>
                      Bổ sung thông tin
                    </Link>
                  </Button>
                </div>
              ) : (
                <form action={toggleProductWeb} className="action-row">
                  <input type="hidden" name="sku" value={p.sku} />
                  <input type="hidden" name="web" value={p.showOnWeb ? "0" : "1"} />
                  <Button variant="secondary" type="submit" aria-label={`${p.showOnWeb ? "Ẩn khỏi web" : "Đưa lên web"}: ${p.name}`}>
                    {p.showOnWeb ? "Ẩn khỏi web" : "Đưa lên web"}
                  </Button>
                </form>
              )
            }
          >
            <Cell note={stock ? stockText(stock[p.sku]) : null}>{p.priceFrom === null ? "Chưa có giá" : `${formatPrice(p.priceFrom)} / ${p.unit}`}</Cell>
            <Cell>
              <Chip tone={tone} icon={icon}>
                {label}
              </Chip>
            </Cell>
          </Row>
        );
      })}
    </List>
  );
}
