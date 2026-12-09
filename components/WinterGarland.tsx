import styles from "@/components/WinterHeader.module.css";

export function WinterGarland() {
  return <span className={styles.garland} aria-hidden="true">
    {Array.from({ length: 8 }, (_, index) => <svg key={index} className={styles.strand} viewBox="0 0 200 38" fill="none">
      <path d="M-3 2Q100 35 203 2" stroke="#102c20" strokeWidth="2" />
      {[20, 60, 100, 140, 180].map((x, bulb) => {
        const y = 2 + 33 * (x / 200) * (1 - x / 200);
        return <g key={x} className={bulb % 2 ? styles.alternateLights : styles.lights}>
          <path d={`M${x} ${y}v5`} stroke="#bca472" strokeWidth="2" />
          <ellipse cx={x} cy={y + 9} rx="3.2" ry="5" fill="#ffe2a0" />
          <ellipse cx={x - .6} cy={y + 8} rx="1.4" ry="3" fill="#fffcef" />
        </g>;
      })}
    </svg>)}
  </span>;
}
