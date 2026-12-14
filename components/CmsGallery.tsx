import { PhotoGallery } from "./PhotoGallery";
import { galleryPhotos } from "@/lib/gallery";
import { publicContent } from "@/lib/cms/public";
import type { Locale } from "@/lib/i18n";
export async function CmsGallery({
  locale,
  preview = false,
}: {
  locale: Locale;
  preview?: boolean;
}) {
  const { media, categories, documents } = await publicContent();
  // An imported document signals initialization, including intentionally empty galleries.
  const initialized = media.length > 0 || documents.length > 0;
  if (!initialized)
    return (
      <PhotoGallery
        photos={preview ? galleryPhotos.slice(0, 6) : galleryPhotos}
        locale={locale}
        preview={preview}
        videos={
          preview
            ? []
            : [
                "/1000011543.mp4",
                "/main.mp4",
                "/video_2026-08-30_16-37-08.mp4",
                "/video_2026-08-30_16-38-53.mp4",
                "/video_2026-08-30_16-39-03.mp4",
                "/video_2026-08-30_16-39-15.mp4",
                "/video_2026-08-30_16-39-18.mp4",
                "/video_2026-08-30_16-39-22.mp4",
              ]
        }
      />
    );
  const photos = media
    .filter((m) => m.kind === "image" && (!preview || m.featured_home))
    .map((m) => ({
      src: m.source_path,
      width: m.width || 1200,
      height: m.height || 900,
      categories: [
        categories.find((c) => c.id === m.category_id)?.slug || "uncategorized",
      ],
      alt: {
        bg: m.title_bg || m.description_bg,
        en: m.title_en || m.description_en,
      },
      sortOrder: m.sort_order,
    }));
  const videos = preview
    ? []
    : media
        .filter((m) => m.kind === "video")
        .map((m) => ({
          src: m.source_path,
          poster: m.poster_path || undefined,
          category: categories.find((c) => c.id === m.category_id)?.slug,
          sortOrder: m.sort_order,
        }));
  return (
    <PhotoGallery
      photos={photos}
      locale={locale}
      preview={preview}
      videos={videos}
      categories={categories.map((c) => ({
        slug: c.slug,
        title: locale === "bg" ? c.title_bg : c.title_en,
      }))}
    />
  );
}
