import { publicContent, localized } from "@/lib/cms/public";
import { Footer } from "@/components/Footer";
import { HtmlLang } from "@/components/HtmlLang";
import { Navbar } from "@/components/Navbar";
import type { Locale } from "@/lib/i18n";
import { cmsMessages, cmsContacts } from "@/lib/cms/messages";
import { CmsContactProvider } from "./CmsContactContext";
import { CmsBanners } from "./CmsBanners";

export async function SiteShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const t = await cmsMessages(locale);
  const contacts = await cmsContacts(locale);
  const { documents } = await publicContent();
  const offerDoc = documents.find(
    (d) => d.kind === "settings" && d.slug === "advertising" && d.published,
  );
  const offer = offerDoc ? localized(offerDoc, locale).texts : undefined;

  return (
    <CmsContactProvider value={contacts}>
      <HtmlLang locale={locale} />
      <div className="flex min-h-full min-w-0 flex-col overflow-x-clip">
        <Navbar locale={locale} nav={t.nav} offer={offer} />
        <main className="flex-1">
          <CmsBanners locale={locale} />
          {children}
        </main>
        <Footer locale={locale} nav={t.nav} footer={t.footer} />
      </div>
    </CmsContactProvider>
  );
}
