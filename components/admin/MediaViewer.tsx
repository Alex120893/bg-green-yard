"use client";
/* eslint-disable @next/next/no-img-element -- original uncropped authenticated media */
import { useEffect, useRef } from "react";
import type { CmsMedia } from "@/lib/cms/model";
import type { AdminLanguage } from "./ManagementWorkspace";
import styles from "./admin.module.css";
export function MediaViewer({
  items,
  index,
  onChange,
  onClose,
  lang,
}: {
  items: CmsMedia[];
  index: number;
  onChange: (i: number) => void;
  onClose: () => void;
  lang: AdminLanguage;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const item = items[index];
  useEffect(() => {
    const old = document.body.style.overflow,
      focus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = old;
      focus?.focus();
    };
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % items.length);
      if (e.key === "ArrowLeft")
        onChange((index - 1 + items.length) % items.length);
      if (e.key === "Tab") {
        const all = Array.from(
          dialog.current?.querySelectorAll<HTMLElement>(
            "button,video,a[href]",
          ) || [],
        );
        if (
          e.shiftKey &&
          (document.activeElement === all[0] ||
            document.activeElement === dialog.current)
        ) {
          e.preventDefault();
          all.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === all.at(-1)) {
          e.preventDefault();
          all[0]?.focus();
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, items.length, onChange, onClose]);
  if (!item) return null;
  return (
    <div
      className={styles.mediaViewer}
      data-top-preview
      role="dialog"
      aria-modal="true"
      aria-label={lang === "bg" ? "Преглед на материал" : "Просмотр материала"}
      tabIndex={-1}
      ref={dialog}
    >
      <header>
        <span>
          {index + 1} / {items.length}
        </span>
        <strong>
          {lang === "bg" ? item.title_bg : item.title_en || item.title_bg}
        </strong>
        <button onClick={onClose}>
          {lang === "bg" ? "Затвори" : "Закрыть"} ×
        </button>
      </header>
      {item.kind === "video" ? (
        <video
          key={item.id}
          src={item.source_path}
          poster={item.poster_path || undefined}
          controls
          playsInline
          autoPlay={false}
        />
      ) : (
        <img src={item.source_path} alt={item.alt_bg || item.title_bg} />
      )}
      <footer>
        <button
          disabled={items.length < 2}
          aria-label={
            lang === "bg" ? "Предишен материал" : "Предыдущий материал"
          }
          onClick={() => onChange((index - 1 + items.length) % items.length)}
        >
          ←
        </button>
        <span>
          {lang === "bg" ? "Оригинал без изрязване" : "Оригинал без обрезания"}
        </span>
        <button
          disabled={items.length < 2}
          aria-label={lang === "bg" ? "Следващ материал" : "Следующий материал"}
          onClick={() => onChange((index + 1) % items.length)}
        >
          →
        </button>
      </footer>
    </div>
  );
}
