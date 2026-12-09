export function BrandLogo({ english = false, winter = false }: { english?: boolean; winter?: boolean }) {
  return (
    <span className="brand-logo">
      <svg viewBox={winter ? "0 -12 80 80" : "0 0 68 64"} fill="none" aria-hidden="true">
        <path d="M30 57C26 28 42 9 65 3 63 28 49 44 33 49Z" fill="#91c92c" />
        <path d="M26 54C7 49 4 35 5 24 22 28 30 39 26 54Z" fill="#78b92c" />
        <path d="M29 61C30 44 40 29 53 16M28 59 13 36" stroke="#c4df73" strokeWidth="1.6" strokeLinecap="round" />
        {winter && <g data-winter-hat="true">
          <path d="M42 8C43-2 51-10 61-9C70-9 76-3 75 6L68 4C69 0 65-2 63 0L64 3Z" fill="#b72f3e" />
          <path d="M46 5C48-2 54-7 61-7C56-4 54 0 54 4Z" fill="#d54a53" />
          <path d="m42 8 22-5" stroke="#d8dfd4" strokeWidth="8" strokeLinecap="round" />
          <path d="m42 6 22-5" stroke="#fff9ed" strokeWidth="6" strokeLinecap="round" />
          <circle cx="73" cy="7" r="5" fill="#fff9ed" />
          <path d="M7 25c4 2 7 3 10 5" stroke="#f3f6ec" strokeWidth="2.5" strokeLinecap="round" />
        </g>}
      </svg>
      <span>
        <span className="brand-logo-name">BG GREEN <span>YARD</span></span>
        <span className="brand-logo-tagline">{english ? "LANDSCAPING · MAINTENANCE · GARDEN SOLUTIONS" : "ОЗЕЛЕНЯВАНЕ · ПОДДРЪЖКА · ГРАДИНСКИ РЕШЕНИЯ"}</span>
      </span>
    </span>
  );
}
