import { CmsAnalyticsEvents } from "./CmsAnalyticsEvents";
import { headers } from "next/headers";
import { redirect, permanentRedirect } from "next/navigation";
import { readConfiguration } from "@/lib/cms/configuration";
import {
  appearanceSchema,
  promotionSchema,
  redirectsSchema,
  activePromotion,
} from "@/lib/cms/management-model";
import { AppearanceProvider } from "./CmsContactContext";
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
  const path = (await headers()).get("x-cms-path") || `/${locale}`;
  const redirects = redirectsSchema.safeParse(
    await readConfiguration("redirects"),
  );
  const rule = redirects.success
    ? redirects.data.rules.find((r) => r.from === path)
    : null;
  if (rule) {
    if (rule.permanent) permanentRedirect(rule.to);
    else redirect(rule.to);
  }
  const appearance = appearanceSchema.safeParse(
    await readConfiguration("appearance"),
  );
  const promotion = promotionSchema.safeParse(
    await readConfiguration("promotions"),
  );
  const t = await cmsMessages(locale);
  const contacts = await cmsContacts(locale);
  const { documents } = await publicContent();
  const offerDoc = documents.find(
    (d) => d.kind === "settings" && d.slug === "advertising" && d.published,
  );
  let offer = offerDoc ? localized(offerDoc, locale).texts : undefined;
  if (promotion.success) {
    const p = promotion.data;
    offer = {
      enabled: activePromotion(p, path) ? "true" : "false",
      title: p.title[locale],
      description: p.description[locale],
      button: p.button[locale],
      href: p.href,
      image: p.image,
      percent: String(p.percent),
      end: p.end,
    };
  }

  return (
    <AppearanceProvider
      value={
        appearance.success ? appearance.data : { logo: "", season: "auto" }
      }
    >
      <CmsContactProvider value={contacts}>
        <HtmlLang locale={locale} />
        <CmsAnalyticsEvents />
        <div
          className="flex min-h-full min-w-0 flex-col overflow-x-clip"
          style={
            appearance.success
              ? ({
                  "--brand": appearance.data.brand,
                  "--background": appearance.data.background,
                } as React.CSSProperties)
              : undefined
          }
        >
          <Navbar locale={locale} nav={t.nav} offer={offer} />
          <main className="flex-1">
            <CmsBanners locale={locale} />
            {children}
          </main>
          <Footer locale={locale} nav={t.nav} footer={t.footer} />
        </div>
      </CmsContactProvider>
    </AppearanceProvider>
  );
}
