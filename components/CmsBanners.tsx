import Link from "next/link";
import Image from "next/image";
import { publicContent, localized } from "@/lib/cms/public";
import type { Locale } from "@/lib/i18n";
export async function CmsBanners({ locale }: { locale: Locale }) {
  const { documents } = await publicContent();
  return documents
    .filter((d) => d.kind === "banner" && d.published)
    .map((d) => {
      const c = localized(d, locale);
      if (!c.title) return null;
      return (
        <aside
          key={d.id}
          className="garden-block garden-block-sage px-4 py-5 text-center"
        >
          <div className="mx-auto max-w-6xl">
            {c.image && (
              <div className="relative mx-auto mb-4 h-40 max-w-lg">
                <Image
                  src={c.image}
                  alt={c.imageAlt || c.title}
                  fill
                  className="object-contain"
                  unoptimized={c.image.startsWith("/media/")}
                />
              </div>
            )}
            <p className="text-xl font-bold text-brand">{c.title}</p>
            <p className="mt-2">{c.description}</p>
            {c.href && (
              <Link className="garden-button mt-3" href={c.href}>
                {c.subtitle ||
                  (locale === "bg" ? "Научете повече" : "Learn more")}
              </Link>
            )}
          </div>
        </aside>
      );
    });
}
