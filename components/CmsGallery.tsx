import { systemClient, configured } from "@/lib/cms/server";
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
  let albums: { id: string; title_bg: string; title_en: string }[] = [];
  let memberships: { album_id: string; media_id: string }[] = [];
  if (configured()) {
    try {
      const db = systemClient();
      const [a, m] = await Promise.all([
        db
          .from("cms_albums")
          .select("id,title_bg,title_en")
          .is("deleted_at", null)
          .order("sort_order"),
        db.from("cms_album_media").select("album_id,media_id"),
      ]);
      if (!a.error && !m.error) {
        albums = a.data;
        memberships = m.data;
      }
    } catch {
      /* Preserve gallery if albums are unavailable. */
    }
  }
  const photos = media
    .filter((m) => m.kind === "image" && (!preview || m.featured_home))
    .map((m) => ({
      src: m.source_path,
      albumIds: memberships
        .filter((link) => link.media_id === m.id)
        .map((link) => link.album_id),
      width: m.width || 1200,
      height: m.height || 900,
      categories: [
        categories.find((c) => c.id === m.category_id)?.slug || "uncategorized",
      ],
      alt: {
        bg: m.alt_bg || m.title_bg || m.description_bg,
        en: m.alt_en || m.title_en || m.description_en,
      },
      sortOrder: m.sort_order,
    }));
  const videos = preview
    ? []
    : media
        .filter((m) => m.kind === "video")
        .map((m) => ({
          src: m.source_path,
          albumIds: memberships
            .filter((link) => link.media_id === m.id)
            .map((link) => link.album_id),
          poster: m.poster_path || undefined,
          category: categories.find((c) => c.id === m.category_id)?.slug,
          sortOrder: m.sort_order,
        }));
  return (
    <PhotoGallery
      albums={albums.map((a) => ({
        id: a.id,
        title: locale === "bg" ? a.title_bg : a.title_en,
      }))}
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
