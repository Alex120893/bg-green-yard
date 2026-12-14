"use client";

import Image from "next/image";
import PhotoSwipeLightbox from "photoswipe/lightbox";
import { configureVideoLightbox } from "@/lib/gallery-video-lightbox";
import { useEffect, useRef, useState } from "react";
import { GalleryVideo } from "@/components/GalleryVideo";
import type { Locale } from "@/lib/i18n";
import { galleryCategories, galleryMessages } from "@/lib/gallery";
import "photoswipe/style.css";
import styles from "./PhotoGallery.module.css";

type Photo = {
  src: string;
  width: number;
  height: number;
  categories: string[];
  alt: Record<Locale, string>;
  sortOrder?: number;
  albumIds?: string[];
};
type Video = {
  src: string;
  poster?: string;
  category?: string;
  sortOrder?: number;
  albumIds?: string[];
};
export function PhotoGallery({
  photos,
  locale,
  preview = false,
  videos = [],
  categories,
  albums = [],
}: {
  albums?: { id: string; title: string }[];
  photos: Photo[];
  locale: Locale;
  preview?: boolean;
  videos?: (string | Video)[];
  categories?: { slug: string; title: string }[];
}) {
  const t = galleryMessages[locale];
  const [category, setCategory] = useState("all");
  const [album, setAlbum] = useState("");
  const [limit, setLimit] = useState(6);
  const grid = useRef<HTMLDivElement>(null);
  const filtered = photos.filter(
    (photo) =>
      (category === "all" || photo.categories.includes(category)) &&
      (!album || photo.albumIds?.includes(album)),
  );
  const visible = preview ? filtered : filtered.slice(0, limit);
  const options = categories
    ? [{ slug: "all", title: t.categories.all }, ...categories]
    : galleryCategories.map((slug) => ({ slug, title: t.categories[slug] }));
  const visibleVideos = preview
    ? []
    : videos
        .map((v) => (typeof v === "string" ? { src: v } : v))
        .filter(
          (v) =>
            (category === "all" || v.category === category) &&
            (!album || v.albumIds?.includes(album)),
        );

  function videoCard(video: Video, index: number) {
    return (
      <div key={video.src} className={styles.video} data-gallery-video>
        <a
          href={video.src}
          data-pswp-type="video"
          data-gallery-media
          data-gallery-video-src={video.src}
          data-gallery-video-poster={
            video.poster ||
            (!video.src.startsWith("/media/")
              ? `/images/gallery/video-posters/${video.src
                  .split("/")
                  .pop()
                  ?.replace(/\.mp4$/, ".jpg")}`
              : "")
          }
          className={styles.expandVideo}
          aria-label={
            locale === "bg"
              ? "Отвори видеото на цял екран"
              : "Open video in fullscreen"
          }
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
          </svg>
        </a>
        <GalleryVideo
          src={video.src}
          poster={video.poster}
          label={`${locale === "bg" ? "Клип от нашата работа" : "Video of our work"} ${index + 1}`}
        />
      </div>
    );
  }

  useEffect(() => {
    if (!grid.current) return;
    const lightbox = new PhotoSwipeLightbox({
      gallery: grid.current,
      children: "a[data-gallery-media]",
      pswpModule: () => import("photoswipe"),
      bgOpacity: 0.97,
      initialZoomLevel: "fit",
      pinchToClose: false,
      padding: { top: 64, bottom: 32, left: 12, right: 12 },
      showHideAnimationType: window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
        ? "none"
        : "zoom",
      closeTitle: t.close,
      zoomTitle: t.zoom,
      arrowPrevTitle: t.previous,
      arrowNextTitle: t.next,
      errorMsg: t.error,
      indexIndicatorSep: " / ",
    });
    configureVideoLightbox(
      lightbox,
      locale === "bg" ? "Видео от BG GREEN YARD" : "BG GREEN YARD video",
    );
    let scrollY = 0;
    let previousOverflow = "";
    let opened = false;
    lightbox.on("beforeOpen", () => {
      opened = true;
      scrollY = window.scrollY;
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      grid.current?.querySelectorAll("video").forEach((video) => video.pause());
    });
    lightbox.on("afterInit", () => {
      const element = lightbox.pswp?.element;
      element?.setAttribute("aria-label", t.dialog);
      element?.setAttribute("aria-modal", "true");
      const counter = element?.querySelector(".pswp__counter");
      counter?.setAttribute("role", "status");
      counter?.setAttribute("aria-live", "polite");
    });
    lightbox.on("destroy", () => {
      if (opened) {
        document.body.style.overflow = previousOverflow;
        window.scrollTo(0, scrollY);
        opened = false;
      }
    });
    lightbox.init();
    return () => {
      lightbox.destroy();
    };
  }, [t, locale]);

  function loadMore() {
    const firstNewPhoto =
      grid.current?.querySelectorAll<HTMLAnchorElement>("a[data-pswp-width]")
        .length ?? 0;
    setLimit((value) => value + 6);
    // Keep keyboard focus in the gallery when the last load-more button disappears.
    requestAnimationFrame(() => {
      grid.current
        ?.querySelectorAll<HTMLAnchorElement>("a[data-pswp-width]")
        [firstNewPhoto]?.focus({ preventScroll: true });
    });
  }

  function photoCard(photo: Photo, i: number) {
    return (
      <a
        key={`${category}-${photo.src}`}
        href={photo.src}
        data-gallery-media
        data-pswp-width={photo.width}
        data-pswp-height={photo.height}
        data-cropped="true"
        className={styles.photo}
        aria-label={`${t.open}: ${photo.alt[locale]}`}
        style={{ animationDelay: `${(i % 6) * 45}ms` }}
      >
        <Image
          src={
            photo.src.startsWith("/media/")
              ? `${photo.src}?thumbnail=1`
              : photo.src
          }
          alt={photo.alt[locale]}
          width={photo.width}
          height={photo.height}
          sizes="(min-width: 1200px) 365px, (min-width: 1024px) 33vw, 50vw"
          className={styles.image}
          unoptimized={photo.src.startsWith("/media/")}
        />
      </a>
    );
  }
  const items = categories
    ? [
        ...visible.map((photo, i) => ({
          key: photo.src,
          order: photo.sortOrder ?? i,
          node: photoCard(photo, i),
        })),
        ...visibleVideos.map((video, i) => ({
          key: video.src,
          order: video.sortOrder ?? i,
          node: videoCard(video, i),
        })),
      ].sort((a, b) => a.order - b.order)
    : visible
        .flatMap((photo, i) => [
          { key: photo.src, node: photoCard(photo, i) },
          ...(visibleVideos[i]
            ? [
                {
                  key: visibleVideos[i].src,
                  node: videoCard(visibleVideos[i], i),
                },
              ]
            : []),
        ])
        .concat(
          visibleVideos
            .slice(visible.length)
            .map((video, i) => ({ key: video.src, node: videoCard(video, i) })),
        );

  return (
    <div className={styles.gallery}>
      {!preview && (
        <>
          {albums.length > 0 && (
            <label className="mb-5 block text-sm font-semibold text-brand">
              {locale === "bg" ? "Албум" : "Album"}
              <select
                className="ml-3 rounded-full border border-brand/20 bg-white px-4 py-2"
                value={album}
                onChange={(e) => {
                  setAlbum(e.target.value);
                  setLimit(6);
                }}
              >
                <option value="">
                  {locale === "bg" ? "Всички албуми" : "All albums"}
                </option>
                {albums.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div
            className={styles.filters}
            role="group"
            aria-label={
              locale === "bg" ? "Категории снимки" : "Photo categories"
            }
          >
            {options.map(({ slug, title }) => (
              <button
                key={slug}
                type="button"
                aria-pressed={category === slug}
                onClick={() => {
                  setCategory(slug);
                  setLimit(6);
                }}
                className={styles.filter}
              >
                {title}
              </button>
            ))}
          </div>
          <div className={styles.summary}>
            <p>{t.hint}</p>
            <p role="status" aria-live="polite">
              {visible.length} / {filtered.length} {t.count}
              {visibleVideos.length > 0 &&
                ` · ${visibleVideos.length} ${locale === "bg" ? "клипа" : "videos"}`}
            </p>
          </div>
        </>
      )}
      <div className={styles.grid} ref={grid}>
        {items.map((item) => item.node)}
      </div>
      {!preview && filtered.length === 0 && visibleVideos.length === 0 && (
        <p className={styles.empty}>{t.empty}</p>
      )}
      {!preview && limit < filtered.length && (
        <div className={styles.loadMore}>
          <button type="button" onClick={loadMore}>
            {t.more}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
