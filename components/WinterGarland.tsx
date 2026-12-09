import styles from "@/components/WinterHeader.module.css";

export function WinterGarland() {
  return <span className={styles.garland} aria-hidden="true">
    {Array.from({ length: 32 }, (_, index) => <span key={index} className={styles.bulb} />)}
  </span>;
}
