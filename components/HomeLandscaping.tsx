import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import styles from "./GardenLighting.module.css";

export function HomeLandscaping({ locale }: { locale: Locale }) {
  const bg = locale === "bg";
  const features = bg
    ? ["Изграждане и обновяване на градини", "Засаждане на дървета, храсти и цветя", "Тревни площи", "Редовна поддръжка"]
    : ["Garden creation and renovation", "Trees, shrubs and flower planting", "Lawns and green spaces", "Regular garden maintenance"];
  return <section className={styles.section} aria-labelledby="home-landscaping-title">
    <div className={styles.card}>
      <div className={`${styles.photo} relative`}>
        <Image src="/garden.jpg" alt={bg ? "Озеленяване и грижа за градината" : "Landscaping and garden care"} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className={styles.panel}>
        <svg className={styles.icon} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M24 44V24M24 30C9 30 5 20 6 9c12 0 21 5 18 21Zm0-7C23 9 32 3 43 3c0 12-6 21-19 20ZM24 32 12 17m12 7L36 11" /></svg>
        <div>
          <h2 id="home-landscaping-title">{bg ? "Озеленяване" : "Landscaping"}</h2>
          <p className="!mt-3 !text-lg font-semibold !text-brand-dark">{bg ? "Красива и поддържана градина през всеки сезон" : "A beautiful, well-kept garden in every season"}</p>
          <p>{bg ? "Изграждане, обновяване и поддръжка на зелени площи в София — от засаждането до редовната грижа за вашата градина." : "Creation, renovation and maintenance of green spaces in Sofia — from planting to regular care for your garden."}</p>
          <ul>{features.map(feature => <li key={feature}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="currentColor" /><path d="m5 10 3 3 7-7" fill="none" stroke="white" strokeWidth="2" /></svg>{feature}</li>)}</ul>
          <div className={styles.actions}>
            <Link href={`/${locale}/contact`} className="garden-button">{bg ? "Заявете оферта" : "Request a quote"}</Link>
            <Link href="/bg/ozelenyavane-sofia" className={styles.more}>{bg ? "Повече за услугата" : "Explore the service (BG)"}</Link>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
