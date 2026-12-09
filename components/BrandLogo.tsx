export function BrandLogo({ english = false, winter = false }: { english?: boolean; winter?: boolean }) {
  return (
    <span className="brand-logo">
      <svg viewBox={winter ? "0 -12 80 80" : "0 0 68 64"} fill="none" aria-hidden="true">
        <path d="M30 57C26 28 42 9 65 3 63 28 49 44 33 49Z" fill="#91c92c" />
        <path d="M26 54C7 49 4 35 5 24 22 28 30 39 26 54Z" fill="#78b92c" />
        <path d="M29 61C30 44 40 29 53 16M28 59 13 36" stroke="#c4df73" strokeWidth="1.6" strokeLinecap="round" />
        {winter && <g data-winter-hat="true">
          <g transform="translate(45, -9) rotate(22, 12, 17)">
            <path d="M1 17C1 7 5 1 12 1C20 0 27 5 27 13L22 13C22 8 18 6 17 9L22 17Z" fill="#be293b" />
            <path d="M4 14C4 7 7 3 12 3C9 7 10 11 11 15Z" fill="#e6535d" />
            <path d="M3 16 21 16" stroke="#d9e2df" strokeWidth="7" strokeLinecap="round" />
            <path d="M3 14 21 14" stroke="#fffaf1" strokeWidth="5" strokeLinecap="round" />
            <circle cx="26" cy="14" r="4.5" fill="#fffaf1" />
            <circle cx="25" cy="13" r="2.5" fill="white" />
          </g>
          <path d="M5 24C13 25 20 29 23 35C17 32 11 31 5 28Z" fill="white" />
        </g>}
      </svg>
      <span>
        <span className="brand-logo-name">BG GREEN <span>YARD</span></span>
        <span className="brand-logo-tagline">{english ? "LANDSCAPING · MAINTENANCE · GARDEN SOLUTIONS" : "ОЗЕЛЕНЯВАНЕ · ПОДДРЪЖКА · ГРАДИНСКИ РЕШЕНИЯ"}</span>
      </span>
    </span>
  );
}
