"use client";

import { useWinterSeason } from "@/components/useWinterSeason";
import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/i18n";

// Restyle the original hero without adding content or another introduction.
export function VideoHero({
  locale,
  eyebrow,
  title,
  lead,
  ctaPrimary,
  ctaSecondary,
  stats,
  editorOverride,
}: {
  editorOverride?: {
    title: string;
    lead: string;
    button: string;
    href: string;
    image: string;
  };
  locale: Locale;
  eyebrow: string;
  title: string;
  lead: string;
  ctaPrimary: string;
  ctaSecondary: string;
  stats: { value: string; label: string }[];
}) {
  const winter = useWinterSeason();
  const bg = locale === "bg";
  const winterTitle = bg
    ? "Снегопочистване и зимна поддръжка в София"
    : "Snow removal and winter maintenance in Sofia";
  return (
    <section
      className="garden-block garden-block-cream garden-story"
      aria-labelledby="home-title"
    >
      <div className="garden-story-inner">
        <div className="garden-story-copy">
          <p className="garden-eyebrow">
            {winter
              ? bg
                ? "Снегопочистване и зимна поддръжка"
                : "Snow removal & winter maintenance"
              : eyebrow}
          </p>
          <h1 id="home-title">
            {editorOverride?.title || (winter ? winterTitle : title)}
          </h1>
          <span className="copper-rule" aria-hidden="true" />
          <p className="garden-story-lead">
            {editorOverride?.lead ||
              (winter
                ? bg
                  ? "Професионално снегопочистване на комплекси, паркинги и алеи в София. Заявете оглед и индивидуална оферта за вашия обект."
                  : "Professional snow removal for residential complexes, car parks and paths in Sofia. Request a site visit and a tailored quote."
                : lead)}
          </p>
          <div className="garden-story-actions">
            <Link
              href={
                editorOverride?.href ||
                (winter ? "/bg/snegopochistvane-sofia" : `/${locale}/services`)
              }
              className="garden-button"
            >
              {editorOverride?.button ||
                (winter
                  ? bg
                    ? "Повече за услугата"
                    : "Snow removal services (BG)"
                  : ctaPrimary)}
            </Link>
            <Link href={`/${locale}/contact`} className="garden-text-link">
              {ctaSecondary}
            </Link>
          </div>
          {!winter && (
            <div className="garden-stats">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {editorOverride?.image ? (
          <Image
            src={editorOverride.image}
            alt={editorOverride.title || title}
            width={1600}
            height={1000}
            className="garden-story-video"
            sizes="(min-width:768px) 60vw,100vw"
            unoptimized={editorOverride.image.startsWith("/media/")}
          />
        ) : (
          <video
            key={winter ? "winter" : "garden"}
            autoPlay
            muted
            loop
            poster={
              editorOverride?.image || (winter ? "/snow.jpg" : "/garden.jpg")
            }
            playsInline
            className="garden-story-video"
            aria-label={
              winter
                ? winterTitle
                : bg
                  ? "Нашата работа в градината"
                  : "Our landscaping work"
            }
          >
            <source
              src={winter ? "/video_2026-11-14_17-19-55.mp4" : "/main.mp4"}
              type="video/mp4"
            />
          </video>
        )}
      </div>
    </section>
  );
}
