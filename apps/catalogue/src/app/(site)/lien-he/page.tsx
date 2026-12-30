import { MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { contactNote, telLink, zaloLink } from "@/lib/contact";
import { leadText, shareMeta } from "@/lib/share";
import { site } from "@/lib/site.config";
import { PageTitle } from "@/components/ui/PageTitle";

// Hàm chứ không phải hằng: địa chỉ, giờ, số điện thoại sửa được ở trang quản lý
export const generateMetadata = (): Metadata =>
  shareMeta({
    title: "Liên hệ",
    description: leadText([
      `Xưởng ${site.name}${site.street ? `, ${site.street}` : ""}`,
      ...(site.openingHours ? [`Mở cửa ${site.openingHours}`] : []),
      ...(site.phone ? [`Gọi ${site.phone}`] : []),
    ]),
    path: "/lien-he",
  });

const label = "text-label font-normal text-ink-muted";

// Liên hệ (mục 5.6): địa chỉ, giờ, nút Zalo và chỉ đường bên trái; từng người nghe máy bên phải. Trường nào null thì bỏ.
export default function ContactPage() {
  const zalo = zaloLink(site.zaloWholesale);
  const people = site.contacts.map((contact) => ({ phone: contact.phone, note: contactNote(contact) }));
  // Số chính sửa riêng ở trang quản lý, có thể không nằm trong danh sách người nghe máy: vẫn phải có ở trang này
  const listed = people.some(({ phone }) => telLink(phone) === telLink(site.phone));
  const numbers = !site.phone || listed ? people : [{ phone: site.phone, note: "Số của xưởng" }, ...people];
  return (
    <Section>
      <PageTitle>Liên hệ xưởng {site.name}</PageTitle>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col gap-8">
          <dl className="flex flex-col gap-4 text-lead font-semibold">
            {site.street ? (
              <div>
                <dt className={label}>Địa chỉ</dt>
                <dd>{site.street}</dd>
              </div>
            ) : null}
            {site.openingHours ? (
              <div>
                <dt className={label}>Giờ mở cửa</dt>
                <dd>{site.openingHours}</dd>
              </div>
            ) : null}
          </dl>
          <div className="flex flex-col gap-3 sm:flex-row">
            {zalo ? (
              <Button asChild variant="zalo">
                <a href={zalo} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={20} strokeWidth={2} aria-hidden />
                  {site.mainAction}
                </a>
              </Button>
            ) : null}
            {site.mapUrl ? (
              <Button asChild variant="outline">
                <a href={site.mapUrl} target="_blank" rel="noopener noreferrer">
                  <MapPin size={20} strokeWidth={2} aria-hidden />
                  Chỉ đường tới xưởng
                </a>
              </Button>
            ) : null}
          </div>
        </div>
        {numbers.length ? (
          <ul aria-label="Số điện thoại" className="self-start rounded-card border border-line">
            {numbers.map(({ phone, note }) => (
              <li key={phone} className="border-b border-line last:border-b-0">
                <a href={telLink(phone) ?? undefined} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-surface">
                  <span className="flex flex-col gap-1">
                    <span className="font-display text-price-lg">{phone}</span>
                    <span className={label}>{note}</span>
                  </span>
                  <Phone size={24} strokeWidth={2} aria-hidden className="shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Section>
  );
}
