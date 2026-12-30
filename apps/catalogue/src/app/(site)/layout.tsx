import type { ReactNode } from "react";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { freshData } from "@/lib/server/fresh";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  await freshData();
  return <SiteChrome>{children}</SiteChrome>;
}
