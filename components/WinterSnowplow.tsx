import styles from "@/components/WinterHeader.module.css";

/** Transparent illustrated SUV; no photograph or rectangular background. */
export function WinterSnowplow() {
  return <span className={styles.plowTrack} aria-hidden="true">
    <span className={styles.clearedTrail} />
    <svg className={styles.photoPlow} viewBox="0 0 180 82" fill="none" focusable="false">
      <ellipse cx="86" cy="73" rx="78" ry="4" fill="#dcebef" opacity=".6" />
      <path d="M16 56V28q0-5 6-5h12l5-15h48l14 23 26 3q9 1 10 9v17H16Z" fill="#263a3c" stroke="#77928b" strokeWidth="1.5" />
      <path d="M42 13h17v20H36Zm22 0h20l12 20H64Z" fill="#9cc6d0" />
      <path d="m44 18-9 12h10l10-12m16 0-3 12h11l7-12" fill="#d8edf0" opacity=".65" />
      <path d="M22 38h76v19H22Z" fill="#304b43" />
      <path d="M62 35v23m38-22 8 21" stroke="#172d2a" strokeWidth="1.5" />
      <path d="M69 40h9" stroke="#c2d1c9" strokeWidth="2" strokeLinecap="round" />
      <circle cx="17" cy="43" r="12" fill="#152426" stroke="#4e6261" strokeWidth="3" />
      <path d="M13 57h132v7H13Z" fill="#142526" />
      <path d="M119 39h16v8h-14Z" fill="#ffefb5" />
      <path d="m137 40 22-5v17l-21-6" fill="#fff2b8" opacity=".13" />
      <path d="M13 38h5v9h-5" fill="#df5d48" />
      <path d="M45 10h43" stroke="#0d2423" strokeWidth="3" />
      <path d="M45 9h40" stroke="#f4faf8" strokeWidth="3" strokeLinecap="round" />
      <path d="M73 6h8v5h-8Z" fill="#ffbb53" />
      <path d="M74 5h6" stroke="#ffe7a9" strokeWidth="2" />
      <path d="M28 61a14 14 0 0 1 28 0m43 0a14 14 0 0 1 28 0" stroke="#152a28" strokeWidth="5" />
      {[42, 113].map(x => <g key={x}>
        <circle cx={x} cy="63" r="12" fill="#132023" stroke="#4b5b5c" strokeWidth="2" />
        <circle cx={x} cy="63" r="6" fill="#9aaeb0" />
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
      <text x="30" y="49" fill="#dce7d0" fontSize="5" fontWeight="700">BG GREEN YARD</text>
    </svg>
  </span>;
}
