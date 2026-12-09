import Link from "next/link";
import Image from "next/image";
import styles from "@/components/WinterHeader.module.css";

const links = [
  ["/bg", "Начало", 44.3, 4.2],
  ["/bg/about", "За нас", 54.3, 3.8],
  ["/bg/blog", "Блог", 58.4, 3],
  ["/bg/inquiries", "Въпроси", 61.5, 5],
  ["/bg/contact", "Контакти", 66.7, 5.5],
] as const;

export function ReferenceWinterBanner({ enHref, services }: {
  enHref: string;
  services: readonly (readonly [string, string])[];
}) {
  return <div className={styles.referenceBanner}>
    <Image src="/winter-reference-banner.webp" width={1600} height={130} sizes="(min-width: 1280px) 1280px, 100vw" alt="" priority className={styles.referenceImage} />
    <Link href="/bg" aria-label="BG Green Yard — начало" className={styles.hotspot} style={{ left: "4.5%", top: "16%", width: "23%", height: "65%" }} />
    <nav aria-label="Зимно главно меню">
      {links.map(([href, label, left, width]) => <Link key={href} href={href} aria-label={label} className={styles.hotspot} style={{ left: `${left}%`, width: `${width}%` }} />)}
      <details className={styles.referenceServices}>
        <summary aria-label="Услуги" />
        <div>{services.map(([href, label]) => <Link key={href} href={`/bg${href}`}>{label}</Link>)}</div>
      </details>
    </nav>
    <Link href="/bg" hrefLang="bg" aria-label="Български" className={styles.hotspot} style={{ left: "90.1%", width: "2.6%" }} />
    <Link href={enHref} hrefLang="en" aria-label="English" className={styles.hotspot} style={{ left: "92.7%", width: "2.6%" }} />
  </div>;
}
