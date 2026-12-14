import type { Locale } from "@/lib/i18n";

export const galleryCategories = ["all", "landscaping", "maintenance", "irrigation", "lighting", "snow"] as const;
export type GalleryCategory = (typeof galleryCategories)[number];
export type GalleryPhoto = {
  src: string;
  width: number;
  height: number;
  categories: Exclude<GalleryCategory, "all">[];
  alt: Record<Locale, string>;
};

// Existing site assets only. The illustrative Pexels lighting images are deliberately
// excluded: see docs/lighting-photo-sources.md. Do not label them as company projects.
export const galleryPhotos: GalleryPhoto[] = [
  { src: "/images/gallery/ozelenyavane-gradina-sofia-01.jpg", width: 960, height: 1280, categories: ["landscaping"], alt: { bg: "Озеленена градина в София", en: "Landscaped garden in Sofia" } },
  { src: "/images/gallery/ozelenyavane-gradina-sofia-02.jpg", width: 960, height: 1280, categories: ["landscaping"], alt: { bg: "Зелена площ към градина в София", en: "Green garden space in Sofia" } },
  { src: "/images/gallery/ozelenyavane-gradina-sofia-03.jpg", width: 960, height: 1280, categories: ["landscaping"], alt: { bg: "Озеленяване на външно пространство в София", en: "Outdoor landscaping in Sofia" } },
  { src: "/images/gallery/ozelenyavane-gradina-sofia-04.jpg", width: 960, height: 1280, categories: ["maintenance"], alt: { bg: "Поддръжка на тревна площ в София", en: "Lawn maintenance in Sofia" } },
  { src: "/images/gallery/ozelenyavane-gradina-sofia-05.jpg", width: 1319, height: 1979, categories: ["landscaping", "maintenance"], alt: { bg: "Озеленен двор с декоративни растения в София", en: "Landscaped yard with ornamental plants in Sofia" } },
  { src: "/images/gallery/trevna-plosht-sofia.jpg", width: 1140, height: 500, categories: ["irrigation"], alt: { bg: "Разпръсквач полива зелена тревна площ", en: "Sprinkler watering a green lawn" } },
  { src: "/snow.jpg", width: 1280, height: 853, categories: ["snow"], alt: { bg: "Снегопочистваща техника в зимни условия", en: "Snow-clearing equipment in winter conditions" } },
  { src: "/snowremove.jpg", width: 800, height: 532, categories: ["snow"], alt: { bg: "Почистване на сняг през зимния сезон", en: "Snow removal during the winter season" } },
];

export const galleryMessages = {
  bg: {
    categories: { all: "Всички", landscaping: "Озеленяване", maintenance: "Поддръжка", irrigation: "Поливни системи", lighting: "Градинско осветление", snow: "Снегопочистване" },
    open: "Отвори снимката", close: "Затвори", next: "Следваща снимка", previous: "Предишна снимка", zoom: "Увеличи / намали", dialog: "Преглед на снимки", error: "Снимката не може да се зареди.",
    more: "Зареди още снимки", empty: "Все още няма публикувани фирмени снимки в тази категория.", count: "снимки", hint: "Разгледайте отблизо — натиснете върху снимка.",
    cta: "Искате и Вашата градина да изглежда така?", ctaBody: "Разкажете ни за Вашето пространство. Нека създадем нещо красиво заедно.", quote: "Заявете оферта",
  },
  en: {
    categories: { all: "All", landscaping: "Landscaping", maintenance: "Maintenance", irrigation: "Irrigation systems", lighting: "Garden lighting", snow: "Snow removal" },
    open: "Open photo", close: "Close", next: "Next photo", previous: "Previous photo", zoom: "Zoom in / out", dialog: "Photo viewer", error: "The photo could not be loaded.",
    more: "Load more photos", empty: "No company photos have been published in this category yet.", count: "photos", hint: "Take a closer look — select any photo.",
    cta: "Would you like your garden to look like this?", ctaBody: "Tell us about your outdoor space. Let’s create something beautiful together.", quote: "Request a quote",
  },
} as const;
