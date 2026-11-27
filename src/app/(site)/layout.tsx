import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const sponsor = s.sponsorActive && s.sponsorName ? { name: s.sponsorName, url: s.sponsorUrl, logo: s.sponsorLogo } : null;
  return (
    <>
      <SiteHeader sponsor={sponsor} />
      <main>{children}</main>
      <SiteFooter siteName={s.siteName} />
    </>
  );
}
