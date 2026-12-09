import styles from "@/components/WinterHeader.module.css";

export function WinterScenery() {
  return <span className={styles.scenery} aria-hidden="true">
    <svg className={styles.topSnow} viewBox="0 0 1440 42" preserveAspectRatio="none" fill="#eef7fc">
      <path d="M0 0H1440V14C1390 22 1350 8 1290 15C1240 21 1200 10 1145 16C1115 19 1108 36 1104 36C1100 36 1096 17 1065 14C1010 9 965 20 905 13C855 8 810 18 755 14C700 10 650 21 595 14C540 8 495 18 468 16C462 16 458 39 453 39C448 39 445 17 420 14C365 8 315 20 260 14C205 8 155 19 100 13C55 9 25 18 0 14Z" />
    </svg>
    {[false, true].map(right => <svg key={String(right)} className={`${styles.branch} ${right ? styles.rightBranch : ""}`} viewBox="0 0 180 100" fill="none">
      <g stroke="#2c6e49" strokeWidth="2.5" strokeLinecap="round">
        <path d="M-5 10Q45 35 95 28M-5 25Q35 55 75 65M10 15 25 5M25 20 42 8M45 25 62 14M65 28 82 18M15 35 32 48M35 48 52 60M55 58 68 70" />
      </g>
      <path d="M12 13 26 4M28 19 43 7M48 24 63 13M67 27 83 17" stroke="#e8f6ff" strokeWidth="1.3" strokeLinecap="round" opacity=".85" />
      <g fill="#d93829"><circle cx="38" cy="24" r="3.5"/><circle cx="44" cy="27" r="3"/><circle cx="24" cy="40" r="3.2"/></g>
    </svg>)}
    <svg className={styles.bottomSnow} viewBox="0 0 1440 20" preserveAspectRatio="none" fill="#eef4f7">
      <path d="M0 12C120 2 240 18 360 10C480 2 600 16 720 9C840 2 960 17 1080 10C1200 3 1320 16 1440 8V20H0Z" />
    </svg>
  </span>;
}
