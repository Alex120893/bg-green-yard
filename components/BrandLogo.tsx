"use client";
/* eslint-disable @next/next/no-img-element -- authenticated CMS logo URL */
import { useAppearance } from "./CmsContactContext";
import styles from "@/components/WinterHeader.module.css";

export function BrandLogo({
  english = false,
  winter = false,
}: {
  english?: boolean;
  winter?: boolean;
}) {
  const { logo } = useAppearance();
  if (logo)
    return (
      <span className="brand-logo">
        <img
          src={logo}
          alt="BG GREEN YARD"
          style={{
            maxWidth: 240,
            maxHeight: 80,
            width: "auto",
            objectFit: "contain",
          }}
        />
      </span>
    );
  return (
    <span className="brand-logo">
      <svg viewBox="0 0 68 64" fill="none" aria-hidden="true">
        <path d="M30 57C26 28 42 9 65 3 63 28 49 44 33 49Z" fill="#91c92c" />
        <path d="M26 54C7 49 4 35 5 24 22 28 30 39 26 54Z" fill="#78b92c" />
        <path
          d="M29 61C30 44 40 29 53 16M28 59 13 36"
          stroke="#c4df73"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      <span>
        <span className="brand-logo-name">
          BG GREEN{" "}
          <span>
            YAR
            <span className={styles.lastLetter}>
              D
              {winter && (
                <svg
                  className={styles.letterHat}
                  viewBox="0 0 36 28"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 22C6 15 8 7 16 3C22 0 30 5 32 15L27 16C26 10 23 8 21 10L25 22Z"
                    fill="#a91d30"
                  />
                  <path
                    d="M6 20C8 13 10 7 17 4C23 2 28 8 29 13L26 12C23 7 20 8 20 12L23 21Z"
                    fill="#d83949"
                  />
                  <path
                    d="M9 18C10 11 13 7 17 5C15 10 16 15 18 20"
                    stroke="#f77a81"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="m19 11 4 9m-11-8 1 7"
                    stroke="#ae2035"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M5 22H25"
                    stroke="#bacdcc"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M5 20H25"
                    stroke="#fffaf2"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  {[5, 8, 11, 14, 17, 20, 23, 25].map((x) => (
                    <circle
                      key={x}
                      cx={x}
                      cy={19.5 + (x % 2) * 0.5}
                      r="2"
                      fill="#fffdf7"
                    />
                  ))}
                  <circle cx="31" cy="17" r="4.5" fill="#d5e2dc" />
                  <circle cx="30.5" cy="16" r="3.7" fill="#fffaf2" />
                  <path
                    d="m28 14 1 1m3-2-.5 1m1 3 1 .5m-5 2 .5-1"
                    stroke="white"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </span>
          </span>
        </span>
        <span className="brand-logo-tagline">
          {english
            ? "LANDSCAPING · MAINTENANCE · GARDEN SOLUTIONS"
            : "ОЗЕЛЕНЯВАНЕ · ПОДДРЪЖКА · ГРАДИНСКИ РЕШЕНИЯ"}
        </span>
      </span>
    </span>
  );
}
