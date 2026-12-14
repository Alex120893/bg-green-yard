import { applyPageSeo } from "@/lib/cms/seo";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { publicContent, localized } from "@/lib/cms/public";
import { isLocale } from "@/lib/i18n";
import { PRODUCTION_SITE_ORIGIN } from "@/lib/site";
async function get(params: Promise<{ locale: string; slug: string }>) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const { documents } = await publicContent();
  const doc = documents.find(
    (d) => d.kind === "service" && d.slug === slug && d.published,
  );
  if (!doc) notFound();
  const c = localized(doc, locale);
  if (!c.title) notFound();
  return { locale, doc, c };
}
async function originalPageMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, doc, c } = await get(params);
  return {
    title: (locale === "bg" ? doc.seo_title_bg : doc.seo_title_en) || c.title,
    description:
      (locale === "bg" ? doc.seo_description_bg : doc.seo_description_en) ||
      c.description,
    alternates: {
      canonical: `${PRODUCTION_SITE_ORIGIN}/${locale}/services/${doc.slug}`,
    },
  };
}
export default async function Service({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, c } = await get(params);
  return (
    <article className="garden-block garden-block-cream px-4 py-16">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-4xl font-bold text-brand">{c.title}</h1>
        <p className="my-6 text-lg">{c.description}</p>
        {c.image && (
          <div className="relative my-8 aspect-video">
            <Image
              src={c.image}
              alt={c.imageAlt || c.title}
              fill
              sizes="100vw"
              className="rounded-3xl object-contain"
              unoptimized={c.image.startsWith("/media/")}
            />
          </div>
        )}
        {c.body.map((p, i) => (
          <p key={i} className="my-4 leading-relaxed">
            {p}
          </p>
        ))}
        <ul>
          {c.features.map((f) => (
            <li key={f}>✓ {f}</li>
          ))}
        </ul>
        <Link href={`/${locale}/contact`} className="garden-button mt-8">
          {locale === "bg" ? "Заявете оферта" : "Request a quote"}
        </Link>
      </div>
    </article>
  );
}

export async function generateMetadata(
  ...args: Parameters<typeof originalPageMetadata>
): Promise<Metadata> {
  return applyPageSeo(await originalPageMetadata(...args));
}
