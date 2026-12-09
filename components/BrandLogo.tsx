import styles from "@/components/WinterHeader.module.css";

export function BrandLogo({ english = false, winter = false }: { english?: boolean; winter?: boolean }) {
  return (
    <span className="brand-logo">
      <svg viewBox={winter ? "0 -12 80 80" : "0 0 68 64"} fill="none" aria-hidden="true">
        <path d="M30 57C26 28 42 9 65 3 63 28 49 44 33 49Z" fill="#91c92c" />
        <path d="M26 54C7 49 4 35 5 24 22 28 30 39 26 54Z" fill="#78b92c" />
        <path d="M29 61C30 44 40 29 53 16M28 59 13 36" stroke="#c4df73" strokeWidth="1.6" strokeLinecap="round" />
        {winter && <g data-winter-hat="true">
          <g transform="translate(44, -9) rotate(25, 13, 17)">
            <path d="M3 15C3 3 23 3 23 15Z" fill="#d63629" />
            <path d="M5 11.5H21" stroke="#fff" strokeWidth="1.6" strokeDasharray="2 2" />
            <rect x="1" y="14" width="24" height="6" rx="3" fill="white" />
            <circle cx="13" cy="4" r="4" fill="white" />
          </g>
          <path d="M5 24C13 25 20 29 23 35C17 32 11 31 5 28Z" fill="white" />
        </g>}
      </svg>
      <span>
        <span className={`brand-logo-name${winter ? ` ${styles.frostedName}` : ""}`} data-snow-text={winter ? "BG GREEN YARD" : undefined}>BG GREEN <span>YARD</span></span>
        <span className="brand-logo-tagline">{english ? "LANDSCAPING · MAINTENANCE · GARDEN SOLUTIONS" : "ОЗЕЛЕНЯВАНЕ · ПОДДРЪЖКА · ГРАДИНСКИ РЕШЕНИЯ"}</span>
      </span>
    </span>
  );
}
