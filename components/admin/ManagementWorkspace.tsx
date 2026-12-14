"use client";
/* eslint-disable @next/next/no-img-element -- authenticated media previews */
import { useEffect, useState } from "react";
import {
  defaultHomepage,
  type ConfigKey,
  type Homepage,
  csvCell,
} from "@/lib/cms/management-model";
import { pricing } from "@/lib/gardenPricing";
import { CONTACT } from "@/lib/contact";
import { getMessages } from "@/lib/i18n";
import type { CmsDocument, CmsMedia } from "@/lib/cms/model";
import styles from "./admin.module.css";
import { usePreviewDialog } from "./usePreviewDialog";
import { useUnsavedChanges, allowAdminNavigation } from "./useUnsavedChanges";
export type AdminLanguage = "ru" | "bg";
export const managementRequest = async (body?: unknown, action = "data") => {
  const r = await fetch(`/api/admin/manage?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (action === "csv") {
    if (!r.ok) throw new Error("CSV export failed");
    return r.text();
  }
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Ошибка операции");
  return data;
};
type Configuration = {
  id: string;
  key: ConfigKey;
  draft: Record<string, unknown>;
  published: Record<string, unknown> | null;
  revision: number;
  updated_at: string;
};
type Version = {
  id: string;
  entity_table: string;
  entity_id: string;
  operation: string;
  snapshot: Record<string, unknown>;
  created_at: string;
};
type Album = {
  id: string;
  title_bg: string;
  title_en: string;
  sort_order: number;
  deleted_at: string | null;
};
type Audit = {
  id: string;
  entity_table: string;
  entity_id: string;
  operation: string;
  changed_fields: string[];
  previous_status: string | null;
  next_status: string | null;
  created_at: string;
};
type Comment = {
  id: string;
  inquiry_id: string;
  body: string;
  created_at: string;
};
type State = {
  configurations: Configuration[];
  albums: Album[];
  memberships: { album_id: string; media_id: string }[];
  comments: Comment[];
  versions: Version[];
  audit: Audit[];
  trashMedia: CmsMedia[];
  trashDocuments: CmsDocument[];
};
const labels: Record<string, [string, string]> = {
  homepage: ["Главная страница", "Начална страница"],
  calculator: ["Ценовой калькулятор", "Ценови калкулатор"],
  contacts: ["Контактные данные", "Контакти"],
  social: ["Социальные сети", "Социални мрежи"],
  appearance: ["Логотип и оформление", "Лого и оформление"],
  languages: ["Тексты сайта BG / EN", "Текстове BG / EN"],
  promotions: ["Всплывающие окна и скидки", "Изскачащи прозорци и отстъпки"],
  seo: ["SEO страниц", "SEO на страниците"],
  redirects: ["Переадресации", "Пренасочвания"],
  title: ["Заголовок", "Заглавие"],
  description: ["Описание", "Описание"],
  button: ["Текст кнопки", "Текст на бутона"],
  href: ["Ссылка внутри сайта", "Вътрешна връзка"],
  image: ["Изображение", "Изображение"],
  background: ["Фон", "Фон"],
  hero: ["Главный баннер", "Главен банер"],
  services: ["Услуги", "Услуги"],
  features: ["Преимущества", "Предимства"],
  gallery: ["Галерея", "Галерия"],
  clients: ["Наши клиенты", "Нашите клиенти"],
  areas: ["Районы работы", "Обслужвани райони"],
  reviews: ["Отзывы", "Отзиви"],
  why: ["О компании", "За компанията"],
  blog: ["Блог", "Блог"],
  contact: ["Контакты", "Контакти"],
  text: ["Текстовый блок", "Текстов блок"],
  cta: ["Призыв к действию", "Призив за действие"],
  labels: ["Названия услуг и категорий", "Имена на услуги и категории"],
  variants: ["Варианты услуг", "Варианти на услугите"],
  mowing: ["Кошение травы", "Косене на трева"],
  irrigation: ["Поливные системы", "Поливни системи"],
  snow: ["Уборка снега", "Снегопочистване"],
  lighting: ["Садовое освещение", "Градинско осветление"],
  rates: ["Тарифы", "Тарифи"],
  amount: ["Цена", "Цена"],
  unit: ["Единица измерения", "Мерна единица"],
  minimum: ["Минимальная сумма", "Минимална сума"],
  subscription: ["Абонемент", "Абонамент"],
  frequency: ["Частота", "Честота"],
  garden: ["Тип сада", "Тип градина"],
  condition: ["Состояние", "Състояние"],
  weekly: ["Еженедельно", "Всяка седмица"],
  fortnightly: ["Раз в две недели", "На две седмици"],
  monthly: ["Раз в месяц", "Веднъж месечно"],
  lawn: ["Газон", "Тревна площ"],
  light: ["Лёгкий уход", "Лека поддръжка"],
  mixed: ["Смешанный сад", "Смесена градина"],
  dense: ["Плотные насаждения", "Гъста растителност"],
  standard: ["Стандартное", "Стандартно"],
  high: ["Высокая трава", "Висока трева"],
  overgrown: ["Запущенный", "Занемарен"],
  discount: ["Скидка", "Отстъпка"],
  percent: ["Процент скидки", "Процент отстъпка"],
  code: ["Код акции", "Промокод"],
  appliesTo: ["Услуги со скидкой", "Услуги с отстъпка"],
  note: ["Условия", "Условия"],
  included: ["Что включено", "Какво е включено"],
  mowingStandard: ["Обычное кошение", "Стандартно косене"],
  mowingHigh: ["Высокая трава", "Висока трева"],
  hedgeLow: ["Низкая живая изгородь", "Нисък жив плет"],
  hedgeMedium: ["Средняя изгородь", "Среден жив плет"],
  hedgeHigh: ["Высокая изгородь", "Висок жив плет"],
  shrubs: ["Кустарники", "Храсти"],
  cleaning: ["Расчистка участка", "Почистване на терен"],
  weeding: ["Прополка", "Плевене"],
  plantingFlowers: ["Посадка цветов", "Засаждане на цветя"],
  plantingHedge: ["Посадка изгороди", "Засаждане на жив плет"],
  plantingPlants: ["Посадка растений", "Засаждане на растения"],
  plantingShrubs: ["Посадка кустарников", "Засаждане на храсти"],
  plantingTrees: ["Посадка деревьев", "Засаждане на дървета"],
  plantingLargeTrees: ["Крупные деревья", "Едроразмерни дървета"],
  irrigationDrip: ["Капельный полив", "Капково поливане"],
  irrigationAuto: ["Автоматический полив", "Автоматично поливане"],
  irrigationSprinklers: ["Дождеватели", "Разпръсквачи"],
  volumeRanges: ["Диапазоны объёма", "Диапазони за обем"],
  meters: ["Метры", "Метри"],
  plants: ["Растения", "Растения"],
  small: ["Малый", "Малък"],
  medium: ["Средний", "Среден"],
  large: ["Большой", "Голям"],
  planting: ["Посадка", "Засаждане"],
  ranges: ["Диапазоны", "Диапазони"],
  combined: ["Комбинированная посадка", "Комбинирано засаждане"],
  flowers: ["Цветы", "Цветя"],
  hedge: ["Изгородь", "Жив плет"],
  trees: ["Деревья", "Дървета"],
  vat: ["НДС", "ДДС"],
  status: ["Режим НДС", "Режим ДДС"],
  currency: ["Валюта", "Валута"],
  version: ["Версия тарифов", "Версия на тарифите"],
  checkedAt: ["Дата тарифов", "Дата на тарифите"],
  source: ["Основание тарифов", "Основание за тарифите"],
  reference: ["Ссылка на источник", "Източник"],
  email: ["Электронная почта", "Електронна поща"],
  phoneDisplay: ["Телефон на сайте", "Телефон на сайта"],
  phoneTel: [
    "Телефон в международном формате",
    "Телефон в международен формат",
  ],
  address: ["Адрес", "Адрес"],
  logo: ["Логотип", "Лого"],
  brand: ["Фирменный цвет", "Фирмен цвят"],
  season: ["Сезонное оформление", "Сезонно оформление"],
  start: ["Начало действия", "Начало"],
  end: ["Окончание действия", "Край"],
  enabled: ["Включено", "Включено"],
  pages: ["Страницы показа", "Страници за показване"],
  days: ["Рабочая неделя", "Работна седмица"],
  day_bg: ["День по-болгарски", "Ден на български"],
  day_en: ["День по-английски", "Ден на английски"],
  hours: ["Рабочие часы", "Работни часове"],
  path: ["Адрес страницы", "Адрес на страница"],
  ogTitle: ["Заголовок для соцсетей", "Заглавие за социални мрежи"],
  ogDescription: ["Описание для соцсетей", "Описание за социални мрежи"],
  from: ["Старый адрес", "Стар адрес"],
  to: ["Новый адрес", "Нов адрес"],
  permanent: ["Постоянный редирект (301)", "Постоянно пренасочване (301)"],
};
function fieldName(key: string, lang: AdminLanguage) {
  return (
    labels[key]?.[lang === "bg" ? 1 : 0] ||
    (
      {
        bg: "Български",
        en: "English",
        facebook: "Facebook",
        instagram: "Instagram",
        tiktok: "TikTok",
        youtube: "YouTube",
        whatsapp: "WhatsApp",
      } as Record<string, string>
    )[key] ||
    key
  );
}
const defaults: Partial<Record<ConfigKey, unknown>> = {
  homepage: defaultHomepage,
  calculator: pricing,
  contacts: {
    email: CONTACT.email,
    phoneDisplay: CONTACT.phoneDisplay,
    phoneTel: CONTACT.phoneTel,
    address: { bg: "", en: "" },
  },
  social: {
    facebook: CONTACT.facebook,
    instagram: CONTACT.instagram,
    tiktok: CONTACT.tiktok,
    youtube: CONTACT.youtube,
    whatsapp: "",
  },
  appearance: {
    logo: "",
    season: "auto",
    brand: "#1a4d2e",
    background: "#faf6ec",
  },
  languages: { texts: {} },
  promotions: {
    enabled: false,
    percent: 30,
    title: { bg: "", en: "" },
    description: { bg: "", en: "" },
    button: { bg: "", en: "" },
    image: "",
    href: "/bg/calculator?promo=first-garden",
    start: "",
    end: "",
    pages: [],
  },
  hours: {
    days: getMessages("bg").contact.hoursSchedule.map((r, i) => ({
      day_bg: r.day,
      day_en: getMessages("en").contact.hoursSchedule[i].day,
      hours: r.hours,
    })),
  },
  seo: { pages: [] },
  redirects: { rules: [] },
};
// Plain field editor: no JSON textareas or executable code accepted from the UI.
function Fields({
  value,
  onChange,
  lang,
  path = [],
  media,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
  lang: AdminLanguage;
  path?: string[];
  media: CmsMedia[];
}) {
  const key = path.at(-1) || "";
  const name = fieldName(key, lang);
  if (typeof value === "boolean")
    return (
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {name}
      </label>
    );
  if (typeof value === "number")
    return (
      <label>
        {key === "0"
          ? lang === "bg"
            ? "Минимум"
            : "Минимум"
          : key === "1"
            ? lang === "bg"
              ? "Максимум"
              : "Максимум"
            : name}
        <input
          type="number"
          min="0"
          step="any"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </label>
    );
  if (typeof value === "string") {
    if (["image", "logo"].includes(key))
      return (
        <label>
          {name}
          <select value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="">—</option>
            {value && !media.some((m) => m.source_path === value) && (
              <option value={value}>
                {lang === "bg" ? "Текущо изображение" : "Текущее изображение"}
              </option>
            )}
            {media
              .filter((m) => m.kind === "image")
              .map((m) => (
                <option key={m.id} value={m.source_path}>
                  {m.title_bg || m.title_en}
                </option>
              ))}
          </select>
          {value && <img className={styles.cover} src={value} alt={name} />}
        </label>
      );
    const options: Record<string, string[]> = {
      season: ["auto", "winter", "off"],
      background: ["original", "cream", "sage", "forest"],
      status: ["included", "excluded", "not-applicable", "unconfirmed"],
    };
    if (options[key] && !(key === "background" && value.startsWith("#")))
      return (
        <label>
          {name}
          <select value={value} onChange={(e) => onChange(e.target.value)}>
            {options[key].map((o) => (
              <option key={o} value={o}>
                {{
                  auto: "Автоматично",
                  winter: "Зима",
                  off: "Изключено",
                  original: "Оригинал",
                  cream: "Крем",
                  sage: "Светлозелено",
                  forest: "Тъмнозелено",
                  included: "Включён / включен",
                  excluded: "Без НДС / без ДДС",
                  "not-applicable": "Не начисляется / не се начислява",
                  unconfirmed: "Не подтверждено / непотвърдено",
                }[o] || o}
              </option>
            ))}
          </select>
        </label>
      );
    return (
      <label>
        {name}
        {["description", "note", "included", "source", "body"].includes(key) ? (
          <textarea
            rows={4}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            type={
              ["brand", "background"].includes(key) && value.startsWith("#")
                ? "color"
                : ["start", "end"].includes(key)
                  ? "datetime-local"
                  : "text"
            }
            value={value}
            readOnly={key === "currency"}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </label>
    );
  }
  if (key === "appliesTo" && Array.isArray(value))
    return (
      <fieldset>
        <legend>{name}</legend>
        {[
          "subscription",
          "mowing",
          "hedge",
          "shrubs",
          "cleaning",
          "weeding",
          "lawn",
        ].map((id) => (
          <label key={id} className={styles.check}>
            <input
              type="checkbox"
              checked={value.includes(id)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...value, id]
                    : value.filter((v) => v !== id),
                )
              }
            />
            {fieldName(id, lang)}
          </label>
        ))}
      </fieldset>
    );
  if (Array.isArray(value))
    return (
      <fieldset>
        <legend>{name}</legend>
        {value.map((v, i) => (
          <div key={i} className={styles.card}>
            <Fields
              value={v}
              lang={lang}
              path={[...path, String(i)]}
              media={media}
              onChange={(next) =>
                onChange(value.map((x, j) => (j === i ? next : x)))
              }
            />
            {!["days"].includes(key) &&
              !(
                value.length === 2 && value.every((x) => typeof x === "number")
              ) && (
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                >
                  {lang === "bg" ? "Премахни" : "Убрать"}
                </button>
              )}
          </div>
        ))}
        {["pages", "rules"].includes(key) && (
          <button
            type="button"
            onClick={() =>
              onChange([
                ...value,
                key === "rules"
                  ? { from: "/bg/old", to: "/bg/new", permanent: true }
                  : path[0] === "seo"
                    ? {
                        path: "/bg",
                        title: "",
                        description: "",
                        image: "",
                        ogTitle: "",
                        ogDescription: "",
                      }
                    : "",
              ])
            }
          >
            {lang === "bg" ? "Добави" : "Добавить"}
          </button>
        )}
      </fieldset>
    );
  if (value && typeof value === "object")
    return (
      <div>
        {Object.entries(value).map(([k, v]) => {
          const update = (next: unknown) => onChange({ ...value, [k]: next });
          return typeof v === "object" && v !== null ? (
            <details key={k} open={path.length < 1}>
              <summary>{fieldName(k, lang)}</summary>
              <Fields
                value={v}
                onChange={update}
                lang={lang}
                path={[...path, k]}
                media={media}
              />
            </details>
          ) : (
            <Fields
              key={k}
              value={v}
              onChange={update}
              lang={lang}
              path={[...path, k]}
              media={media}
            />
          );
        })}
      </div>
    );
  return null;
}
export function ManagementWorkspace({
  section,
  lang,
  media,
  documents,
  refreshParent,
  initialKey,
}: {
  section:
    "settings" | "homepage" | "calculator" | "control" | "seo" | "statistics";
  lang: AdminLanguage;
  media: CmsMedia[];
  documents: CmsDocument[];
  refreshParent: () => Promise<void>;
  initialKey?: ConfigKey;
}) {
  const t = (ru: string, bg: string) => (lang === "bg" ? bg : ru);
  const [state, setState] = useState<State | null>(null),
    [key, setKey] = useState<ConfigKey>(
      initialKey ||
        (section === "homepage"
          ? "homepage"
          : section === "calculator"
            ? "calculator"
            : section === "seo"
              ? "seo"
              : "contacts"),
    );
  const [baseline, setBaseline] = useState("");
  const [frame, setFrame] = useState(false),
    [frameDevice, setFrameDevice] = useState<"desktop" | "mobile">("desktop"),
    [frameLocale, setFrameLocale] = useState<"bg" | "en">("bg");
  usePreviewDialog(frame, () => setFrame(false));
  const [value, setValue] = useState<unknown>(null),
    [revision, setRevision] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState(false),
    [storage, setStorage] = useState<{ objects: number; bytes: number } | null>(
      null,
    ),
    [albumTitle, setAlbumTitle] = useState("");
  const [moreHistory, setMoreHistory] = useState(true),
    [moreAudit, setMoreAudit] = useState(true);
  const [historyTable, setHistoryTable] = useState(""),
    [search, setSearch] = useState("");
  async function load() {
    const next = await managementRequest();
    setState(next);
    return next as State;
  }
  useEffect(() => {
    let cancelled = false;
    managementRequest()
      .then((data) => {
        if (!cancelled) setState(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const row = state.configurations.find((c) => c.key === key);
    let initial = defaults[key];
    const contact = documents.find(
      (d) => d.kind === "settings" && d.slug === "contacts",
    )?.content_bg.contact;
    if (contact && key === "contacts")
      initial = {
        email: contact.email,
        phoneDisplay: contact.phoneDisplay,
        phoneTel: contact.phoneTel,
        address: { bg: "", en: "" },
      };
    if (contact && key === "social")
      initial = {
        ...(defaults.social as object),
        ...contact,
        email: undefined,
        phoneDisplay: undefined,
        phoneTel: undefined,
      };
    if (key === "social" && contact)
      initial = {
        facebook: contact.facebook,
        instagram: contact.instagram,
        tiktok: contact.tiktok,
        youtube: contact.youtube,
        whatsapp: "",
      };
    const next = structuredClone(row?.draft || initial || {});
    setValue(next);
    setBaseline(JSON.stringify(next));
    setRevision(row?.revision ?? null);
    setPreview(false);
  }, [state, key, documents]);
  const dirty = value !== null && baseline !== JSON.stringify(value);
  useUnsavedChanges(
    dirty,
    t(
      "Есть несохранённые изменения. Отменить их?",
      "Има незапазени промени. Да се откажат ли?",
    ),
  );
  async function run(
    job: () => Promise<void>,
    success = t("Сохранено", "Запазено"),
  ) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await job();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }
  async function save(publish: boolean) {
    await managementRequest({
      action: "configuration",
      key,
      revision,
      value,
      publish,
    });
    await load();
    await refreshParent();
  }
  const home = value as Homepage | null;
  function move(from: number, to: number) {
    if (!home || to < 0 || to >= home.blocks.length) return;
    const blocks = [...home.blocks];
    blocks.splice(to, 0, blocks.splice(from, 1)[0]);
    setValue({ blocks });
  }
  function exportCsv() {
    run(
      async () => {
        const csv = await managementRequest(undefined, "csv");
        const url = URL.createObjectURL(
          new Blob([csv], { type: "text/csv;charset=utf-8" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = "inquiries.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      t("CSV скачан", "CSV е изтеглен"),
    );
  }
  if (!state)
    return (
      <section className={styles.card}>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <p>{t("Загрузка…", "Зареждане…")}</p>
        )}
      </section>
    );
  if (section === "statistics") return <Statistics lang={lang} />;
  const versions = state.versions.filter(
    (v) =>
      (!historyTable || v.entity_table === historyTable) &&
      (!search || `${v.entity_id} ${v.operation}`.includes(search)),
  );
  if (section === "control")
    return (
      <>
        <Feedback error={error} message={message} />
        <section className={styles.card}>
          <h2>{t("Облачное хранилище", "Облачно хранилище")}</h2>
          <button
            disabled={busy}
            onClick={() =>
              run(async () =>
                setStorage(await managementRequest(undefined, "storage")),
              )
            }
          >
            {t("Проверить объём", "Провери обема")}
          </button>
          {storage && (
            <p>
              {storage.objects} {t("объектов", "обекта")} ·{" "}
              {(storage.bytes / 1024 / 1024).toFixed(1)} MB ·{" "}
              {t("Лимит файла Free: 50 МБ", "Лимит на файл Free: 50 MB")}
            </p>
          )}
        </section>
        <section className={styles.card}>
          <h2>{t("Корзина", "Кошче")}</h2>
          {[
            ...state.trashMedia.map((m) => ({ ...m, table: "cms_media" })),
            ...state.trashDocuments.map((d) => ({
              ...d,
              table: "cms_documents",
            })),
            ...state.albums
              .filter((a) => a.deleted_at)
              .map((a) => ({ ...a, table: "cms_albums" })),
          ].map((item) => (
            <div className={styles.row} key={item.id}>
              <span>
                {"title_bg" in item
                  ? item.title_bg
                  : "slug" in item
                    ? item.slug
                    : ""}
              </span>
              <button
                disabled={busy}
                onClick={() =>
                  run(
                    async () => {
                      await managementRequest({
                        action: "trash",
                        table: item.table,
                        id: item.id,
                        restore: true,
                      });
                      await load();
                      await refreshParent();
                    },
                    t("Восстановлено", "Възстановено"),
                  )
                }
              >
                {t("Восстановить", "Възстанови")}
              </button>
            </div>
          ))}
        </section>
        <section className={styles.card}>
          <h2>{t("Альбомы", "Албуми")}</h2>
          <input
            aria-label={t("Название альбома", "Име на албума")}
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
          />
          <button
            disabled={busy || !albumTitle.trim()}
            onClick={() =>
              run(async () => {
                await managementRequest({
                  action: "album",
                  title_bg: albumTitle,
                  title_en: albumTitle,
                  sort_order: state.albums.length,
                });
                setAlbumTitle("");
                await load();
              })
            }
          >
            {t("Создать альбом", "Създай албум")}
          </button>
          {state.albums
            .filter((a) => !a.deleted_at)
            .map((a) => (
              <AlbumEditor
                key={a.id}
                album={a}
                lang={lang}
                busy={busy}
                save={(next) =>
                  run(async () => {
                    await managementRequest({ action: "album", ...next });
                    await load();
                  })
                }
                trash={() =>
                  run(async () => {
                    if (
                      !confirm(
                        t(
                          "Переместить альбом в корзину?",
                          "Преместване на албума в кошчето?",
                        ),
                      )
                    )
                      return;
                    await managementRequest({
                      action: "trash",
                      table: "cms_albums",
                      id: a.id,
                      restore: false,
                    });
                    await load();
                  })
                }
              />
            ))}
        </section>
        <section className={styles.card}>
          <h2>{t("История версий", "История на версиите")}</h2>
          <select
            aria-label="Тип записи"
            value={historyTable}
            onChange={(e) => setHistoryTable(e.target.value)}
          >
            <option value="">{t("Все записи", "Всички записи")}</option>
            {[
              "cms_documents",
              "cms_media",
              "cms_configurations",
              "cms_albums",
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <input
            placeholder={t("Поиск по ID", "Търсене по ID")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {versions.map((v) => (
            <details key={v.id}>
              <summary>
                {new Date(v.created_at).toLocaleString()} · {v.entity_table} ·{" "}
                {v.operation}
              </summary>
              <p>
                {String(
                  v.snapshot.slug ||
                    v.snapshot.title_bg ||
                    v.snapshot.key ||
                    v.entity_id,
                )}
              </p>
              <p>
                {String(
                  (v.snapshot.content_bg as { title?: string })?.title || "",
                )}
              </p>
              <button
                disabled={busy}
                onClick={() =>
                  run(
                    async () => {
                      if (
                        !confirm(
                          t(
                            "Восстановить эту версию? Настройки вернутся в черновик.",
                            "Възстановяване на тази версия? Настройките ще се запазят като чернова.",
                          ),
                        )
                      )
                        return;
                      await managementRequest({ action: "version", id: v.id });
                      await load();
                      await refreshParent();
                    },
                    t("Версия восстановлена", "Версията е възстановена"),
                  )
                }
              >
                {t("Восстановить версию", "Възстанови версия")}
              </button>
            </details>
          ))}
          {moreHistory && state.versions.length >= 100 && (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const next = await managementRequest(
                    undefined,
                    `history&kind=versions&offset=${state.versions.length}`,
                  );
                  setState({
                    ...state,
                    versions: [...state.versions, ...next.rows],
                  });
                  setMoreHistory(next.hasMore);
                })
              }
            >
              {t("Предыдущие версии", "Предишни версии")}
            </button>
          )}
        </section>
        <section className={styles.card}>
          <h2>{t("Журнал действий", "Дневник на действията")}</h2>
          {state.audit.map((a) => (
            <p key={a.id}>
              {new Date(a.created_at).toLocaleString()} · {a.entity_table} ·{" "}
              {a.operation} · {a.changed_fields.join(", ")}{" "}
              {a.previous_status && `(${a.previous_status} → ${a.next_status})`}
            </p>
          ))}
          <p>
            {t(
              "Журнал доступен только для чтения; имена и сообщения клиентов в него не копируются.",
              "Дневникът е само за четене; имената и съобщенията на клиентите не се копират в него.",
            )}
          </p>
          {moreAudit && state.audit.length >= 100 && (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const next = await managementRequest(
                    undefined,
                    `history&kind=audit&offset=${state.audit.length}`,
                  );
                  setState({ ...state, audit: [...state.audit, ...next.rows] });
                  setMoreAudit(next.hasMore);
                })
              }
            >
              {t("Предыдущие действия", "Предишни действия")}
            </button>
          )}
        </section>
        <section className={styles.card}>
          <h2>{t("Экспорт заявок", "Експорт на запитвания")}</h2>
          <button disabled={busy} onClick={exportCsv}>
            CSV ↓
          </button>
        </section>
      </>
    );
  const settingsKeys: ConfigKey[] =
    section === "settings"
      ? ["contacts", "social", "appearance", "languages", "promotions", "hours"]
      : section === "seo"
        ? ["seo", "redirects"]
        : section === "homepage"
          ? ["homepage"]
          : ["calculator"];
  return (
    <>
      <Feedback error={error} message={message} />
      <section className={styles.card}>
        <div className={styles.settingCards}>
          {settingsKeys.map((k) => (
            <button
              key={k}
              aria-pressed={key === k}
              onClick={() => {
                if (allowAdminNavigation()) setKey(k);
              }}
            >
              {fieldName(k, lang)}
            </button>
          ))}
        </div>
      </section>
      {section === "seo" && (
        <section className={styles.card}>
          <h2>Sitemap · robots.txt</h2>
          <div className={styles.actions}>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer">
              sitemap.xml ↗
            </a>
            <a href="/robots.txt" target="_blank" rel="noreferrer">
              robots.txt ↗
            </a>
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const [sitemap, robots] = await Promise.all([
                    fetch("/sitemap.xml", { cache: "no-store" }),
                    fetch("/robots.txt", { cache: "no-store" }),
                  ]);
                  if (!sitemap.ok || !robots.ok)
                    throw new Error(
                      `sitemap: HTTP ${sitemap.status}; robots: HTTP ${robots.status}`,
                    );
                  const xml = await sitemap.text();
                  const parsed = new DOMParser().parseFromString(
                    xml,
                    "application/xml",
                  );
                  if (parsed.querySelector("parsererror"))
                    throw new Error("Sitemap XML: ошибка / грешка");
                  const urls = Array.from(parsed.querySelectorAll("loc")).map(
                    (el) => el.textContent || "",
                  );
                  if (
                    urls.some((url) =>
                      new URL(url).pathname.startsWith("/admin"),
                    )
                  )
                    throw new Error("/admin обнаружен в sitemap");
                  const text = await robots.text();
                  if (!text.includes("Sitemap:"))
                    throw new Error("robots.txt: отсутствует Sitemap");
                  setMessage(
                    `sitemap: HTTP 200 · ${urls.length} URL; robots.txt: HTTP 200; /admin: отсутствует / липсва`,
                  );
                }, "sitemap.xml и robots.txt доступны / са достъпни")
              }
            >
              Проверить / Провери
            </button>
          </div>
        </section>
      )}
      <section className={styles.card}>
        <h2>{fieldName(key, lang)}</h2>
        <p>
          {t(
            "Сохранение черновика не меняет сайт. «Опубликовать» применяет настройки.",
            "Запазването на чернова не променя сайта. „Публикувай“ прилага настройките.",
          )}
        </p>
        <details className={styles.publicationTimeline}>
          <summary>
            {t(
              "История сохранений и публикаций",
              "История на запазванията и публикациите",
            )}
          </summary>
          {state.configurations
            .filter((c) => c.key === key)
            .map((c) => (
              <div key={c.id}>
                <p>
                  {t("Версия настроек", "Версия на настройките")}: {c.revision}{" "}
                  · {t("Последнее сохранение", "Последно запазване")}:{" "}
                  {new Date(c.updated_at).toLocaleString(
                    lang === "bg" ? "bg-BG" : "ru-RU",
                  )}
                </p>
                {state.audit
                  .filter(
                    (a) =>
                      a.entity_table === "cms_configurations" &&
                      a.entity_id === c.id &&
                      a.changed_fields.some(
                        (field) =>
                          field === "published_at" || field === "published",
                      ),
                  )
                  .map((a) => (
                    <p key={a.id}>
                      ● {t("Публикация", "Публикуване")} ·{" "}
                      {new Date(a.created_at).toLocaleString(
                        lang === "bg" ? "bg-BG" : "ru-RU",
                      )}
                    </p>
                  ))}
                <p>
                  {t(
                    "Восстановление предыдущих версий находится в разделе «Контроль и восстановление».",
                    "Възстановяването на предишни версии е в „Контрол и възстановяване“.",
                  )}
                </p>
              </div>
            ))}
          {!state.configurations.some((c) => c.key === key) && (
            <p>
              {t(
                "Эти настройки ещё не сохранялись.",
                "Тези настройки още не са запазвани.",
              )}
            </p>
          )}
        </details>
        {key === "homepage" && home ? (
          <>
            <p>
              {t(
                "Перетаскивайте блоки или используйте стрелки. Пустые поля сохраняют исходный текст и оформление.",
                "Плъзнете блоковете или използвайте стрелките. Празните полета запазват оригиналния текст и оформление.",
              )}
            </p>
            {home.blocks.map((block, i) => (
              <article
                className={styles.card}
                key={block.id}
                draggable
                onDragStart={(e) =>
                  e.dataTransfer.setData("text/plain", String(i))
                }
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = Number(e.dataTransfer.getData("text/plain"));
                  if (
                    Number.isInteger(from) &&
                    from >= 0 &&
                    from < home.blocks.length
                  )
                    move(from, i);
                }}
              >
                <div className={styles.blockThumbnail} aria-hidden="true">
                  {block.image ? (
                    <img src={block.image} alt="" />
                  ) : (
                    <div
                      className={`${styles.blockWireframe} ${styles[`wire-${block.type}`] || ""}`}
                    >
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                  <span className={styles.blockType}>
                    {fieldName(block.type, lang)}
                  </span>
                  <span className={styles.blockVisibility}>
                    {block.visible ? "●" : "○"}
                  </span>
                </div>
                <div className={styles.row}>
                  <strong>{fieldName(block.type, lang)}</strong>
                  <div className={styles.actions}>
                    <button disabled={i === 0} onClick={() => move(i, i - 1)}>
                      ↑
                    </button>
                    <button
                      disabled={i === home.blocks.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      ↓
                    </button>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={block.visible}
                        onChange={(e) =>
                          setValue({
                            blocks: home.blocks.map((b, j) =>
                              i === j ? { ...b, visible: e.target.checked } : b,
                            ),
                          })
                        }
                      />
                      {t("Показывать", "Показвай")}
                    </label>
                  </div>
                </div>
                {block.id.startsWith("custom-") && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            "Удалить этот новый блок?",
                            "Да се премахне ли този нов блок?",
                          ),
                        )
                      )
                        setValue({
                          blocks: home.blocks.filter((b) => b.id !== block.id),
                        });
                    }}
                  >
                    {t("Удалить новый блок", "Премахни новия блок")}
                  </button>
                )}
                <details>
                  <summary>
                    {t("Редактировать блок", "Редактирай блока")}
                  </summary>
                  <Fields
                    value={{
                      title: block.title,
                      description: block.description,
                      button: block.button,
                      href: block.href,
                      image: block.image,
                      background: block.background,
                    }}
                    onChange={(patch) =>
                      setValue({
                        blocks: home.blocks.map((b, j) =>
                          i === j ? { ...b, ...(patch as object) } : b,
                        ),
                      })
                    }
                    lang={lang}
                    media={media}
                  />
                </details>
              </article>
            ))}
            <div className={styles.actions}>
              {(["text", "image", "cta"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() =>
                    setValue({
                      blocks: [
                        ...home.blocks,
                        {
                          id: `custom-${Date.now()}`,
                          type,
                          visible: true,
                          title: { bg: "", en: "" },
                          description: { bg: "", en: "" },
                          button: { bg: "", en: "" },
                          href: "",
                          image: "",
                          background: "cream",
                        },
                      ],
                    })
                  }
                >
                  ＋ {fieldName(type, lang)}
                </button>
              ))}
            </div>
          </>
        ) : key === "languages" ? (
          <TranslationFields
            value={
              value as { texts: Record<string, { bg: string; en: string }> }
            }
            onChange={setValue}
            lang={lang}
          />
        ) : (
          <Fields
            value={value}
            onChange={setValue}
            lang={lang}
            path={key === "seo" ? ["seo"] : []}
            media={media}
          />
        )}
        <div className={styles.editorDock}>
          <span className={styles.saveState} role="status">
            {busy
              ? t("Сохранение…", "Запазване…")
              : dirty
                ? t("Не сохранено", "Незапазено")
                : t("Изменений нет", "Няма промени")}
          </span>
          <button
            disabled={busy}
            onClick={() =>
              run(
                () => save(false),
                t("Черновик сохранён", "Черновата е запазена"),
              )
            }
          >
            {t("Сохранить черновик", "Запази чернова")}
          </button>
          <button
            disabled={busy}
            onClick={() =>
              run(() => save(true), t("Опубликовано", "Публикувано"))
            }
          >
            {t("Опубликовать", "Публикувай")}
          </button>
          {key === "homepage" ? (
            <button
              disabled={busy}
              onClick={() =>
                run(
                  async () => {
                    await save(false);
                    setFrame(true);
                  },
                  t("Предпросмотр черновика открыт", "Прегледът е отворен"),
                )
              }
            >
              {t("Предпросмотр на сайте", "Преглед на сайта")}
            </button>
          ) : (
            <button onClick={() => setPreview((p) => !p)}>
              {t("Предпросмотр полей", "Преглед на полетата")}
            </button>
          )}
        </div>
        {preview && (
          <div className={styles.card}>
            <h3>{t("Предпросмотр изменений", "Преглед на промените")}</h3>
            <Summary value={value} lang={lang} />
            {key === "seo" && (
              <p>
                {t(
                  "Это пример отображения: Google может изменить заголовок и описание.",
                  "Това е пример: Google може да промени заглавието и описанието.",
                )}
              </p>
            )}
          </div>
        )}
      </section>
      {frame && (
        <div
          className={styles.previewOverlay}
          data-preview-dialog
          data-top-preview
          role="dialog"
          aria-modal="true"
          aria-label={t(
            "Предпросмотр главной страницы",
            "Преглед на началната страница",
          )}
          onKeyDown={(e) => {
            if (e.key === "Escape") setFrame(false);
          }}
        >
          <div className={styles.previewWindow}>
            <header>
              <h2>
                {t(
                  "Черновик главной страницы",
                  "Чернова на началната страница",
                )}
              </h2>
              <div className={styles.actions}>
                <button
                  aria-pressed={frameDevice === "desktop"}
                  onClick={() => setFrameDevice("desktop")}
                >
                  {t("Компьютер", "Компютър")}
                </button>
                <button
                  aria-pressed={frameDevice === "mobile"}
                  onClick={() => setFrameDevice("mobile")}
                >
                  {t("Телефон", "Телефон")}
                </button>
                <select
                  aria-label="BG / EN"
                  value={frameLocale}
                  onChange={(e) =>
                    setFrameLocale(e.target.value as "bg" | "en")
                  }
                >
                  <option value="bg">BG</option>
                  <option value="en">EN</option>
                </select>
                <button onClick={() => setFrame(false)}>
                  {t("Закрыть", "Затвори")} ×
                </button>
              </div>
            </header>
            <p className={styles.previewHint}>
              {t(
                "Это сохранённый черновик, доступный только администратору. Публикация выполняется отдельно.",
                "Това е запазена чернова, достъпна само за администратора. Публикуването е отделно действие.",
              )}
            </p>
            <div className={styles.previewCanvas}>
              <iframe
                title={t(
                  "Сайт — предпросмотр черновика",
                  "Сайт — преглед на чернова",
                )}
                key={`${frameDevice}-${frameLocale}`}
                src={`/${frameLocale}?cms-preview=homepage`}
                style={{
                  width: frameDevice === "mobile" ? 390 : 1140,
                  maxWidth: "none",
                }}
              />
            </div>
          </div>
        </div>
      )}
      {section === "settings" && (
        <section className={styles.card}>
          <h2>{t("Уведомления и доступ", "Известия и достъп")}</h2>
          <p>
            {t(
              "Заявки сохраняются в разделе клиентов. Уведомления внутри панели проверяются автоматически. Установка приложения и push доступны в обзоре; технические ключи не нужны для повседневной работы.",
              "Запитванията се запазват в раздела за клиенти. Известията в панела се проверяват автоматично. Инсталирането и push са в прегледа; технически ключове не са нужни за ежедневната работа.",
            )}
          </p>
        </section>
      )}
    </>
  );
}
function Feedback({ error, message }: { error: string; message: string }) {
  return (
    <>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {message && (
        <p role="status" className={styles.notice}>
          {message}
        </p>
      )}
    </>
  );
}
function AlbumEditor({
  album,
  lang,
  busy,
  save,
  trash,
}: {
  album: Album;
  lang: AdminLanguage;
  busy: boolean;
  save: (a: Album) => void;
  trash: () => void;
}) {
  const [value, setValue] = useState(album);
  return (
    <div className={styles.row}>
      <label>
        Български
        <input
          value={value.title_bg}
          onChange={(e) => setValue({ ...value, title_bg: e.target.value })}
        />
      </label>
      <label>
        English
        <input
          value={value.title_en}
          onChange={(e) => setValue({ ...value, title_en: e.target.value })}
        />
      </label>
      <button disabled={busy} onClick={() => save(value)}>
        {lang === "bg" ? "Запази" : "Сохранить"}
      </button>
      <button disabled={busy} onClick={trash}>
        {lang === "bg" ? "В кошчето" : "В корзину"}
      </button>
    </div>
  );
}
function Summary({ value, lang }: { value: unknown; lang: AdminLanguage }) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object")
    return (
      <span>
        {typeof value === "boolean" ? (value ? "✓" : "—") : String(value)}
      </span>
    );
  return (
    <dl>
      {Object.entries(value).map(([k, v]) => (
        <div key={k}>
          <dt>
            <strong>{fieldName(k, lang)}</strong>
          </dt>
          <dd>
            <Summary value={v} lang={lang} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
function TranslationFields({
  value,
  onChange,
  lang,
}: {
  value: { texts: Record<string, { bg: string; en: string }> };
  onChange: (v: unknown) => void;
  lang: AdminLanguage;
}) {
  const bg = getMessages("bg"),
    en = getMessages("en");
  const fields: { key: string; bg: string; en: string }[] = [];
  function walk(
    a: Record<string, unknown>,
    b: Record<string, unknown>,
    prefix = "",
  ) {
    for (const [k, v] of Object.entries(a)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (typeof v === "string")
        fields.push({
          key,
          bg: v,
          en: typeof b[k] === "string" ? (b[k] as string) : "",
        });
      else if (v && typeof v === "object" && !Array.isArray(v))
        walk(
          v as Record<string, unknown>,
          (b[k] || {}) as Record<string, unknown>,
          key,
        );
    }
  }
  walk(
    bg as unknown as Record<string, unknown>,
    en as unknown as Record<string, unknown>,
  );
  const [search, setSearch] = useState("");
  return (
    <>
      <input
        placeholder={
          lang === "bg" ? "Търсене по текущ текст" : "Поиск по текущему тексту"
        }
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {fields
        .filter((f) =>
          `${f.bg} ${f.en}`.toLowerCase().includes(search.toLowerCase()),
        )
        .map((f) => (
          <details key={f.key}>
            <summary>{f.bg.slice(0, 85)}</summary>
            {(["bg", "en"] as const).map((l) => (
              <label key={l}>
                {l === "bg" ? "Български" : "English"}
                <textarea
                  value={value.texts[f.key]?.[l] ?? f[l]}
                  onChange={(e) =>
                    onChange({
                      texts: {
                        ...value.texts,
                        [f.key]: {
                          bg: value.texts[f.key]?.bg ?? f.bg,
                          en: value.texts[f.key]?.en ?? f.en,
                          [l]: e.target.value,
                        },
                      },
                    })
                  }
                />
              </label>
            ))}
          </details>
        ))}
    </>
  );
}
export function InquiryNotes({
  id,
  lang,
}: {
  id: string;
  lang: AdminLanguage;
}) {
  const [history, setHistory] = useState<
    {
      id: string;
      previous_status: string | null;
      next_status: string | null;
      created_at: string;
    }[]
  >([]);
  const [comments, setComments] = useState<Comment[]>([]),
    [body, setBody] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open)
          managementRequest(undefined, `inquiry-history&id=${id}`)
            .then((d) => {
              setComments(d.comments);
              setHistory(d.history);
            })
            .catch((e) => setError(e.message));
      }}
    >
      <summary>
        {lang === "bg"
          ? "Коментари на администратора"
          : "Комментарии администратора"}
      </summary>
      {history.map((h) => (
        <p key={h.id}>
          {new Date(h.created_at).toLocaleString()} · {h.previous_status || "—"}{" "}
          → {h.next_status || "—"}
        </p>
      ))}
      {comments.map((c) => (
        <p key={c.id}>
          {new Date(c.created_at).toLocaleString()} · {c.body}
        </p>
      ))}
      <textarea
        aria-label={lang === "bg" ? "Нов коментар" : "Новый комментарий"}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <button
        disabled={busy || !body.trim()}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const c = await managementRequest({
              action: "comment",
              inquiryId: id,
              body,
            });
            setComments((old) => [...old, c]);
            setBody("");
          } catch (e) {
            setError(e instanceof Error ? e.message : "Ошибка");
          } finally {
            setBusy(false);
          }
        }}
      >
        {lang === "bg" ? "Добави коментар" : "Добавить комментарий"}
      </button>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
export function csvDownload(rows: Record<string, unknown>[]) {
  const keys = [
    "name",
    "email",
    "phone",
    "service",
    "status",
    "created_at",
    "message",
  ];
  const text =
    "\uFEFF" +
    [
      keys.map(csvCell).join(","),
      ...rows.map((r) => keys.map((k) => csvCell(r[k])).join(",")),
    ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "filtered-inquiries.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Statistics({ lang }: { lang: AdminLanguage }) {
  const today = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const [start, setStart] = useState(() => {
      const d = new Date(today());
      d.setUTCDate(d.getUTCDate() - 6);
      return d.toISOString().slice(0, 10);
    }),
    [end, setEnd] = useState(today),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [report, setReport] = useState<Record<string, unknown> | null>(null);
  const t = (ru: string, bg: string) => (lang === "bg" ? bg : ru);
  async function load() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        `/api/admin/manage?action=statistics&start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`,
        { cache: "no-store" },
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setReport(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }
  function period(days: number, yesterday = false) {
    const d = new Date(today());
    if (yesterday) d.setUTCDate(d.getUTCDate() - 1);
    const end = d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() - (days - 1));
    setStart(d.toISOString().slice(0, 10));
    setEnd(end);
  }
  return (
    <section className={styles.card}>
      <h2>Google Analytics 4 · Search Console</h2>
      <div className={styles.actions}>
        <button onClick={() => period(1)}>{t("Сегодня", "Днес")}</button>
        <button onClick={() => period(1, true)}>{t("Вчера", "Вчера")}</button>
        <button onClick={() => period(7)}>7 {t("дней", "дни")}</button>
        <button onClick={() => period(30)}>30 {t("дней", "дни")}</button>
      </div>
      <label>
        {t("Начало", "Начало")}
        <input
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        {t("Конец", "Край")}
        <input
          type="date"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
      <button disabled={busy} onClick={load}>
        {busy
          ? t("Загрузка…", "Зареждане…")
          : t("Получить реальные отчёты", "Зареди реални отчети")}
      </button>
      {error && <p role="alert">{error}</p>}
      {report && report.connected !== true && (
        <p role="status">{String(report.error)}</p>
      )}
      {report?.connected === true && (
        <>
          <p>{String(report.note)}</p>
          {[
            [
              "overview",
              t(
                "Посетители, сеансы, просмотры",
                "Посетители, сесии, показвания",
              ),
            ],
            ["sources", t("Источники трафика", "Източници на трафик")],
            ["pages", t("Популярные страницы", "Популярни страници")],
            [
              "events",
              t(
                "Калькулятор, заявки и контактные клики",
                "Калкулатор, запитвания и контактни кликвания",
              ),
            ],
            [
              "search",
              t("Поисковые запросы и позиции", "Заявки за търсене и позиции"),
            ],
          ].map(([key, title]) => (
            <GoogleTable key={key} title={title} value={report[key]} />
          ))}
        </>
      )}
    </section>
  );
}
function GoogleTable({ title, value }: { title: string; value: unknown }) {
  const result = value as {
    error?: string;
    data?: {
      dimensionHeaders?: { name: string }[];
      metricHeaders?: { name: string }[];
      rows?: {
        dimensionValues?: { value: string }[];
        metricValues?: { value: string }[];
        keys?: string[];
        clicks?: number;
        impressions?: number;
        ctr?: number;
        position?: number;
      }[];
    };
  };
  return (
    <section className={styles.card}>
      <h3>{title}</h3>
      {result?.error ? (
        <p role="alert">{result.error}</p>
      ) : !result?.data?.rows?.length ? (
        <p>Нет доступных строк / Няма налични редове</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                {(result.data.dimensionHeaders || result.data.metricHeaders
                  ? [
                      ...(result.data.dimensionHeaders || []),
                      ...(result.data.metricHeaders || []),
                    ].map((h) => h.name)
                  : [
                      "Запрос / Заявка",
                      "Клики / Кликвания",
                      "Показы / Импресии",
                      "CTR",
                      "Позиция",
                    ]
                ).map((name) => (
                  <th key={name} style={{ padding: 8, textAlign: "left" }}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.data.rows.map((row, i) => (
                <tr key={i}>
                  {[
                    ...(row.keys || []),
                    ...(row.dimensionValues || []).map((v) => v.value),
                    ...(row.metricValues || []).map((v) => v.value),
                    ...(row.position !== undefined
                      ? [row.clicks, row.impressions, row.ctr, row.position]
                      : []),
                  ].map((v, j) => (
                    <td key={j} style={{ padding: 8 }}>
                      {String(v ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
