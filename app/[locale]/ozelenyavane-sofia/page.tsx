import { applyPageSeo } from "@/lib/cms/seo";
import { serviceOverride } from "@/lib/cms/public";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Reveal } from "@/components/Reveal";
import { PRODUCTION_SITE_ORIGIN, ogImageAbsoluteUrl } from "@/lib/site";
import { cmsContacts } from "@/lib/cms/messages";

const pagePath = "/bg/ozelenyavane-sofia";
const pageUrl = `${PRODUCTION_SITE_ORIGIN}${pagePath}`;
const title =
  "Озеленяване София | Изграждане и поддръжка на градини | BG.GREEN_YARD";
const description =
  "Професионално озеленяване в София — изграждане и поддръжка на градини, тревни площи, декоративни растения и поливни системи. Поискайте оферта.";

async function originalPageMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== "bg") return {};

  const seo = await serviceOverride("landscaping");
  return {
    title: { absolute: seo?.seoTitle || title },
    description: seo?.seoDescription || description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "website",
      url: pageUrl,
      title,
      description: seo?.seoDescription || description,
      locale: "bg_BG",
      siteName: "BG Green Yard",
      images: [
        {
          url: ogImageAbsoluteUrl,
          width: 1024,
          height: 686,
          alt: "Озеленяване в София от BG Green Yard",
          type: "image/jpeg",
        },
      ],
    },
  };
}

const services = [
  [
    "Изграждане на градини",
    "Планиране и изпълнение на зелени пространства според конкретния обект.",
  ],
  [
    "Тревни площи",
    "Подготовка, полагане и сезонна грижа за здрав и представителен газон.",
  ],
  [
    "Засаждане",
    "Подбор и засаждане на декоративни растения, храсти и дървета.",
  ],
  [
    "Поливни системи",
    "Проектиране, монтаж и поддръжка на капково и разпръскващо поливане.",
  ],
  [
    "Поддръжка",
    "Косене, аерация, торене и сезонни дейности за градини и общи площи.",
  ],
] as const;

const projects = [
  {
    name: "AURA 1 Residence",
    image: "/images/clients/aura-1-residence-ozelenyavane.jpg",
    width: 971,
    height: 548,
  },
  {
    name: "PRIMA Residence",
    image: "/images/clients/prima-residence-ozelenyavane.jpg",
    width: 1080,
    height: 632,
  },
  {
    name: "Synergy Tower",
    image: "/images/clients/synergy-tower-ozelenyavane.jpg",
    width: 853,
    height: 1280,
  },
  {
    name: "Renault Center",
    image: "/images/clients/renault-center-ozelenyavane.png",
    width: 1080,
    height: 1080,
  },
  {
    name: "Dacia Center",
    image: "/images/clients/dacia-center-ozelenyavane.png",
    width: 1080,
    height: 933,
  },
  {
    name: "Nissan Center",
    image: "/images/clients/nissan-center-ozelenyavane.png",
    width: 1079,
    height: 1080,
  },
] as const;

export default async function LandscapingSofiaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const managed = await serviceOverride("landscaping");
  const contact = await cmsContacts("bg");
  const phoneDisplay = contact.phoneDisplay;
  const phoneTel = contact.phoneTel;
  const { locale } = await params;
  if (locale !== "bg") notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "Озеленяване в София",
    description,
    url: pageUrl,
    serviceType: "Озеленяване и поддръжка на градини",
    areaServed: { "@type": "City", name: "София" },
    provider: {
      "@type": "LocalBusiness",
      name: "BG Green Yard",
      url: PRODUCTION_SITE_ORIGIN,
      telephone: phoneTel,
      areaServed: { "@type": "City", name: "София" },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section className="garden-block garden-block-cream relative overflow-hidden bg-white py-20 md:py-28">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-brand/5 blur-3xl"
          aria-hidden
        />
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
              София
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              {managed?.title || "Озеленяване в София"}
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">
              {managed?.description || (
                <>
                  BG Green Yard предлага професионално озеленяване за частни
                  дворове, жилищни комплекси и бизнес обекти в София. Работим от
                  първоначалната подготовка на терена до дългосрочната грижа за
                  зелените площи.
                </>
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/bg/contact"
                className="inline-flex h-13 items-center justify-center rounded-full bg-brand px-8 text-base font-semibold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
              >
                Поискай оферта
              </Link>
              <a
                href={`tel:${phoneTel}`}
                className="inline-flex h-13 items-center justify-center rounded-full border border-brand/20 bg-white px-8 text-base font-semibold text-brand-dark transition-colors hover:bg-brand-soft"
              >
                {phoneDisplay}
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="garden-block garden-block-sage bg-surface py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Услуги по озеленяване
              </h2>
              <p className="mt-4 text-lg text-muted">
                Изпълняваме цялостни решения за създаване и поддържане на зелени
                площи.
              </p>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map(([name, body], index) => (
              <Reveal key={name} delayMs={index * 60}>
                <article className="h-full rounded-3xl bg-white p-7 shadow-lg">
                  <h3 className="text-xl font-bold text-foreground">{name}</h3>
                  <p className="mt-3 leading-relaxed text-muted">{body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="garden-block garden-block-cream bg-white py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <Reveal>
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Реални обекти
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-lg text-muted">
                Част от обектите, за които полагаме грижа в София.
              </p>
            </div>
          </Reveal>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {projects.map((project, index) => (
              <Reveal key={project.name} delayMs={index * 50}>
                <figure className="overflow-hidden rounded-2xl bg-white shadow-md">
                  <div className="relative aspect-[4/3]">
                    <Image
                      src={project.image}
                      alt={`${project.name} — озеленяване и поддръжка в София`}
                      width={project.width}
                      height={project.height}
                      className="h-full w-full object-contain p-4"
                      sizes="(min-width: 640px) 33vw, 50vw"
                    />
                  </div>
                  <figcaption className="border-t border-black/5 px-4 py-3 text-center text-sm font-semibold text-foreground">
                    {project.name}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="garden-block garden-block-cream bg-white py-20 md:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 md:grid-cols-2 md:px-6">
          <Reveal>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-surface shadow-lg">
              <Image
                src={
                  managed?.image ||
                  "/images/gallery/ozelenyavane-gradina-sofia-02.jpg"
                }
                unoptimized={Boolean(managed?.image?.startsWith("/media/"))}
                alt="Озеленяване на градина в София от BG Green Yard"
                fill
                className="object-cover"
                sizes="(min-width: 768px) 50vw, 100vw"
              />
            </div>
          </Reveal>
          <Reveal delayMs={80}>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand">
                BG.GREEN_YARD
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Как работим
              </h2>
              <ol className="mt-6 space-y-3 text-muted">
                {[
                  "Оглед и разговор за нуждите на обекта",
                  "План за озеленяване и подходящи материали",
                  "Изграждане на зелени площи и поливане",
                  "Финален преглед и план за поддръжка",
                ].map((step, index) => (
                  <li key={step} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="garden-block garden-block-sage bg-surface py-20 md:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 md:grid-cols-2 md:px-6">
          <Reveal>
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Райони, които обслужваме
              </h2>
              <p className="mt-5 leading-relaxed text-muted">
                Обслужваме частни, жилищни и бизнес обекти в рамките на София.
                За оглед и конкретна оферта се свържете с нас.
              </p>
            </div>
          </Reveal>
          <Reveal delayMs={80}>
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Защо да изберете нас
              </h2>
              <ul className="mt-5 space-y-3 text-muted">
                <li>Локален фокус и работа само в София.</li>
                <li>
                  Комплексна грижа — от озеленяване до поливни системи и
                  поддръжка.
                </li>
                <li>Опит с жилищни комплекси и бизнес обекти.</li>
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="garden-block garden-block-forest bg-brand py-16 text-center text-white md:py-20">
        <div className="mx-auto max-w-3xl px-4 md:px-6">
          <Reveal>
            <h2 className="text-3xl font-bold md:text-4xl">
              Нуждаете се от озеленяване в София?
            </h2>
            <p className="mt-4 text-white/85">
              Свържете се с BG Green Yard за оглед и оферта.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/bg/contact"
                className="inline-flex h-13 items-center justify-center rounded-full bg-white px-8 text-base font-semibold text-brand-dark transition-colors hover:bg-brand-soft"
              >
                Поискай оферта
              </Link>
              <a
                href={`tel:${phoneTel}`}
                className="inline-flex h-13 items-center justify-center rounded-full border border-white/30 px-8 text-base font-semibold text-white transition-colors hover:bg-white/10"
              >
                {phoneDisplay}
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

export async function generateMetadata(
  ...args: Parameters<typeof originalPageMetadata>
): Promise<Metadata> {
  return applyPageSeo(await originalPageMetadata(...args));
}
