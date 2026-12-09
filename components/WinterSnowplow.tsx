"use client";

import { type CSSProperties, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import styles from "@/components/WinterHeader.module.css";

/** Transparent illustrated SUV; no photograph or rectangular background. */
export function WinterSnowplow({ locale }: { locale: Locale }) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  return <span className={styles.plowTrack}>
    <span className={styles.clearedTrail} aria-hidden="true" />
    <span className={styles.plowConvoy} data-banner-visible={!bannerDismissed}>
      {!bannerDismissed && <span className={styles.towedBanner}>
      <span className={styles.clothSurface} aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => <span key={index} className={styles.clothSlice} style={{
          "--slice-left": `${index * 100 / 24}%`,
          "--slice-right": `${100 - (index + 1) * 100 / 24}%`,
          "--wave-height": `${(23 - index) / 23 * 7}px`,
          "--wave-delay": `${-index * .11}s`,
        } as CSSProperties}>
          <span>❄️ Професионално снегопочистване от BG GREEN YARD – бързо, надеждно и качествено!</span>
          <strong>📞 Свържете се с нас!</strong>
        </span>)}
      </span>
      <Link href={`/${locale}/contact`} className={styles.clothLink}>
        <span className="sr-only">❄️ Професионално снегопочистване от BG GREEN YARD – бързо, надеждно и качествено! 📞 Свържете се с нас!</span>
      </Link>
      <button type="button" className={styles.bannerClose} onClick={() => setBannerDismissed(true)} aria-label={locale === "bg" ? "Скрий рекламния флаг" : "Hide advertising flag"}>×</button>
      </span>}
    <svg className={styles.photoPlow} viewBox="0 0 180 82" fill="none" focusable="false" aria-hidden="true">
      <ellipse cx="86" cy="73" rx="78" ry="4" fill="#dcebef" opacity=".6" />
      <path d="M15 58V18q0-7 7-7h66l14 22h26q9 0 10 9v18H15Z" fill="#263a3c" stroke="#77928b" strokeWidth="1.5" />
      <path d="M24 16h32v17H24Zm38 0h23l11 17H62Z" fill="#9cc6d0" />
      <path d="m44 18-9 12h10l10-12m16 0-3 12h11l7-12" fill="#d8edf0" opacity=".65" />
      <path d="M22 38h76v19H22Z" fill="#304b43" />
      <path d="M62 35v23m38-22 8 21" stroke="#172d2a" strokeWidth="1.5" />
      <path d="M69 40h9" stroke="#c2d1c9" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 57h132v7H13Z" fill="#142526" />
      <path d="M119 39h16v8h-14Z" fill="#ffefb5" />
      <path d="m137 40 22-5v17l-21-6" fill="#fff2b8" opacity=".13" />
      <path d="M13 38h5v9h-5" fill="#df5d48" />
      <path d="M24 10h64" stroke="#0d2423" strokeWidth="3" />
      <path d="M25 9h60" stroke="#f4faf8" strokeWidth="3" strokeLinecap="round" />
      <path d="M73 6h8v5h-8Z" fill="#ffbb53" />
      <path d="M74 5h6" stroke="#ffe7a9" strokeWidth="2" />
      <path d="M28 61a14 14 0 0 1 28 0m43 0a14 14 0 0 1 28 0" stroke="#152a28" strokeWidth="5" />
      <rect x="24" y="36" width="72" height="22" rx="2" fill="#607d69" />
      <text x="60" y="45" textAnchor="middle" fill="#f1f6e7" fontSize="9" fontWeight="900" fontFamily="Arial, sans-serif">BG GREEN</text>
      <text x="60" y="55" textAnchor="middle" fill="#f1f6e7" fontSize="10" fontWeight="900" letterSpacing="2" fontFamily="Arial, sans-serif">YARD</text>
      {[42, 113].map(x => <g key={x}>
        <circle cx={x} cy="63" r="14" fill="#132023" stroke="#4b5b5c" strokeWidth="2" />
        <circle cx={x} cy="63" r="7" fill="#9aaeb0" />
        <g className={styles.plowWheel} style={{ transformOrigin: `${x}px 63px` }} stroke="#34494b" strokeWidth="1.8">
          <path d={`M${x - 5} 63h10m-5-5v10m-4-9 8 8m-8 0 8-8`} />
        </g>
      </g>)}
      <path d="m137 60 20-3" stroke="#839695" strokeWidth="4" />
      <path d="m153 39 19-5 4 34-21 5q-7-16-2-34Z" fill="#db8b32" stroke="#ffda86" strokeWidth="2" />
      <path d="m157 40 3 26m6-28 4 26" stroke="#f4bd5b" strokeWidth="2" />
      <path d="m155 71 22-5" stroke="#6a7470" strokeWidth="3" />
      <path d="M161 76q-1-10 7-12-1-10 6-10 1-10 8-6 6 4 7 28Z" fill="#f6fcff" />
      <g className={styles.plowSnow} fill="#fff">
        <circle cx="175" cy="52" r="2" /><circle cx="168" cy="47" r="1.5" /><circle cx="177" cy="42" r="1.2" />
      </g>
    </svg>
    </span>
  </span>;
}
