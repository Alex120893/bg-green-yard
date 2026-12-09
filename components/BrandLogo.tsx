import styles from "@/components/WinterHeader.module.css";

export function BrandLogo({ english = false, winter = false }: { english?: boolean; winter?: boolean }) {
  return (
    <span className="brand-logo">
      <svg viewBox="0 0 68 64" fill="none" aria-hidden="true">
        <path d="M30 57C26 28 42 9 65 3 63 28 49 44 33 49Z" fill="#91c92c" />
        <path d="M26 54C7 49 4 35 5 24 22 28 30 39 26 54Z" fill="#78b92c" />
        <path d="M29 61C30 44 40 29 53 16M28 59 13 36" stroke="#c4df73" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>
        <span className="brand-logo-name">BG GREEN <span>YAR<span className={styles.lastLetter}>D{winter && <svg className={styles.letterHat} viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <path d="M4 22C6 15 8 7 16 3C22 0 30 5 32 15L27 16C26 10 23 8 21 10L25 22Z" fill="#c82e3e" />
          <path d="M7 19C9 12 11 7 16 5C14 10 15 15 17 20Z" fill="#ed6270" />
          <path d="M5 22H25" stroke="#d3dfdf" strokeWidth="7" strokeLinecap="round" />
          <path d="M5 20H25" stroke="#fffaf2" strokeWidth="5" strokeLinecap="round" />
          <circle cx="31" cy="17" r="4.5" fill="#fffaf2" />
        </svg>}</span></span></span>
        <span className="brand-logo-tagline">{english ? "LANDSCAPING · MAINTENANCE · GARDEN SOLUTIONS" : "ОЗЕЛЕНЯВАНЕ · ПОДДРЪЖКА · ГРАДИНСКИ РЕШЕНИЯ"}</span>
      </span>
    </span>
  );
}
