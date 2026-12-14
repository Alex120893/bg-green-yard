import "server-only";
import { galleryPhotos } from "@/lib/gallery";
import { posts } from "@/lib/seo-pages";
import { CONTACT } from "@/lib/contact";
import { requireAdmin } from "./server";
import { contentSchema } from "./model";
const services = [
  [
    "landscaping",
    "Озеленяване",
    "Landscaping",
    "/bg/ozelenyavane-sofia",
    "/images/gallery/ozelenyavane-gradina-sofia-01.jpg",
  ],
  [
    "lighting",
    "Градинско осветление",
    "Garden lighting",
    "/bg/gradinsko-osvetlenie-sofia",
    "/images/garden-lighting.webp",
  ],
  [
    "irrigation",
    "Поливни системи",
    "Irrigation systems",
    "/bg/polivni-sistemi-sofia",
    "/images/gallery/trevna-plosht-sofia.jpg",
  ],
  [
    "snow",
    "Зимна поддръжка и снегопочистване",
    "Winter maintenance and snow removal",
    "/bg/snegopochistvane-sofia",
    "/snow.jpg",
  ],
];
export async function seedCms() {
  const { db } = await requireAdmin();
  try {
    return await importExistingContent(db);
  } catch (error) {
    // Log only a database error code, never SQL details, rows or credentials.
    const code =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : "unknown";
    console.error(
      "CMS import failed",
      /^[A-Z0-9]{3,12}$/.test(code) ? code : "unknown",
    );
    throw error;
  }
}

export async function importExistingContent(
  db: Awaited<ReturnType<typeof requireAdmin>>["db"],
) {
  const cats = await db.from("cms_categories").select("*");
  if (cats.error) throw cats.error;
  const media = await db.from("cms_media").select("source_path");
  if (media.error) throw media.error;
  const sources = new Set(media.data.map((m) => m.source_path));
  const photos = galleryPhotos
    .map((p, i) => ({
      kind: "image",
      source_path: p.src,
      width: p.width,
      height: p.height,
      title_bg: p.alt.bg,
      title_en: p.alt.en,
      published: true,
      featured_home: i < 6,
      sort_order: i * 2,
      category_id:
        cats.data.find((c) => c.slug === p.categories[0])?.id ?? null,
    }))
    .filter((p) => !sources.has(p.source_path));
  const videos = [
    "1000011543",
    "main",
    "video_2026-08-30_16-37-08",
    "video_2026-08-30_16-38-53",
    "video_2026-08-30_16-39-03",
    "video_2026-08-30_16-39-15",
    "video_2026-08-30_16-39-18",
    "video_2026-08-30_16-39-22",
  ]
    .map((v, i) => ({
      kind: "video",
      source_path: `/${v}.mp4`,
      poster_path: `/images/gallery/video-posters/${v}.jpg`,
      title_bg: `Клип ${i + 1}`,
      title_en: `Video ${i + 1}`,
      published: true,
      featured_home: false,
      sort_order: i * 2 + 1,
    }))
    .filter((v) => !sources.has(v.source_path));
  if (photos.length || videos.length) {
    const r = await db
      .from("cms_media")
      .insert([...photos, ...videos], { defaultToNull: false });
    if (r.error) throw r.error;
  }
  const existing = await db.from("cms_documents").select("kind,slug");
  if (existing.error) throw existing.error;
  const has = new Set(existing.data.map((d) => `${d.kind}:${d.slug}`));
  const docs = posts
    .map((p, i) => ({
      kind: "post",
      slug: p.slug,
      content_bg: contentSchema.parse({
        title: p.title,
        description: p.description,
        image: p.image,
        imageAlt: p.imageAlt,
        body: [
          ...p.body,
          ...(p.sections ?? []).flatMap((s) => [s.title, ...s.paragraphs]),
        ],
      }),
      content_en: contentSchema.parse({}),
      seo_title_bg: p.title,
      seo_description_bg: p.description,
      published: true,
      sort_order: i,
    }))
    .filter((p) => !has.has(`post:${p.slug}`));
  for (const [i, s] of services.entries())
    if (!has.has(`service:${s[0]}`))
      docs.push({
        kind: "service",
        slug: s[0],
        content_bg: contentSchema.parse({
          title: s[1],
          href: s[3],
          image: s[4],
        }),
        content_en: contentSchema.parse({
          title: s[2],
          href: s[3],
          image: s[4],
        }),
        seo_title_bg: "",
        seo_description_bg: "",
        published: true,
        sort_order: i,
      });
  if (!has.has("settings:contacts"))
    docs.push({
      kind: "settings",
      slug: "contacts",
      content_bg: contentSchema.parse({ contact: CONTACT }),
      content_en: contentSchema.parse({ contact: CONTACT }),
      seo_title_bg: "",
      seo_description_bg: "",
      published: true,
      sort_order: 0,
    });
  if (docs.length) {
    const r = await db.from("cms_documents").insert(docs);
    if (r.error) throw r.error;
  }
  return {
    photos: photos.length,
    videos: videos.length,
    documents: docs.length,
  };
}
