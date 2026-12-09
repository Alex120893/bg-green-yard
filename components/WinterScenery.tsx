import styles from "@/components/WinterHeader.module.css";

/** Decorative frame only: real brand and navigation remain selectable and accessible. */
export function WinterScenery() {
  return <div className={styles.scenery} aria-hidden="true">
    <span className={styles.leftBranch} />
    <span className={styles.rightBranch} />
    <svg className={styles.snowflakes} viewBox="0 0 1280 120" preserveAspectRatio="none" fill="none">
      <g stroke="#e5f2ed" strokeWidth="1" opacity=".55">
        <path d="M410 36v12m-6-9 12 6m-12 0 12-6M1150 40v14m-6-11 12 8m-12 0 12-8M1030 86v10m-4-7 8 4m-8 0 8-4" />
      </g>
      <g fill="#f4f9f7" opacity=".45">
        <circle cx="365" cy="25" r="1.2"/><circle cx="470" cy="70" r="1.5"/><circle cx="550" cy="30" r="1"/><circle cx="1110" cy="77" r="1.4"/><circle cx="1180" cy="93" r="1"/><circle cx="330" cy="96" r="1.3"/><circle cx="975" cy="22" r="1"/>
      </g>
    </svg>
  </div>;
}
