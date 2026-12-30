import type { Metadata } from "next";
import Link from "next/link";
import { People, WorkshopFacts } from "@/components/home/VisitWorkshop";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";
import { leadText, shareMeta } from "@/lib/share";
import { site } from "@/lib/site.config";
import { PageTitle } from "@/components/ui/PageTitle";

// Hàm chứ không phải hằng: ở chế độ máy chủ quận và đoạn giới thiệu sửa được ở trang quản lý
export const generateMetadata = (): Metadata =>
  shareMeta({
    title: `Xưởng ${site.name}${site.district ? ` ở ${site.district}` : ""}`,
    description: leadText([site.aboutText ?? `Xưởng sản xuất pano, bản lề, tôn, mâm cầu thang${site.street ? `, địa chỉ ${site.street}` : ""}`]),
    path: "/gioi-thieu",
  });

const directions = (
  <Link href="/lien-he" className="flex min-h-11 items-center underline underline-offset-4">
    Chỉ đường và giờ mở cửa
  </Link>
);

// Giới thiệu (mục 5.6): chữ của chủ xưởng và 3 ảnh xưởng khác nhau; thiếu gì bỏ phần đó.
// Chỉ một ảnh: ảnh một cột, chữ, địa chỉ và người nghe máy một cột, không để hai phần ba trang trống.
export default function AboutPage() {
  const photos = [site.photos.storefront, site.photos.workshop, site.photos.warehouse].filter((photo) => photo !== null);
  return (
    <Section>
      <PageTitle>
        Xưởng {site.name}
        {site.district ? ` ở ${site.district}` : ""}
      </PageTitle>
      {photos.length === 1 ? (
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {photos.map((photo) => (
            <Photo key={photo.src} src={photo.src} alt={photo.alt} ratio="4/5" fit="cover" sizes="(min-width: 1024px) 50vw, 100vw" priority className="rounded-card sm:max-lg:aspect-4/3" />
          ))}
          <div className="flex flex-col gap-6">
            {site.aboutText ? <p className="max-w-3xl">{site.aboutText}</p> : null}
            <WorkshopFacts />
            <People />
            {directions}
          </div>
        </div>
      ) : (
        <>
          {site.aboutText ? <p className="mb-12 max-w-3xl">{site.aboutText}</p> : null}
          {photos.length ? (
            <ul className={cn("mb-12 grid gap-6", photos.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3")}>
              {photos.map((photo) => (
                <li key={photo.src}>
                  <Photo src={photo.src} alt={photo.alt} ratio="4/5" fit="cover" sizes="(min-width: 768px) 50vw, 100vw" className="rounded-card" />
                </li>
              ))}
            </ul>
          ) : null}
          {directions}
        </>
      )}
    </Section>
  );
}
