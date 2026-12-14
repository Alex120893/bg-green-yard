import { applyPageSeo } from "@/lib/cms/seo";
import { publicContent } from "@/lib/cms/public";
import { cmsMessages } from "@/lib/cms/messages";
import Link from "next/link";
import type { Metadata } from "next";
import { CmsGallery } from "@/components/CmsGallery";
import { Reveal } from "@/components/Reveal";
import { isLocale } from "@/lib/i18n";
import { galleryMessages, galleryPhotos } from "@/lib/gallery";
import { PRODUCTION_SITE_ORIGIN } from "@/lib/site";

async function originalPageMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: loc } = await params;
  const locale = isLocale(loc) ? loc : "bg";
  const t = await cmsMessages(locale);
  const title = `${t.gallery.title} | BG GREEN YARD`;
  const url = `${PRODUCTION_SITE_ORIGIN}/${locale}/gallery`;
  const images = [
    {
      url: `${PRODUCTION_SITE_ORIGIN}${galleryPhotos[0].src}`,
      width: galleryPhotos[0].width,
      height: galleryPhotos[0].height,
      alt: galleryPhotos[0].alt[locale],
    },
  ];
  return {
    title,
    description: t.gallery.subtitle,
    alternates: {
      canonical: url,
      languages: {
        bg: `${PRODUCTION_SITE_ORIGIN}/bg/gallery`,
        en: `${PRODUCTION_SITE_ORIGIN}/en/gallery`,
      },
    },
    openGraph: {
      title,
      description: t.gallery.subtitle,
      url,
      type: "website",
      locale: locale === "bg" ? "bg_BG" : "en_US",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: t.gallery.subtitle,
      images,
    },
  };
}

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: loc } = await params;
  const locale = isLocale(loc) ? loc : "bg";
  const t = await cmsMessages(locale);
  const g = galleryMessages[locale];
  const url = `${PRODUCTION_SITE_ORIGIN}/${locale}/gallery`;
  const { media, documents } = await publicContent();
  const schemaPhotos =
    media.length || documents.length
      ? media
          .filter((m) => m.kind === "image")
          .map((m) => ({
            src: m.source_path,
            width: m.width || 1200,
            height: m.height || 900,
            alt: { bg: m.title_bg, en: m.title_en },
          }))
      : galleryPhotos;
  const schema = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: t.gallery.title,
    description: t.gallery.subtitle,
    url,
    inLanguage: locale,
    image: schemaPhotos.map((photo) => ({
      "@type": "ImageObject",
      contentUrl: `${PRODUCTION_SITE_ORIGIN}${photo.src}`,
      name: photo.alt[locale],
      caption: photo.alt[locale],
      width: photo.width,
      height: photo.height,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <section className="garden-block garden-block-cream relative overflow-hidden py-14 md:py-20">
        <div className="relative z-10 mx-auto max-w-6xl px-4 text-center md:px-6">
          <Reveal>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-brand">
              BG GREEN YARD · {locale === "bg" ? "Нашата работа" : "Our work"}
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-6xl">
              {t.gallery.title}
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
              {t.gallery.subtitle}
            </p>
            <div
              className="mx-auto mt-7 h-1 w-14 rounded-full bg-brand/50"
              aria-hidden="true"
            />
          </Reveal>
        </div>
      </section>
      <section
        className="garden-block garden-block-sage py-10 md:py-14"
        aria-label={t.gallery.title}
      >
        <div className="relative z-10 mx-auto max-w-6xl px-4 md:px-6">
          <CmsGallery locale={locale} />
        </div>
      </section>
      <section className="garden-block garden-block-forest py-16 md:py-24">
        <div className="relative z-10 mx-auto max-w-3xl px-4 text-center md:px-6">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {g.cta}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-white/80">
            {g.ctaBody}
          </p>
          <Link
            href={`/${locale}/contact`}
            className="mt-8 inline-flex min-h-12 items-center gap-5 rounded-full bg-[#faf8e9] px-8 py-4 font-bold text-brand transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {g.quote}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M6 18 18 6M6 6h12v12" />
            </svg>
          </Link>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(
  ...args: Parameters<typeof originalPageMetadata>
): Promise<Metadata> {
  return applyPageSeo(await originalPageMetadata(...args));
}
