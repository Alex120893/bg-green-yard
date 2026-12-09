import Image from "next/image";
import styles from "@/components/WinterHeader.module.css";

export function WinterSnowplow() {
  return <span className={styles.plowTrack} aria-hidden="true">
    <span className={styles.photoPlow}>
      <Image src="/snow.jpg" alt="" width={128} height={76} className={styles.plowPhoto} />
      <svg className={styles.plowBlade} viewBox="0 0 40 40" fill="none">
        <path d="m2 27 17-5" stroke="#525e63" strokeWidth="4" />
        <path d="M18 10 33 5 38 31 20 36Z" fill="#c17b35" stroke="#f3ca7a" strokeWidth="2" />
        <path d="m20 13 4 19" stroke="#f9d691" strokeWidth="2" />
        <path d="M26 34c3-8 7-6 10-10 3-4 5 1 5 10Z" fill="#fff" />
      </svg>
    </span>
  </span>;
}
