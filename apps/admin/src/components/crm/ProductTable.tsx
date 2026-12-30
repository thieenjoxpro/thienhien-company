import { formatNumber, formatPrice } from "@thien-hien/shared";
import Link from "next/link";
import { toggleProductWeb } from "@/actions/products";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Cell, List, Row } from "@/components/ui/List";
import { Chip, type Tone } from "@/components/ui/Status";
import { hasMeasure } from "@/lib/admin/quy-cach";
import type { Category, Product } from "catalogue/schema";
import { Photo } from "catalogue/ui/Photo";

export type WebState = "hien" | "an" | "thieu-anh";

export const webState = (p: Product): WebState => (!p.showOnWeb ? "an" : p.images.length ? "hien" : "thieu-anh");

const STATE: Record<WebState, { label: string; tone: Tone; icon: IconName }> = {
  hien: { label: "Đang hiện", tone: "success", icon: "circle-check" },
  an: { label: "Đang ẩn", tone: "idle", icon: "eye-off" },
  "thieu-anh": { label: "Chưa hiện: thiếu ảnh", tone: "warning", icon: "image-off" },
};

/** Ảnh đầu của mẫu, để nhận mặt hàng bằng mắt. Tên đã nằm ngay bên cạnh nên ảnh không cần mô tả. */
function Thumb({ image }: { image?: Product["images"][number] }) {
  return image ? (
    <Photo src={image.src} alt="" ratio="1/1" sizes="48px" className="w-12 shrink-0 rounded-input" />
  ) : (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-input bg-photo text-ink-muted">
      <Icon name="image-off" className="size-5" />
    </span>
  );
}

/** Danh sách hẹp chỉ hiện chữ đầu để nút đứng vừa cạnh tên; câu đầy đủ nằm trong aria-label. */
const Rest = ({ children }: { children: string }) => <span className="hidden @xl:inline"> {children}</span>;

function WebButton({ product: p }: { product: Product }) {
  if (!p.showOnWeb && !hasMeasure(p.specs))
    return (
      <Button variant="secondary" fit asChild>
        <Link href={`/san-pham/${p.sku}`} aria-label={`Bổ sung thông tin: ${p.name}`}>
          <span>
            Bổ sung<Rest>thông tin</Rest>
          </span>
        </Link>
      </Button>
    );
  return (
    <form action={toggleProductWeb}>
      <input type="hidden" name="sku" value={p.sku} />
      <input type="hidden" name="web" value={p.showOnWeb ? "0" : "1"} />
      <Button variant="secondary" fit type="submit" aria-label={`${p.showOnWeb ? "Ẩn khỏi trang khách" : "Đưa lên trang khách"}: ${p.name}`}>
        {p.showOnWeb ? (
          <span>
            Ẩn<Rest>khỏi trang khách</Rest>
          </span>
        ) : (
          <span>
            Đưa lên<Rest>trang khách</Rest>
          </span>
        )}
      </Button>
    </form>
  );
}

interface Props {
  products: Product[];
  categories: Category[];
  /** Tồn theo mã; null khi chưa có database. */
  stock: Record<string, number> | null;
}

/** Dòng sản phẩm: bấm tên để sửa, nút cạnh tên đưa lên hoặc ẩn khỏi trang khách ngay tại danh sách. Hàng thêm nhanh lúc bán thì phải bổ sung quy cách trước. */
export function ProductTable({ products, categories, stock }: Props) {
  const names = new Map(categories.map((c) => [c.slug, c.name]));
  // Chưa có phát sinh nào thì chưa biết còn hay hết, nên không báo đỏ
  const stockText = (quantity: number | undefined) =>
    quantity === undefined ? "Chưa nhập kho" : quantity > 0 ? `Tồn ${formatNumber(quantity)}` : <span className="text-danger">Hết hàng</span>;
  return (
    <List head={["Sản phẩm", stock ? "Giá lẻ, tồn kho" : "Giá lẻ", "Trên trang khách"]}>
      {products.map((p) => {
        const { label, tone, icon } = STATE[webState(p)];
        return (
          <Row
            key={p.sku}
            href={`/san-pham/${p.sku}`}
            media={<Thumb image={p.images[0]} />}
            title={p.name}
            meta={
              <span className="flex flex-wrap gap-x-4">
                <span>
                  {p.sku}, {names.get(p.categorySlug) ?? p.categorySlug}
                </span>
                {p.mainSpec ? <span>{p.mainSpec}</span> : null}
              </span>
            }
            action={<WebButton product={p} />}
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
