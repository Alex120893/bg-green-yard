import { after } from "next/server";
import { deliverInquiryPush } from "./push";
import "server-only";
import { cache } from "react";
import { systemClient, configured } from "./server";
import {
  contentSchema,
  type CmsDocument,
  type CmsMedia,
  type Category,
} from "./model";
import { posts, type BlogPost } from "@/lib/seo-pages";
import type { Locale } from "@/lib/i18n";

// Server-only reads: never return draft bodies or client inquiries to browsers.
export const publicContent = cache(async () => {
  if (!configured())
    return {
      documents: [] as CmsDocument[],
      media: [] as CmsMedia[],
      categories: [] as Category[],
    };
  try {
    const db = systemClient();
    const [docs, media, categories] = await Promise.all([
      db.from("cms_documents").select("*").order("sort_order"),
      db
        .from("cms_media")
        .select("*")
        .eq("published", true)
        .order("sort_order"),
      db.from("cms_categories").select("*").order("sort_order"),
    ]);
    if (docs.error || media.error || categories.error)
      throw new Error("CMS read unavailable");
    return {
      documents: docs.data.map((d) =>
        d.deleted_at ? { ...d, published: false } : d,
      ) as CmsDocument[],
      media: media.data.filter((m) => !m.deleted_at) as CmsMedia[],
      categories: categories.data as Category[],
    };
  } catch {
    console.error("CMS unavailable; preserving bundled public content");
    return {
      documents: [] as CmsDocument[],
      media: [] as CmsMedia[],
      categories: [] as Category[],
    };
  }
});
export function localized(doc: CmsDocument, locale: Locale) {
  const parsed = contentSchema.safeParse(
    locale === "bg" ? doc.content_bg : doc.content_en,
  );
  return parsed.success ? parsed.data : contentSchema.parse({});
}
export async function cmsPosts(locale: Locale): Promise<BlogPost[]> {
  const { documents } = await publicContent();
  const overrides = documents.filter((d) => d.kind === "post");
  const known = new Set(overrides.map((d) => d.slug));
  const defaults =
    locale === "bg" ? posts.filter((p) => !known.has(p.slug)) : [];
  const live = overrides
    .filter((d) => d.published && localized(d, locale).title)
    .map((d) => {
      const c = localized(d, locale);
      const old = posts.find((p) => p.slug === d.slug);
      const sameBody =
        old &&
        JSON.stringify(c.body) ===
          JSON.stringify([
            ...old.body,
            ...(old.sections ?? []).flatMap((s) => [s.title, ...s.paragraphs]),
          ]);
      return {
        ...old,
        slug: d.slug,
        title: c.title,
        description: c.description,
        image: c.image || old?.image || "/garden.jpg",
        imageAlt: c.imageAlt || c.title,
        body: sameBody ? old.body : c.body,
        sections: sameBody ? old.sections : undefined,
        datePublished: old?.datePublished || d.created_at?.slice(0, 10),
        keywords: old?.keywords,
        seoTitle:
          (locale === "bg" ? d.seo_title_bg : d.seo_title_en) || c.title,
        seoDescription:
          (locale === "bg" ? d.seo_description_bg : d.seo_description_en) ||
          c.description,
        images: c.images,
      };
    });
  return [...live, ...defaults];
}
export async function recordInquiry(data: {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  source: "contact" | "calculator";
  estimate?: unknown;
}) {
  if (!configured()) return false;
  const r = await systemClient().from("cms_inquiries").insert(data);
  if (r.error) throw new Error("Inquiry persistence unavailable");
  after(async () => {
    await deliverInquiryPush();
  });
  return true;
}

export async function serviceOverride(slug: string, locale: Locale = "bg") {
  const { documents } = await publicContent();
  const doc = documents.find(
    (d) => d.kind === "service" && d.slug === slug && d.published,
  );
  if (!doc) return null;
  const c = localized(doc, locale);
  const defaults: Record<string, { title: string; image: string }> = {
    landscaping: {
      title: "Озеленяване",
      image: "/images/gallery/ozelenyavane-gradina-sofia-01.jpg",
    },
    lighting: {
      title: "Градинско осветление",
      image: "/images/garden-lighting.webp",
    },
    irrigation: {
      title: "Поливни системи",
      image: "/images/gallery/trevna-plosht-sofia.jpg",
    },
    snow: { title: "Зимна поддръжка и снегопочистване", image: "/snow.jpg" },
  };
  return {
    ...c,
    title: c.title === defaults[slug]?.title ? "" : c.title,
    image: c.image === defaults[slug]?.image ? "" : c.image,
    seoTitle: locale === "bg" ? doc.seo_title_bg : doc.seo_title_en,
    seoDescription:
      locale === "bg" ? doc.seo_description_bg : doc.seo_description_en,
  };
}
