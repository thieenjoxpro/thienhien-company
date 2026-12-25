"use client";

import { useState } from "react";
import { SearchField } from "@/components/sales/SearchField";
import { Button } from "@/components/ui/Button";
import { GroupError } from "@/components/ui/Field";
import { Chip } from "@/components/ui/Status";
import { move } from "@/lib/admin/product-form";
import { findProducts } from "@/lib/sales/search";
import { Photo } from "catalogue/ui/Photo";

export interface PickProduct {
  sku: string;
  name: string;
  image: { src: string; alt: string } | null;
  /** Đang ẩn hoặc chưa có ảnh: vẫn xếp vào bộ được, khách chưa thấy. */
  hidden: boolean;
}

const SHOWN = 8;

function Name({ product }: { product: PickProduct }) {
  return (
    <span className="flex min-w-0 grow basis-48 items-center gap-3">
      {product.image ? <Photo src={product.image.src} alt="" ratio="1/1" sizes="64px" className="w-16 shrink-0 rounded-input" /> : null}
      <span className="min-w-0">
        <span className="block font-semibold">{product.name}</span>
        <span className="block text-meta text-ink-muted">{product.sku}</span>
        {product.hidden ? <Chip tone="warning">Khách chưa thấy</Chip> : null}
      </span>
    </span>
  );
}

/** Chọn và xếp thứ tự các mẫu của một bộ. Gửi lên máy chủ bằng ô ẩn "skus", các mã cách nhau dấu phẩy. */
export function ShowcasePicker({ products, saved, error }: { products: PickProduct[]; saved: string[]; error?: string }) {
  const [start] = useState(saved);
  const [skus, setSkus] = useState(start);
  const [query, setQuery] = useState("");
  const chosen = skus.flatMap((sku) => products.find((p) => p.sku === sku) ?? []);
  const rest = products.filter((p) => !skus.includes(p.sku));
  const found = query.trim() ? findProducts(rest, query, SHOWN) : rest.slice(0, SHOWN);
  return (
    <>
      <input type="hidden" name="skus" value={chosen.map((p) => p.sku).join(",")} />
      <div>
        <h3 className="font-semibold">Đang có {chosen.length} mẫu</h3>
        <GroupError message={skus === start ? error : undefined} />
        <ol aria-label="Mẫu trong bộ" className="divide-y divide-line-soft">
          {chosen.map((product, index) => (
            <li key={product.sku} className="flex flex-wrap items-center gap-3 py-3">
              <Name product={product} />
              <span className="flex flex-wrap gap-2">
                <Button variant="secondary" fit disabled={index === 0} aria-label={`Đưa lên: ${product.name}`} onClick={() => setSkus(move(chosen.map((p) => p.sku), index, -1))}>
                  Đưa lên
                </Button>
                <Button variant="secondary" fit disabled={index === chosen.length - 1} aria-label={`Đưa xuống: ${product.name}`} onClick={() => setSkus(move(chosen.map((p) => p.sku), index, 1))}>
                  Đưa xuống
                </Button>
                <Button variant="danger" fit aria-label={`Bỏ ra: ${product.name}`} onClick={() => setSkus(skus.filter((sku) => sku !== product.sku))}>
                  Bỏ ra
                </Button>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <SearchField label="Tìm mẫu để thêm (tên hoặc mã)" value={query} onChange={setQuery} />
      {found.length ? (
        <ul aria-label="Mẫu có thể thêm" className="divide-y divide-line-soft">
          {found.map((product) => (
            <li key={product.sku} className="flex flex-wrap items-center gap-3 py-3">
              <Name product={product} />
              <Button variant="secondary" fit icon="plus" aria-label={`Thêm vào bộ: ${product.name}`} onClick={() => setSkus([...skus, product.sku])}>
                Thêm vào bộ
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-muted">{query.trim() ? "Không có mẫu nào khớp. Thử gõ ít chữ hơn." : "Mọi mẫu đều đã ở trong bộ."}</p>
      )}
      {!query.trim() && rest.length > SHOWN ? <p className="text-meta text-ink-muted">Còn {rest.length - SHOWN} mẫu nữa, gõ tên hoặc mã để tìm.</p> : null}
    </>
  );
}
