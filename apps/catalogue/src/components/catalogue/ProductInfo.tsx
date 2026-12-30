import { MapPin, MessageCircle, Phone } from "lucide-react";
import { AddToQuoteButton } from "@/components/quote/AddToQuoteButton";
import { Button } from "@/components/ui/Button";
import { telLink, zaloLink } from "@/lib/contact";
import { shownPrice } from "@/lib/price";
import type { Product } from "@/lib/schema";
import { site } from "@/lib/site.config";
import { Price } from "./Price";
import { SizeBoard } from "./SizeBoard";

/** Đầu trang chi tiết: mã, tên, giá. Đứng trước ảnh để mở link từ Zalo trên điện thoại là biết hàng gì, cỡ nào, bao nhiêu tiền. */
export function ProductHead({ product }: { product: Product }) {
  return (
    <div className="flex flex-col gap-2 md:col-start-2 lg:gap-3">
      <p className="text-label font-medium text-ink-muted">Mã {product.sku}</p>
      <h1 className="font-display text-h1 uppercase">{product.name}</h1>
      {/* Trên điện thoại bảng số đo nằm dưới ảnh, ngoài màn hình đầu: nhắc số đo chính ngay đây */}
      <p className="font-display text-h3 md:hidden">{product.mainSpec}</p>
      <Price price={shownPrice(product)} unit={product.unit} large />
    </div>
  );
}

/**
 * Phần còn lại của trang chi tiết: bảng số đo, mô tả ngắn chủ xưởng viết, số lượng và nút thêm vào hỏi giá,
 * nút hỏi riêng mã này qua Zalo, số gọi xưởng, chỗ xem hàng.
 */
export function ProductInfo({ product }: { product: Product }) {
  const zalo = zaloLink(site.zaloWholesale);
  const tel = telLink(site.phone);
  const visit = [site.district, site.openingHours].filter(Boolean).join(", ");
  return (
    // Từ 640 tới 1408px chừa cột bên phải để hai nút nổi (PhoneBar) không đè, không dính sát nút mua (lề trang dưới 1024px hẹp hơn nên chừa thêm)
    <div data-buy="" className="flex flex-col gap-5 sm:pr-12 md:col-start-2 lg:pr-10 2xl:pr-0">
      <SizeBoard specs={product.specs} />
      <p className="text-body text-ink-soft">{product.summary}</p>
      <div className="flex flex-col gap-3">
        <AddToQuoteButton sku={product.sku} unit={product.unit} />
        {zalo ? (
          <Button asChild variant="zalo" className="sm:w-full">
            <a href={zalo} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={20} strokeWidth={2} aria-hidden />
              Hỏi giá {product.sku} qua Zalo
            </a>
          </Button>
        ) : null}
      </div>
      {tel || visit ? (
        <ul className="flex flex-col gap-1 text-small text-ink-soft">
          {tel ? (
            <li>
              <a href={tel} className="flex min-h-11 items-center gap-3 hover:text-link">
                <Phone size={18} strokeWidth={2} aria-hidden className="shrink-0" />
                Gọi xưởng
                <span className="font-display text-price text-ink underline underline-offset-4">{site.phone}</span>
              </a>
            </li>
          ) : null}
          {visit ? (
            <li className="flex items-center gap-3">
              <MapPin size={18} strokeWidth={2} aria-hidden className="shrink-0" />
              Xem hàng tại xưởng: {visit}
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
