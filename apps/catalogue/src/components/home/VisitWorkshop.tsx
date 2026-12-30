import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Photo } from "@/components/ui/Photo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/cn";
import { telLink, zaloLink } from "@/lib/contact";
import { site } from "@/lib/site.config";

/** Địa chỉ và giờ mở cửa; thiếu dòng nào bỏ dòng đó. */
export function WorkshopFacts() {
  const facts = [
    ["Địa chỉ", site.street ?? site.district],
    ["Giờ mở cửa", site.openingHours],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <dl className="flex flex-col gap-4">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-label text-ink-muted">{label}</dt>
          <dd className="text-lead font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Từng người nghe máy: số to để đọc cho nhau, Nhắn Zalo nếu số có Zalo, nút Gọi. */
export function People() {
  if (!site.contacts.length) return null;
  return (
    <ul className="rounded-card border border-line bg-ground">
      {site.contacts.map((contact) => {
        const zalo = contact.zalo ? zaloLink(contact.phone) : null;
        return (
          <li key={contact.phone} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-4 last:border-b-0 lg:px-6">
            <span className="flex min-w-40 grow flex-col">
              <span className="text-label text-ink-muted">{[contact.name, contact.note].filter(Boolean).join(", ")}</span>
              <span className="font-display text-h2">{contact.phone}</span>
            </span>
            <span className="flex gap-2">
              {zalo ? (
                <a href={zalo} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center rounded-btn bg-zalo px-4 text-small font-bold text-on-ink hover:bg-zalo-strong">
                  Nhắn Zalo
                </a>
              ) : null}
              <a href={telLink(contact.phone) ?? undefined} className="flex h-11 items-center rounded-btn border-2 border-ink px-4 text-small font-bold hover:bg-surface">
                Gọi
              </a>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Khối "Ghé xưởng xem hàng" nền surface (design V2), liền chân trang (-mb-14 bù đúng mt-14 của Footer).
 * Có ảnh xưởng: ảnh bên trái (mặt tiền 16:9, hai ảnh 4:3), địa chỉ, giờ và người nghe máy bên phải.
 * Chỉ một ảnh, ở ô nào cũng vậy: ảnh đứng một mình, cao bằng cột bên phải.
 * Chưa có ảnh nào: địa chỉ, giờ, chỉ đường bên trái, người nghe máy bên phải.
 * Chưa có quận lẫn địa chỉ thì bỏ cả khối; ảnh nào chưa có thì bỏ ảnh đó.
 */
export function VisitWorkshop() {
  if (!site.street && !site.district) return null;
  const { storefront, workshop, warehouse } = site.photos;
  const small = [workshop, warehouse].filter((photo) => photo !== null);
  const only = storefront ? (small.length ? null : storefront) : small.length === 1 ? small[0] : null;
  const hasPhotos = Boolean(storefront) || small.length > 0;
  return (
    <section id="xuong" aria-labelledby="ghe-xuong" className="mt-14 -mb-14 scroll-mt-6 border-t border-line bg-surface">
      <Container className={cn("grid gap-8 py-12 lg:gap-12 lg:py-14", (hasPhotos || site.contacts.length > 0) && "lg:grid-cols-2")}>
        {hasPhotos ? (
          <div className="m-reveal flex flex-col gap-3">
            {only ? (
              <Photo src={only.src} alt={only.alt} ratio="4/5" fit="cover" sizes="(min-width: 1024px) 640px, 100vw" className="rounded-card sm:max-lg:aspect-4/3 lg:aspect-auto lg:min-h-96 lg:grow" />
            ) : null}
            {storefront && !only ? <Photo src={storefront.src} alt={storefront.alt} ratio="16/9" fit="cover" sizes="(min-width: 1024px) 640px, 100vw" className="rounded-card" /> : null}
            {small.length && !only ? (
              <div className="grid grid-cols-2 gap-3">
                {small.map((photo) => (
                  <Photo key={photo.src} src={photo.src} alt={photo.alt} ratio="4/3" fit="cover" sizes="(min-width: 1024px) 320px, 50vw" className="rounded-card" />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="m-reveal flex flex-col gap-6">
          <SectionHeading id="ghe-xuong" rule={false}>
            Ghé xưởng xem hàng
          </SectionHeading>
          <WorkshopFacts />
          {site.workshopText ? <p className="max-w-lg text-body text-ink-soft">{site.workshopText}</p> : null}
          {hasPhotos ? <People /> : null}
          {site.mapUrl ? (
            <Button asChild variant="dark" size="md" className="self-start">
              <a href={site.mapUrl} target="_blank" rel="noopener noreferrer">
                <MapPin size={18} strokeWidth={2} aria-hidden />
                Chỉ đường tới xưởng
              </a>
            </Button>
          ) : null}
        </div>
        {hasPhotos || !site.contacts.length ? null : (
          <div className="m-reveal">
            <People />
          </div>
        )}
      </Container>
    </section>
  );
}
