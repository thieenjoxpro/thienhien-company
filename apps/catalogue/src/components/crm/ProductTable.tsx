import Link from "next/link";
import { toggleProductWeb } from "@/app/admin/_actions/products";
import { Button } from "@/components/ui/Button";
import { formatNumber, formatPrice } from "@/lib/format";
import type { Category, Product } from "@/lib/schema";

export type WebState = "hien" | "an" | "thieu-anh";

export const webState = (p: Product): WebState => (!p.showOnWeb ? "an" : p.images.length ? "hien" : "thieu-anh");

const LABEL: Record<WebState, string> = { hien: "Đang hiện", an: "Đang ẩn", "thieu-anh": "Chưa hiện: thiếu ảnh" };

interface Props {
  products: Product[];
  categories: Category[];
  /** Tồn theo mã; null khi chưa có database. */
  stock: Record<string, number> | null;
}

/** Chưa có phát sinh nào thì chưa biết còn hay hết, nên không báo đỏ. */
function Stock({ quantity }: { quantity: number | undefined }) {
  if (quantity === undefined) return <span className="text-ink-soft">Chưa nhập kho</span>;
  return <span className={quantity > 0 ? undefined : "text-danger"}>{quantity > 0 ? `Tồn ${formatNumber(quantity)}` : "Hết hàng"}</span>;
}

/** Dòng sản phẩm: bấm tên để sửa, nút bên phải đưa lên hoặc ẩn khỏi trang web ngay tại danh sách. */
export function ProductTable({ products, categories, stock }: Props) {
  const names = new Map(categories.map((c) => [c.slug, c.name]));
  return (
    <ul className="flex flex-col border-t border-line">
      {products.map((p) => {
        const state = webState(p);
        return (
          <li key={p.sku} className="flex flex-col gap-3 border-b border-line py-3 lg:flex-row lg:items-center lg:gap-6">
            <Link href={`/admin/san-pham/${p.sku}`} className="flex min-h-11 grow flex-col justify-center hover:underline">
              <span className="font-semibold">{p.name}</span>
              <span className="text-ink-soft">
                {p.sku} · {names.get(p.categorySlug) ?? p.categorySlug}
              </span>
              <span className="text-ink-soft tabular-nums">{p.mainSpec}</span>
            </Link>
            <div className="flex flex-wrap gap-x-6 tabular-nums lg:w-80 lg:justify-between">
              <span>{p.priceFrom === null ? "Chưa có giá" : `${formatPrice(p.priceFrom)} / ${p.unit}`}</span>
              {stock ? <Stock quantity={stock[p.sku]} /> : null}
            </div>
            <div className="flex items-center justify-between gap-3 lg:w-96">
              <span className={state === "hien" ? "font-semibold text-success" : "text-ink-soft"}>{LABEL[state]}</span>
              <form action={toggleProductWeb}>
                <input type="hidden" name="sku" value={p.sku} />
                <input type="hidden" name="web" value={p.showOnWeb ? "0" : "1"} />
                <Button variant="outline" size="sale" type="submit" aria-label={`${p.showOnWeb ? "Ẩn khỏi web" : "Đưa lên web"}: ${p.name}`}>
                  {p.showOnWeb ? "Ẩn khỏi web" : "Đưa lên web"}
                </Button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
