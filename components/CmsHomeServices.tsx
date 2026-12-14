import Image from "next/image";
import Link from "next/link";
import { HomeLandscaping } from "./HomeLandscaping";
import { GardenLighting } from "./GardenLighting";
import { GardenIrrigation } from "./GardenIrrigation";
import { WinterMaintenance } from "./WinterMaintenance";
import { publicContent, localized } from "@/lib/cms/public";
import type { Locale } from "@/lib/i18n";
import type { Content } from "@/lib/cms/model";
import styles from "./GardenLighting.module.css";
const defaults: Record<
  string,
  React.ComponentType<{ locale: Locale; content?: Partial<Content> }>
> = {
  landscaping: HomeLandscaping,
  lighting: GardenLighting,
  irrigation: GardenIrrigation,
  snow: WinterMaintenance,
};
const titles: Record<string, [string, string]> = {
  landscaping: ["Озеленяване", "Landscaping"],
  lighting: ["Градинско осветление", "Garden lighting"],
  irrigation: ["Поливни системи", "Irrigation systems"],
  snow: [
    "Зимна поддръжка и снегопочистване",
    "Winter maintenance and snow removal",
  ],
};
const images: Record<string, string> = {
  landscaping: "/images/gallery/ozelenyavane-gradina-sofia-01.jpg",
  lighting: "/images/garden-lighting.webp",
  irrigation: "/images/gallery/trevna-plosht-sofia.jpg",
  snow: "/snow.jpg",
};
export function CmsServiceCard({
  content: c,
  locale,
  id,
}: {
  content: Content;
  locale: Locale;
  id: string;
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.card}>
        {c.image && (
          <div className={styles.photo}>
            <Image
              src={c.image}
              alt={c.imageAlt || c.title}
              fill
              sizes="(min-width:768px) 60vw,100vw"
              className="object-cover"
              unoptimized={c.image.startsWith("/media/")}
            />
          </div>
        )}
        <div className={styles.panel}>
          <svg
            className={styles.icon}
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="M24 44V24M24 30C9 30 5 20 6 9c12 0 21 5 18 21Zm0-7C23 9 32 3 43 3c0 12-6 21-19 20Z" />
          </svg>
          <div>
            <h2 id={id}>{c.title}</h2>
            {c.subtitle && <p className="!font-semibold">{c.subtitle}</p>}
            <p>{c.description}</p>
            {c.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <ul>
              {c.features.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>
            <div className={styles.actions}>
              <Link href={`/${locale}/contact`} className="garden-button">
                {locale === "bg" ? "Заявете оферта" : "Request a quote"}
              </Link>
              {c.href && (
                <Link className={styles.more} href={c.href}>
                  {locale === "bg"
                    ? "Повече за услугата"
                    : "Explore the service"}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export async function CmsHomeServices({ locale }: { locale: Locale }) {
  const { documents } = await publicContent();
  const services = documents.filter((d) => d.kind === "service");
  if (!services.length)
    return (
      <>
        <HomeLandscaping locale={locale} />
        <GardenLighting locale={locale} />
        <GardenIrrigation locale={locale} />
        <WinterMaintenance locale={locale} />
      </>
    );
  return services
    .filter((d) => d.published)
    .map((d) => {
      const c = localized(d, locale);
      const Original = defaults[d.slug];
      if (Original)
        return (
          <Original
            key={d.id}
            locale={locale}
            content={{
              ...c,
              title:
                c.title === titles[d.slug]?.[locale === "bg" ? 0 : 1]
                  ? undefined
                  : c.title,
              image: c.image === images[d.slug] ? undefined : c.image,
            }}
          />
        );
      return c.title ? (
        <CmsServiceCard
          key={d.id}
          content={{ ...c, href: c.href || `/${locale}/services/${d.slug}` }}
          locale={locale}
          id={`cms-service-${d.slug}`}
        />
      ) : null;
    });
}
