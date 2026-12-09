import styles from "@/components/WinterHeader.module.css";

/** Decorative snow-clearing scene, kept out of navigation and the accessibility tree. */
export function WinterSnowWorker() {
  return <svg className={styles.snowWorker} viewBox="-40 0 190 90" fill="none" aria-hidden="true" focusable="false">
    <path d="M-39 70Q30 64 148 70V89H-39Z" fill="#e7f1f4" />
    <path className={styles.clearedPath} d="M-38 74H92L82 85H-38Z" fill="#7b8c91" />
    <path d="M-38 78H85M-12 74v10m29-10v10m29-10v10m29-10v10" stroke="#a9b7bb" strokeWidth=".6" />
    <path d="M-39 72Q-19 66 0 71T39 70 77 71M-39 86Q-9 80 13 85T58 85 93 81" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <g className={styles.workerPush}>
    <path d="m38 48-7 21m14-20 12 18" stroke="#233745" strokeWidth="8" strokeLinecap="round" />
    <path d="M25 71h12m16-2 10 3" stroke="#152b34" strokeWidth="6" strokeLinecap="round" />
    <path d="m32 29 17-4 7 23-25 5Z" fill="#dc6845" />
    <path d="m32 42 21-5" stroke="#f8d890" strokeWidth="3" />
    <g className={styles.shovelingArms}>
    <path d="m46 32 12 10 13-3" stroke="#e67e53" strokeWidth="7" strokeLinecap="round" />
    <path d="m36 34 8 13 20 1" stroke="#d85a38" strokeWidth="7" strokeLinecap="round" />
    <path d="m68 39 4-1m-8 10h5" stroke="#182f3a" strokeWidth="6" strokeLinecap="round" />
    </g>
    <circle cx="40" cy="19" r="8" fill="#efc09a" />
    <path d="m44 20 4 2-3 2" fill="#d79f78" />
    <circle cx="44" cy="18" r=".8" fill="#253542" />
    <path d="M34 30 39 46" stroke="#f49a6c" strokeWidth="2" strokeLinecap="round" />
    <path d="M31 17c-2-14 17-16 18-2Z" fill="#d14b44" />
    <path d="m31 17 18-2" stroke="#f7faf0" strokeWidth="4" strokeLinecap="round" />
    <circle cx="37" cy="5" r="3" fill="#f7faf0" />
    <path d="m46 27 9 2" stroke="#e9c56c" strokeWidth="5" strokeLinecap="round" />
    <g className={styles.shovelingTool}>
    <path d="M70 35 87 66" stroke="#c5a16c" strokeWidth="3" strokeLinecap="round" />
    <path d="m78 66 17-6 7 10c-5 7-13 8-18 5Z" fill="#8eb1c0" stroke="#dceef3" strokeWidth="1.5" />
    <path d="M80 72c2-6 8-5 10-8 4-3 10 1 12 7" fill="#fff" />
    </g>
    <g className={styles.snowSpray} fill="#fff"><circle cx="94" cy="60" r="1.7"/><circle cx="100" cy="55" r="1.2"/><circle cx="89" cy="56" r="1.4"/></g>
    <path d="M9 74c4-8 11-6 15-3 5-7 13-3 16 3m49 0c6-10 13-6 17 0" fill="#fff" />
    </g>
  </svg>;
}
