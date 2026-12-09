"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "@/lib/i18n";
import styles from "./GardenLighting.module.css";

export function LandscapingVideo({ locale }: { locale: Locale }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.1 });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video ref={videoRef} className={styles.video} muted loop playsInline preload="none" poster="/garden.jpg" aria-label={locale === "bg" ? "Нашата работа по озеленяване" : "Our landscaping work"}>
      <source src="/main.mp4" type="video/mp4" />
      {locale === "bg" ? "Вашият браузър не поддържа видео." : "Your browser does not support video."}
    </video>
  );
}
