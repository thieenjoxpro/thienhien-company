import { MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";
import { telLink, zaloLink } from "@/lib/contact";
import { site } from "@/lib/site.config";
import { GateScene, type GateGroup } from "./GateScene";
import styles from "./GateScene.module.css";

/**
 * Hero: một khối tối hoa văn. Bên trái nhãn nơi sản xuất (chưa có quận thì bỏ), h1, số mẫu đếm từ dữ liệu,
 * hai nút Hỏi giá qua Zalo và Gọi xưởng, link sang danh sách; bên phải (điện thoại: bên dưới) là cánh cửa sắt 3D ráp từ bốn nhóm hàng.
 * Chữ và nút đứng yên, chỉ cánh cửa chuyển động. Điện thoại có thêm dải địa chỉ, giờ mở cửa (máy tính
 * đã có ở thanh trên cùng). Khoảng cách trên điện thoại và ở 1024px được bó lại để hai nút nằm trong màn hình đầu.
 */
export function Hero({ productCount, groups }: { productCount: number; groups: GateGroup[] }) {
  const zalo = zaloLink(site.zaloWholesale);
  const tel = telLink(site.phone);
  const facts = [
    ["Địa chỉ xưởng", site.street ?? site.district],
    ["Giờ mở cửa", site.openingHours],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <Container as="section" aria-labelledby="hero-tieu-de" className={cn(styles.track, "mt-4 lg:mt-6")}>
      <div className={cn(styles.pin, "bg-pattern flex flex-col overflow-clip rounded-card lg:flex-row")}>
        <div className="flex flex-col justify-center gap-4 px-4 py-5 sm:p-6 lg:basis-1/2 lg:justify-start lg:gap-5 lg:pt-14 lg:pr-0 lg:pl-8 xl:justify-center xl:p-12">
          {site.district ? (
            <p className="self-start rounded-tag bg-accent px-3 py-1 text-label font-bold text-on-accent">Xưởng sản xuất tại {site.district}</p>
          ) : null}
          <h1 id="hero-tieu-de" className="font-display text-hero text-balance text-on-ink">
            Pano, bản lề, tôn, <span className="whitespace-nowrap">mâm cầu thang</span> <span className="whitespace-nowrap">giá sỉ</span> cho đại lý và thợ
          </h1>
          {productCount > 0 ? (
            <p className="max-w-lg text-base text-pretty text-on-ink-muted sm:text-lead">
              {productCount} mẫu có sẵn mã, kích thước và độ dày. Chọn mẫu, gửi danh sách qua Zalo hoặc gọi thẳng xưởng để lấy giá sỉ.
            </p>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row">
            {zalo ? (
              <Button asChild variant="zalo">
                <a href={zalo} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={20} strokeWidth={2} aria-hidden />
                  {site.mainAction}
                </a>
              </Button>
            ) : null}
            {tel ? (
              <Button asChild variant="outlineLight">
                <a href={tel}>
                  <Phone size={20} strokeWidth={2} aria-hidden />
                  Gọi {site.phone}
                </a>
              </Button>
            ) : null}
          </div>
          {productCount > 0 ? (
            <Link href="/san-pham" className="flex min-h-11 items-center self-start text-base font-semibold text-on-ink underline">
              Xem tất cả {productCount} mẫu ›
            </Link>
          ) : null}
        </div>
        <GateScene groups={groups} className="lg:basis-1/2" />
      </div>
      {facts.length ? (
        <dl className="mt-4 flex flex-col gap-3 rounded-card border border-line p-4 md:hidden">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col">
              <dt className="text-label text-ink-muted">{label}</dt>
              <dd className="text-base font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Container>
  );
}
