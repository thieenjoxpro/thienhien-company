import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { getNeighbours } from "@/lib/catalog";
import type { Product } from "@/lib/schema";
import { FORWARD } from "./ProductCard";

const BACK = ["nav-back"];
const link = "flex min-h-11 items-center gap-1 text-small font-semibold hover:text-link";

/** Hàng dưới ảnh trang chi tiết: lật sang mẫu liền trước, liền sau trong nhóm mà không phải quay lại danh sách. */
export async function ProductPager({ product, group }: { product: Product; group: string }) {
  const { prev, next, position, total } = await getNeighbours(product);
  if (total < 2) return null;
  return (
    <nav aria-label={`Lật mẫu trong nhóm ${group.toLowerCase()}`} className="mt-3 grid grid-cols-3 items-center border-y border-line">
      {prev ? (
        <Link href={`/san-pham/${prev.slug}`} transitionTypes={BACK} aria-label={`Mẫu trước: ${prev.name}`} className={link}>
          <ChevronLeft size={18} strokeWidth={2} aria-hidden />
          Mẫu trước
        </Link>
      ) : (
        <span />
      )}
      <p className="text-center text-small text-ink-muted">
        {position} trên {total}
      </p>
      {next ? (
        <Link href={`/san-pham/${next.slug}`} transitionTypes={FORWARD} aria-label={`Mẫu sau: ${next.name}`} className={`${link} justify-end`}>
          Mẫu sau
          <ChevronRight size={18} strokeWidth={2} aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}
