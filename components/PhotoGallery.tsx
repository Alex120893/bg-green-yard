"use client";

import Image from "next/image";
import PhotoSwipeLightbox from "photoswipe/lightbox";
import { Fragment, useEffect, useRef, useState } from "react";
import { GalleryVideo } from "@/components/GalleryVideo";
import type { Locale } from "@/lib/i18n";
import { galleryCategories, galleryMessages, type GalleryCategory, type GalleryPhoto } from "@/lib/gallery";
import "photoswipe/style.css";
import styles from "./PhotoGallery.module.css";

export function PhotoGallery({ photos, locale, preview = false, videos = [] }: { photos: GalleryPhoto[]; locale: Locale; preview?: boolean; videos?: string[] }) {
  const t = galleryMessages[locale];
  const [category, setCategory] = useState<GalleryCategory>("all");
  const [limit, setLimit] = useState(6);
  const grid = useRef<HTMLDivElement>(null);
  const filtered = photos.filter(photo => category === "all" || photo.categories.includes(category));
  const visible = preview ? filtered : filtered.slice(0, limit);
  const visibleVideos = !preview && category === "all" ? videos : [];

  function videoCard(src: string, index: number) {
    return <div key={src} className={styles.video} data-gallery-video>
      <GalleryVideo src={src} label={`${locale === "bg" ? "Клип от нашата работа" : "Video of our work"} ${index + 1}`} />
    </div>;
  }

  useEffect(() => {
    if (!grid.current) return;
    const lightbox = new PhotoSwipeLightbox({
      gallery: grid.current,
      children: "a[data-pswp-width]",
      pswpModule: () => import("photoswipe"),
      bgOpacity: 0.97,
      initialZoomLevel: "fit",
      pinchToClose: false,
      padding: { top: 64, bottom: 32, left: 12, right: 12 },
      showHideAnimationType: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "none" : "zoom",
      closeTitle: t.close,
      zoomTitle: t.zoom,
      arrowPrevTitle: t.previous,
      arrowNextTitle: t.next,
      errorMsg: t.error,
      indexIndicatorSep: " / ",
    });
    let scrollY = 0;
    let previousOverflow = "";
    let opened = false;
    lightbox.on("beforeOpen", () => {
      opened = true;
      scrollY = window.scrollY;
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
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
    return () => { lightbox.destroy(); };
  }, [t]);

  function loadMore() {
    const firstNewPhoto = grid.current?.querySelectorAll<HTMLAnchorElement>("a[data-pswp-width]").length ?? 0;
    setLimit(value => value + 6);
    // Keep keyboard focus in the gallery when the last load-more button disappears.
    requestAnimationFrame(() => {
      grid.current?.querySelectorAll<HTMLAnchorElement>("a[data-pswp-width]")[firstNewPhoto]?.focus({ preventScroll: true });
    });
  }

  return (
    <div className={styles.gallery}>
      {!preview && <>
        <div className={styles.filters} role="group" aria-label={locale === "bg" ? "Категории снимки" : "Photo categories"}>
          {galleryCategories.map(key => <button key={key} type="button" aria-pressed={category === key} onClick={() => { setCategory(key); setLimit(6); }} className={styles.filter}>{t.categories[key]}</button>)}
        </div>
        <div className={styles.summary}>
          <p>{t.hint}</p>
          <p role="status" aria-live="polite">{visible.length} / {filtered.length} {t.count}{visibleVideos.length > 0 && ` · ${visibleVideos.length} ${locale === "bg" ? "клипа" : "videos"}`}</p>
        </div>
      </>}
      <div className={styles.grid} ref={grid}>
        {visible.map((photo, i) => <Fragment key={`${category}-${photo.src}`}><a
          href={photo.src}
          data-pswp-width={photo.width}
          data-pswp-height={photo.height}
          data-cropped="true"
          className={styles.photo}
          aria-label={`${t.open}: ${photo.alt[locale]}`}
          style={{ animationDelay: `${(i % 6) * 45}ms` }}
        >
          <Image src={photo.src} alt={photo.alt[locale]} width={photo.width} height={photo.height} sizes="(min-width: 1200px) 365px, (min-width: 1024px) 33vw, 50vw" className={styles.image} />
        </a>
          {visibleVideos[i] && videoCard(visibleVideos[i], i)}
        </Fragment>)}
        {visibleVideos.slice(visible.length).map((src, i) => videoCard(src, visible.length + i))}
      </div>
      {!preview && filtered.length === 0 && <p className={styles.empty}>{t.empty}</p>}
      {!preview && limit < filtered.length && <div className={styles.loadMore}><button type="button" onClick={loadMore}>{t.more}<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 5v14M5 12h14" /></svg></button></div>}
    </div>
  );
}
