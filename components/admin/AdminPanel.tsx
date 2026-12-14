"use client";
import { createVideoPoster } from "@/lib/cms/video-poster";
import { prepareUpload, sendUpload } from "@/lib/cms/upload";
/* eslint-disable @next/next/no-img-element -- private original media and object-URL upload previews */
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { zipSync, strToU8 } from "fflate";
import {
  contentSchema,
  type CmsDocument,
  type CmsMedia,
  type Category,
} from "@/lib/cms/model";
import styles from "./admin.module.css";
import { usePreviewDialog } from "./usePreviewDialog";
import { InquiryDashboard } from "./InquiryDashboard";
import { MediaViewer } from "./MediaViewer";
import { AdminInstall } from "./AdminInstall";
import { AdminPush } from "./AdminPush";
import { useUnsavedChanges, allowAdminNavigation } from "./useUnsavedChanges";
import { adminText } from "@/lib/cms/admin-language";
import { changedRecord, publicationLabel } from "@/lib/cms/admin-experience";
import {
  ManagementWorkspace,
  InquiryNotes,
  managementRequest,
  csvDownload,
  type AdminLanguage,
} from "./ManagementWorkspace";
type Inquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  service: string;
  message: string;
  source: string;
  status: string;
  created_at: string;
};
type Data = {
  media: CmsMedia[];
  documents: CmsDocument[];
  categories: Category[];
  inquiries: Inquiry[];
};
const empty: Data = { media: [], documents: [], categories: [], inquiries: [] };
const menus = [
  "Обзор",
  "Галерея",
  "Услуги",
  "Блог",
  "Заявки клиентов",
  "Настройки сайта",
  "Главная страница",
  "Калькулятор",
  "Контроль и восстановление",
  "SEO",
  "Статистика",
  "Техническое обслуживание",
];
const bgMenus = [
  "Преглед",
  "Галерия",
  "Услуги",
  "Блог",
  "Запитвания",
  "Настройки на сайта",
  "Начална страница",
  "Калкулатор",
  "Контрол и възстановяване",
  "SEO",
  "Статистика",
  "Техническа поддръжка",
];
async function api(action: string, body?: unknown) {
  const r = await fetch(`/api/admin/${action}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Ошибка запроса");
  return data;
}
function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function Field({
  label,
  value,
  onChange,
  large = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  large?: boolean;
  type?: string;
}) {
  return (
    <label>
      {label}
      {large ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={5}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
export function AdminPanel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState("");
  const [checking, setChecking] = useState(true);
  const [data, setData] = useState<Data>(empty);
  const [page, setPage] = useState(0);
  const [settingsTab, setSettingsTab] = useState<"contacts" | "promotions">(
    "contacts",
  );
  const [adminLang, setAdminLang] = useState<AdminLanguage>("ru");
  const t = (value: string) => adminText(value, adminLang);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width:900px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newInquiries, setNewInquiries] = useState(0);
  const inquiryCount = useRef<number | null>(null);
  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkAlbum, setBulkAlbum] = useState("");
  const [albums, setAlbums] = useState<
    { id: string; title_bg: string; deleted_at: string | null }[]
  >([]);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const check = async () => {
      try {
        const next = await api("data");
        if (!alive) return;
        const count = next.inquiries.filter(
          (i: Inquiry) => i.status === "new",
        ).length;
        if (inquiryCount.current !== null && count > inquiryCount.current)
          setNewInquiries(count - inquiryCount.current);
        inquiryCount.current = count;
      } catch {
        /* Existing error UI handles explicit refresh. */
      }
    };
    check();
    const timer = setInterval(check, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [user]);
  useEffect(() => {
    if (page === 1)
      managementRequest()
        .then((d) => setAlbums(d.albums))
        .catch(() => {});
  }, [page]);
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const aside = document.getElementById("cms-navigation");
    aside?.querySelector<HTMLElement>("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
      if (e.key === "Tab" && aside) {
        const all = Array.from(
          aside.querySelectorAll<HTMLElement>("button:not(:disabled),a[href]"),
        );
        if (e.shiftKey && document.activeElement === all[0]) {
          e.preventDefault();
          all.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === all.at(-1)) {
          e.preventDefault();
          all[0]?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [menuOpen]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [media, setMedia] = useState<CmsMedia | null>(null);
  const [doc, setDoc] = useState<CmsDocument | null>(null);
  const [category, setCategory] = useState<Partial<Category> | null>(null);
  const [lang, setLang] = useState<"bg" | "en">("bg");
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const uploadInput = useRef<HTMLInputElement>(null);
  const [uploadAccept, setUploadAccept] = useState(
    "image/jpeg,image/png,image/webp,image/avif,video/mp4",
  );
  const [viewer, setViewer] = useState<number | null>(null);
  const [documentPreview, setDocumentPreview] = useState(false);
  const [documentDevice, setDocumentDevice] = useState<"desktop" | "mobile">(
    "desktop",
  );
  usePreviewDialog(documentPreview, () => setDocumentPreview(false));
  const [recordBaseline, setRecordBaseline] = useState("");
  const activeRecord = doc || media || category;
  const recordDirty =
    Boolean(activeRecord) && changedRecord(recordBaseline, activeRecord);
  const discardMessage =
    adminLang === "bg"
      ? "Има незапазени промени. Да се откажат ли?"
      : "Есть несохранённые изменения. Отменить их?";
  useUnsavedChanges(recordDirty || files.length > 0, discardMessage);
  function openDoc(value: CmsDocument) {
    if (!allowAdminNavigation()) return;
    const pending = data.documents.find(
      (d) => d.content_bg.adminDraftOf === value.id,
    );
    const next = pending
      ? {
          ...pending,
          id: value.id,
          slug: pending.content_bg.adminDraftSlug || value.slug,
          content_bg: {
            ...pending.content_bg,
            adminDraftOf: undefined,
            adminDraftSlug: undefined,
          },
        }
      : value;
    setRecordBaseline(JSON.stringify(next));
    setDocumentPreview(false);
    setDoc(next);
  }
  function openMedia(value: CmsMedia) {
    if (!allowAdminNavigation()) return;
    setRecordBaseline(JSON.stringify(value));
    setMedia(value);
  }
  function openCategory(value: Partial<Category>) {
    if (!allowAdminNavigation()) return;
    setRecordBaseline(JSON.stringify(value));
    setCategory(value);
  }
  function closeRecord() {
    if (busy) return;
    if (recordDirty && !window.confirm(discardMessage)) return;
    setDoc(null);
    setMedia(null);
    setCategory(null);
  }
  function goTo(next: number) {
    if (!allowAdminNavigation()) return;
    setPage(next);
    setMenuOpen(false);
    setQuery("");
    setStatus("");
    setDoc(null);
    setMedia(null);
    setSelectedIds([]);
  }
  function quickUpload(video: boolean) {
    if (!allowAdminNavigation()) return;
    const accept = video
      ? "video/mp4"
      : "image/jpeg,image/png,image/webp,image/avif";
    setUploadAccept(accept);
    if (uploadInput.current) {
      uploadInput.current.accept = accept;
      uploadInput.current.click();
    }
  }

  const onEditorEscape = useEffectEvent(() => closeRecord());
  const editorOpen = Boolean(media || doc || category);
  useEffect(() => {
    if (!editorOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialog = document.querySelector<HTMLElement>("[data-cms-editor]");
    dialog?.querySelector<HTMLElement>("input,button,textarea,select")?.focus();
    function key(e: KeyboardEvent) {
      if (document.querySelector("[data-top-preview]")) return;
      if (e.key === "Escape") {
        onEditorEscape();
      }
      if (e.key === "Tab" && dialog) {
        const all = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            "input,button,textarea,select,a[href]",
          ),
        ).filter((el) => !el.hasAttribute("disabled"));
        const first = all[0],
          last = all.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [editorOpen]);
  const dragging = useRef<string | null>(null);
  const previews = useRef<string[]>([]);
  async function refresh() {
    setData(await api("data"));
  }
  async function run(work: () => Promise<void>, success = t("Сохранено")) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await work();
      setMessage(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Ошибка операции"));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    api("session")
      .then(async (s) => {
        setUser(s.email);
        await refresh();
      })
      .catch((e) => {
        if (!String(e.message).includes("Войдите")) setError(e.message);
      })
      .finally(() => {
        setChecking(false);
        const section = new URLSearchParams(window.location.search).get(
          "section",
        );
        if (section === "inquiries") setPage(4);
        if (section === "gallery") setPage(1);
      });
    return () => previews.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  function newDoc(kind: CmsDocument["kind"]) {
    setLang("bg");
    const initial: CmsDocument = {
      id: "",
      kind,
      slug: "",
      content_bg: contentSchema.parse({}),
      content_en: contentSchema.parse({}),
      seo_title_bg: "",
      seo_title_en: "",
      seo_description_bg: "",
      seo_description_en: "",
      cover_media_id: null,
      published: false,
      sort_order: data.documents.filter((d) => d.kind === kind).length,
    };
    openDoc(initial);
  }
  function selectFiles(list: FileList | null) {
    previews.current.forEach((u) => URL.revokeObjectURL(u));
    const items = Array.from(list || []).map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    previews.current = items.map((i) => i.url);
    setFiles(items);
  }
  async function generatePoster(id: string, source: string) {
    const blob = await createVideoPoster(source);
    const ticket = await api("video-poster", { id });
    await sendUpload(ticket.signedUrl, blob, setProgress);
    return await api("video-poster", {
      id,
      complete: true,
      version: ticket.version,
    });
  }
  async function upload() {
    for (const [i, item] of files.entries()) {
      const { file } = item;
      if (
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/avif",
          "video/mp4",
        ].includes(file.type)
      )
        throw new Error(
          `${file.name}: поддерживаются JPG, PNG, WebP, AVIF и MP4`,
        );
      if (file.size > 50 * 1024 * 1024)
        throw new Error(`${file.name}: максимум 50 МБ на бесплатном тарифе`);
      setMessage(`Загрузка ${i + 1}/${files.length}: ${file.name}`);
      setProgress(0);
      const dimensions = await new Promise<{ width?: number; height?: number }>(
        (resolve) => {
          if (file.type === "video/mp4") return resolve({});
          const image = new Image();
          image.onload = () =>
            resolve({ width: image.naturalWidth, height: image.naturalHeight });
          image.onerror = () => resolve({});
          image.src = item.url;
        },
      );
      setMessage(`Чтение файла ${i + 1}/${files.length}: ${file.name}`);
      const prepared = await prepareUpload(file);
      setMessage(`Отправка оригинала ${i + 1}/${files.length}: ${file.name}`);
      const result = await api("upload", {
        name: file.name,
        type: file.type,
        size: file.size,
        ...dimensions,
      });
      try {
        await sendUpload(result.signedUrl, prepared, setProgress);
        try {
          if (file.type === "video/mp4") {
            setMessage(
              `Создание обложки видео ${i + 1}/${files.length}: ${file.name}`,
            );
            const source = URL.createObjectURL(prepared);
            try {
              await generatePoster(result.media.id, source);
            } finally {
              URL.revokeObjectURL(source);
            }
          }
          if (result.thumbnailSignedUrl) {
            setMessage(
              `Создание миниатюры ${i + 1}/${files.length}: ${file.name}`,
            );
            const thumbnail = await new Promise<Blob>((resolve, reject) => {
              const image = new Image();
              image.onload = () => {
                const ratio = Math.min(
                  1,
                  1000 / Math.max(image.naturalWidth, image.naturalHeight),
                );
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(image.naturalWidth * ratio);
                canvas.height = Math.round(image.naturalHeight * ratio);
                const ctx = canvas.getContext("2d");
                if (!ctx)
                  return reject(new Error(t("Не удалось обработать фото")));
                ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(
                  (b) =>
                    b
                      ? resolve(b)
                      : reject(new Error(t("Ошибка оптимизации изображения"))),
                  "image/webp",
                  0.82,
                );
              };
              image.onerror = () =>
                reject(new Error(t("Изображение не читается браузером")));
              image.src = item.url;
            });
            await sendUpload(result.thumbnailSignedUrl, thumbnail, setProgress);
          }
        } catch {
          // Original is already stored. A thumbnail failure must not delete it.
          setError(
            t(
              "Оригинал сохранён как черновик, но миниатюра или обложка не создана. Для видео повторите создание обложки в редакторе или выберите фото вручную.",
            ),
          );
        }
      } catch (e) {
        setMessage(
          t(
            "Черновик сохранён. После обрыва связи оригинал мог успеть загрузиться — проверьте карточку перед повторной отправкой.",
          ),
        );
        try {
          await refresh();
        } catch {
          /* Preserve the original upload error. */
        }
        throw e;
      }
    }
    previews.current.forEach((u) => URL.revokeObjectURL(u));
    previews.current = [];
    setFiles([]);
    setProgress(0);
    await refresh();
  }
  async function remove(table: string, id: string) {
    if (
      !confirm(
        t(
          "Удалить материал? Исходные файлы сохраняются для восстановления. Статьи и услуги будут скрыты.",
        ),
      )
    )
      return;
    await run(async () => {
      await api("delete", { table, id, confirm: true });
      setDoc(null);
      setMedia(null);
      setCategory(null);
      await refresh();
    });
  }
  async function reorder(
    table: "media" | "documents" | "categories",
    ids: string[],
    from: string,
    to: string,
  ) {
    const list = [...ids];
    const start = list.indexOf(from);
    const end = list.indexOf(to);
    if (start < 0 || end < 0 || start === end) return;
    list.splice(start, 1);
    list.splice(end, 0, from);
    await run(async () => {
      await api("reorder", { table, ids: list });
      await refresh();
    });
  }
  async function backup() {
    const manifest = await api("backup");
    const archive: Record<string, Uint8Array> = {
      "manifest.json": strToU8(JSON.stringify(manifest, null, 2)),
    };
    let size = 0;
    for (const [i, m] of (manifest.media as CmsMedia[]).entries()) {
      const poster = m.poster_path?.match(
        /^\/media\/([a-f0-9-]{36})\?poster=([a-f0-9-]{36})$/,
      );
      if (poster) {
        const response = await fetch(m.poster_path!);
        if (!response.ok)
          throw new Error(t("Не удалось скачать обложку для копии"));
        const bytes = new Uint8Array(await response.arrayBuffer());
        size += bytes.length;
        if (size > 150 * 1024 * 1024)
          throw new Error(t("Архив превышает 150 МБ"));
        archive[`media/${poster[1]}.${poster[2]}.poster.webp`] = bytes;
      }
      if (!m.storage_path) continue;
      setMessage(`Резервное копирование файла ${i + 1}/${data.media.length}`);
      const { url } = await api("file", { id: m.id });
      const r = await fetch(url);
      if (!r.ok) throw new Error(t("Не удалось скачать файл для копии"));
      const bytes = new Uint8Array(await r.arrayBuffer());
      size += bytes.length;
      if (size > 150 * 1024 * 1024)
        throw new Error(
          t(
            "Для архива больше 150 МБ используйте отдельную выгрузку оригиналов и JSON. Рекомендуется компьютер.",
          ),
        );
      archive[`media/${m.storage_path}`] = bytes;
    }
    download(
      `bg-green-yard-backup-${new Date().toISOString().slice(0, 10)}.zip`,
      new Blob([new Uint8Array(zipSync(archive, { level: 0 }))], {
        type: "application/zip",
      }),
    );
  }
  if (checking)
    return (
      <main className={styles.login}>
        <p>{t("Проверка доступа…")}</p>
      </main>
    );
  if (!user)
    return (
      <main className={styles.login}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await api("login", { email, password });
              setPassword("");
              const s = await api("session");
              setUser(s.email);
              await refresh();
            }, t("Вход выполнен"));
          }}
        >
          <Link href="/bg">
            <img src="/logo-new.svg" alt="BG GREEN YARD" width={220} />
          </Link>
          <p className={styles.eyebrow}>{t("Панель управления")}</p>
          <h1>{t("Добро пожаловать")}</h1>
          <label>
            {adminLang === "bg" ? "Език" : "Язык"}
            <select
              value={adminLang}
              onChange={(e) => setAdminLang(e.target.value as AdminLanguage)}
            >
              <option value="ru">Русский</option>
              <option value="bg">Български</option>
            </select>
          </label>
          <p>{t("Вход только для администратора сайта.")}</p>
          <Field
            label={t("Электронная почта")}
            type="email"
            value={email}
            onChange={setEmail}
          />
          <Field
            label={t("Пароль")}
            type="password"
            value={password}
            onChange={setPassword}
          />
          <button disabled={busy}>{t("Войти")}</button>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <details>
            <summary>{t("Первый вход")}</summary>
            <p>
              В Supabase создайте подтверждённого пользователя с разрешённым
              email. Задайте новый пароль самостоятельно. Инструкция:
              docs/admin-cms.md в репозитории. Регистрация посетителей не даёт
              административных прав.
            </p>
          </details>
        </form>
      </main>
    );
  const docs = data.documents.filter(
    (d) =>
      !d.content_bg.adminDraftOf &&
      d.kind === (page === 2 ? "service" : page === 3 ? "post" : "banner"),
  );
  const filteredMedia = data.media.filter((m) =>
    `${m.title_bg} ${m.title_en}`.toLowerCase().includes(query.toLowerCase()),
  );
  const filteredInquiries = data.inquiries.filter(
    (i) =>
      (!status || i.status === status) &&
      `${i.name} ${i.email} ${i.phone} ${i.service}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const editContent = doc
    ? lang === "bg"
      ? doc.content_bg
      : doc.content_en
    : null;
  async function saveMedia(published: boolean) {
    if (!media) return;
    await run(
      async () => {
        const saved = await api("save", {
          table: "media",
          record: { ...media, published },
        });
        setMedia(saved);
        setRecordBaseline(JSON.stringify(saved));
        await refresh();
      },
      published
        ? adminLang === "bg"
          ? "Публикувано"
          : "Опубликовано"
        : adminLang === "bg"
          ? "Запазено като непубликуван материал"
          : "Сохранено как неопубликованный материал",
    );
  }
  async function saveDocument(published: boolean) {
    if (!doc) return;
    await run(
      async () => {
        const saved = await api(published ? "save" : "document-draft", {
          table: "documents",
          record: { ...doc, published, id: doc.id || undefined },
        });
        setDoc(saved);
        setRecordBaseline(JSON.stringify(saved));
        await refresh();
      },
      published
        ? adminLang === "bg"
          ? "Публикувано"
          : "Опубликовано"
        : adminLang === "bg"
          ? "Черновата е запазена"
          : "Черновик сохранён",
    );
  }
  function patchContent(key: string, value: unknown) {
    if (!doc || !editContent) return;
    setDoc({
      ...doc,
      [lang === "bg" ? "content_bg" : "content_en"]: {
        ...editContent,
        [key]: value,
      },
    });
  }
  return (
    <div className={styles.shell} lang={adminLang}>
      <input
        ref={uploadInput}
        className={styles.hiddenPicker}
        type="file"
        multiple
        accept={uploadAccept}
        aria-label={
          adminLang === "bg"
            ? "Бързо качване на файлове"
            : "Быстрая загрузка файлов"
        }
        onChange={(e) => {
          if (e.target.files?.length) {
            selectFiles(e.target.files);
            setPage(1);
          }
          e.target.value = "";
        }}
      />

      <div className={styles.mobileBar}>
        <button
          aria-controls="cms-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={
            adminLang === "bg" ? t("Отвори менюто") : t("Открыть меню")
          }
        >
          ☰
        </button>
        <strong>BG GREEN YARD</strong>
        <select
          aria-label="Язык / Език"
          value={adminLang}
          onChange={(e) => setAdminLang(e.target.value as AdminLanguage)}
        >
          <option value="ru">RU</option>
          <option value="bg">BG</option>
        </select>
      </div>
      {menuOpen && (
        <button
          className={styles.menuBackdrop}
          aria-label={
            adminLang === "bg" ? t("Затвори менюто") : t("Закрыть меню")
          }
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        id="cms-navigation"
        inert={mobile && !menuOpen ? true : undefined}
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ""}`}
      >
        <button
          className={styles.mobileClose}
          onClick={() => setMenuOpen(false)}
        >
          {adminLang === "bg" ? t("Затвори") : t("Закрыть")} ×
        </button>
        <Link href="/bg" className={styles.brand}>
          BG GREEN YARD<span>{t("Управление сайтом")}</span>
        </Link>
        <nav>
          {(adminLang === "bg" ? bgMenus : menus).map((m, i) => (
            <button
              key={m}
              disabled={!data.documents.length && i > 0 && i !== 11}
              aria-current={page === i ? "page" : undefined}
              onClick={() => goTo(i)}
            >
              <MenuIcon index={i} />
              {m}
            </button>
          ))}
        </nav>
        <p>{user}</p>
        <a href="/bg" target="_blank" rel="noreferrer">
          {t("Открыть сайт ↗")}
        </a>
        <button
          disabled={busy}
          onClick={() =>
            run(async () => {
              if (!allowAdminNavigation()) return;
              await api("logout", {});
              setUser("");
              setData(empty);
            }, t("Вы вышли из системы"))
          }
        >
          {t("Выйти")}
        </button>
      </aside>
      <main className={styles.main}>
        <header>
          <select
            className={styles.desktopLanguage}
            aria-label="Язык / Език"
            value={adminLang}
            onChange={(e) => setAdminLang(e.target.value as AdminLanguage)}
          >
            <option value="ru">{t("Русский")}</option>
            <option value="bg">{t("Български")}</option>
          </select>
          <div>
            <p className={styles.eyebrow}>BG GREEN YARD / CMS</p>
            <h1>{(adminLang === "bg" ? bgMenus : menus)[page]}</h1>
          </div>
          <button
            disabled={busy}
            onClick={() => {
              if (allowAdminNavigation()) run(refresh, t("Данные обновлены"));
            }}
          >
            {t("Обновить")}
          </button>
        </header>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        {message && (
          <p role="status" className={styles.notice}>
            <span aria-hidden="true">✓ </span>
            {message}
            <button
              className={styles.dismissNotice}
              aria-label={
                adminLang === "bg"
                  ? "Затвори известието"
                  : "Закрыть уведомление"
              }
              onClick={() => setMessage("")}
            >
              ×
            </button>
          </p>
        )}
        {busy && <p role="status">{t("Выполняется операция…")}</p>}
        {newInquiries > 0 && (
          <p role="status" className={styles.notice}>
            {adminLang === "bg" ? t("Нови запитвания") : t("Новые заявки")}:{" "}
            {newInquiries}{" "}
            <button
              onClick={() => {
                setPage(4);
                setNewInquiries(0);
                run(refresh);
              }}
            >
              {adminLang === "bg" ? t("Отвори") : t("Открыть")}
            </button>
          </p>
        )}
        {page >= 6 && page <= 10 && (
          <ManagementWorkspace
            key={page}
            section={
              page === 6
                ? "homepage"
                : page === 7
                  ? "calculator"
                  : page === 8
                    ? "control"
                    : page === 9
                      ? "seo"
                      : "statistics"
            }
            lang={adminLang}
            media={data.media}
            documents={data.documents}
            refreshParent={refresh}
          />
        )}
        {page === 0 && (
          <>
            <section className={styles.welcome}>
              <div>
                <p className={styles.eyebrow}>
                  {adminLang === "bg"
                    ? "ВАШИЯТ САЙТ. ВАШИЯТ КОНТРОЛ."
                    : "ВАШ САЙТ. ВАШ КОНТРОЛЬ."}
                </p>
                <h2>
                  {adminLang === "bg"
                    ? "Нека създадем нещо красиво"
                    : "Создавайте, публикуйте, развивайте"}
                </h2>
                <p>
                  {adminLang === "bg"
                    ? "Материали, съдържание и клиенти — на едно място."
                    : "Материалы, контент и обращения клиентов — в одном месте."}
                </p>
              </div>
              <a href="/bg" target="_blank" rel="noreferrer">
                {adminLang === "bg" ? "Отвори сайта" : "Открыть сайт"} ↗
              </a>
            </section>
            <section
              className={styles.quickActions}
              aria-label={
                adminLang === "bg" ? "Бързи действия" : "Быстрые действия"
              }
            >
              <button onClick={() => quickUpload(false)}>
                <MenuIcon index={1} />
                <span>
                  {adminLang === "bg" ? "Качи снимки" : "Загрузить фото"}
                </span>
              </button>
              <button onClick={() => quickUpload(true)}>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <rect x="3" y="5" width="14" height="14" rx="3" />
                  <path d="m17 10 4-3v10l-4-3" />
                </svg>
                <span>
                  {adminLang === "bg" ? "Качи видео" : "Загрузить видео"}
                </span>
              </button>
              <button
                onClick={() => {
                  if (!allowAdminNavigation()) return;
                  goTo(3);
                  newDoc("post");
                }}
              >
                <MenuIcon index={3} />
                <span>
                  {adminLang === "bg" ? "Нова статия" : "Создать статью"}
                </span>
              </button>
              <button onClick={() => goTo(7)}>
                <MenuIcon index={7} />
                <span>
                  {adminLang === "bg" ? "Промени цени" : "Изменить цены"}
                </span>
              </button>
              <button
                onClick={() => {
                  if (!allowAdminNavigation()) return;
                  setSettingsTab("promotions");
                  goTo(5);
                }}
              >
                <MenuIcon index={5} />
                <span>
                  {adminLang === "bg" ? "Нова промоция" : "Создать акцию"}
                </span>
              </button>
            </section>
            <div className={styles.stats}>
              {[
                [t("Материалы"), data.media.length],
                [
                  t("Статьи"),
                  data.documents.filter(
                    (d) => d.kind === "post" && !d.content_bg.adminDraftOf,
                  ).length,
                ],
                [
                  t("Новые заявки"),
                  data.inquiries.filter((i) => i.status === "new").length,
                ],
                [t("Категории"), data.categories.length],
              ].map(([k, v]) => (
                <article key={k}>
                  <p>{k}</p>
                  <strong>{v}</strong>
                </article>
              ))}
            </div>
            <InquiryDashboard
              rows={data.inquiries}
              lang={adminLang}
              onOpen={() => goTo(4)}
            />
            <AdminInstall lang={adminLang} />
            <AdminPush lang={adminLang} onSetup={() => goTo(11)} />
            <section className={styles.card}>
              <h2>{t("Последние заявки")}</h2>
              {data.inquiries.slice(0, 5).map((i) => (
                <p key={i.id}>
                  {i.name} · {i.service} ·{" "}
                  {new Date(i.created_at).toLocaleString()}
                </p>
              ))}
            </section>
          </>
        )}
        {page === 1 && (
          <>
            <section className={styles.card}>
              <h2>{t("Загрузка фото и MP4")}</h2>
              <p>
                {t(
                  "До 50 МБ на файл. Фото: JPG, PNG, WebP, AVIF. Несколько файлов загружаются последовательно. Сначала сохраняются как черновики.",
                )}
              </p>
              <input
                aria-label={t("Выбрать фотографии или видео")}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4"
                onChange={(e) => selectFiles(e.target.files)}
              />
              <div className={styles.grid}>
                {files.map((item) => (
                  <figure key={item.url}>
                    {item.file.type === "video/mp4" ? (
                      <video src={item.url} controls />
                    ) : (
                      <img src={item.url} alt={item.file.name} />
                    )}
                    <figcaption>{item.file.name}</figcaption>
                  </figure>
                ))}
              </div>
              {files.length > 0 && (
                <button
                  disabled={busy}
                  onClick={() =>
                    run(
                      upload,
                      t(
                        "Файлы загружены как черновики. Проверьте и опубликуйте их.",
                      ),
                    )
                  }
                >
                  {t("Загрузить")}
                  {files.length} {t("файл(ов)")}
                </button>
              )}
              {busy && (
                <progress max={100} value={progress}>
                  {progress}%
                </progress>
              )}
            </section>
            <section className={styles.card}>
              <h2>{adminLang === "bg" ? t("Материали") : t("Материалы")}</h2>
              <div className={styles.actions}>
                <button
                  onClick={() =>
                    setSelectedIds(
                      selectedIds.length ? [] : filteredMedia.map((m) => m.id),
                    )
                  }
                >
                  {selectedIds.length
                    ? adminLang === "bg"
                      ? "Отмени избора"
                      : "Снять выбор"
                    : adminLang === "bg"
                      ? "Избери всички"
                      : "Выбрать все"}
                </button>
                <select
                  aria-label={t("Категория")}
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                >
                  <option value="">
                    {adminLang === "bg" ? "Без категория" : "Без категории"}
                  </option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title_bg}
                    </option>
                  ))}
                </select>
                <button
                  disabled={busy || !selectedIds.length}
                  onClick={() =>
                    run(async () => {
                      await managementRequest({
                        action: "bulk",
                        operation: "category",
                        ids: selectedIds,
                        categoryId: bulkCategory || null,
                      });
                      await refresh();
                      setSelectedIds([]);
                    })
                  }
                >
                  {adminLang === "bg" ? "Премести" : "Переместить"}
                </button>
                <select
                  aria-label={adminLang === "bg" ? "Албум" : "Альбом"}
                  value={bulkAlbum}
                  onChange={(e) => setBulkAlbum(e.target.value)}
                >
                  <option value="">
                    {adminLang === "bg" ? "Албум" : "Альбом"}
                  </option>
                  {albums
                    .filter((a) => !a.deleted_at)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title_bg}
                      </option>
                    ))}
                </select>
                <button
                  disabled={busy || !selectedIds.length || !bulkAlbum}
                  onClick={() =>
                    run(async () => {
                      await managementRequest({
                        action: "bulk",
                        operation: "album",
                        ids: selectedIds,
                        albumId: bulkAlbum,
                      });
                      setSelectedIds([]);
                    })
                  }
                >
                  {adminLang === "bg" ? "В албум" : "В альбом"}
                </button>
                <button
                  disabled={busy || !selectedIds.length}
                  onClick={() =>
                    run(async () => {
                      if (
                        !confirm(
                          adminLang === "bg"
                            ? "Да се преместят ли избраните материали в кошчето?"
                            : "Переместить выбранное в корзину?",
                        )
                      )
                        return;
                      await managementRequest({
                        action: "bulk",
                        operation: "trash",
                        ids: selectedIds,
                      });
                      await refresh();
                      setSelectedIds([]);
                    })
                  }
                >
                  {adminLang === "bg" ? "В кошчето" : "В корзину"}
                </button>
              </div>
              <input
                placeholder={t("Поиск материалов")}
                aria-label={t("Поиск материалов")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <p>{t("Перетаскивайте карточки или используйте кнопки ↑ ↓.")}</p>
              <div className={styles.grid}>
                {filteredMedia.map((m, i) => (
                  <article
                    key={m.id}
                    draggable={!busy}
                    onDragStart={() => {
                      dragging.current = m.id;
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragging.current)
                        reorder(
                          "media",
                          data.media.map((x) => x.id),
                          dragging.current,
                          m.id,
                        );
                    }}
                    className={styles.media}
                  >
                    <button
                      type="button"
                      className={styles.mediaPreviewButton}
                      aria-label={`${adminLang === "bg" ? "Преглед" : "Просмотр"}: ${m.title_bg || m.title_en}`}
                      onClick={() =>
                        setViewer(
                          data.media.findIndex((item) => item.id === m.id),
                        )
                      }
                    >
                      {m.kind === "image" ? (
                        <img
                          src={
                            m.source_path.startsWith("/media/")
                              ? `${m.source_path}?thumbnail=1`
                              : m.source_path
                          }
                          alt={m.alt_bg || m.title_bg}
                        />
                      ) : (
                        <>
                          <video
                            src={m.source_path}
                            poster={m.poster_path || undefined}
                            preload="none"
                            muted
                            playsInline
                          />
                          <span className={styles.playBadge} aria-hidden="true">
                            ▶
                          </span>
                        </>
                      )}
                    </button>
                    <details className={styles.contextMenu}>
                      <summary
                        aria-label={
                          adminLang === "bg"
                            ? "Действия с материала"
                            : "Действия с материалом"
                        }
                      >
                        ⋯
                      </summary>
                      <div>
                        <button
                          onClick={() =>
                            setViewer(
                              data.media.findIndex((item) => item.id === m.id),
                            )
                          }
                        >
                          {adminLang === "bg"
                            ? "Преглед на цял екран"
                            : "Полноэкранный просмотр"}
                        </button>
                        <button onClick={() => openMedia(m)}>
                          {t("Редактировать")}
                        </button>
                        <button
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await api("save", {
                                table: "media",
                                record: { ...m, published: !m.published },
                              });
                              await refresh();
                            })
                          }
                        >
                          {m.published
                            ? adminLang === "bg"
                              ? "Скрий"
                              : "Скрыть"
                            : adminLang === "bg"
                              ? "Публикувай"
                              : "Опубликовать"}
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => remove("media", m.id)}
                        >
                          {adminLang === "bg" ? "В кошчето" : "В корзину"}
                        </button>
                      </div>
                    </details>
                    <strong>{m.title_bg || m.title_en}</strong>
                    <small>
                      {publicationLabel(m.published, adminLang)}
                      {m.featured_home ? t(" · На главной") : ""}
                    </small>
                    <div className={styles.actions}>
                      <label className={styles.check}>
                        <input
                          type="checkbox"
                          aria-label={
                            adminLang === "bg"
                              ? "Избери материал"
                              : "Выбрать материал"
                          }
                          checked={selectedIds.includes(m.id)}
                          onChange={(e) =>
                            setSelectedIds((old) =>
                              e.target.checked
                                ? [...old, m.id]
                                : old.filter((id) => id !== m.id),
                            )
                          }
                        />
                      </label>
                      <button onClick={() => openMedia(m)}>
                        {t("Редактировать")}
                      </button>
                      <button
                        disabled={busy || i === 0}
                        aria-label={t("Переместить выше")}
                        onClick={() =>
                          reorder(
                            "media",
                            data.media.map((x) => x.id),
                            m.id,
                            filteredMedia[i - 1].id,
                          )
                        }
                      >
                        ↑
                      </button>
                      <button
                        disabled={busy || i === filteredMedia.length - 1}
                        aria-label={t("Переместить ниже")}
                        onClick={() =>
                          reorder(
                            "media",
                            data.media.map((x) => x.id),
                            m.id,
                            filteredMedia[i + 1].id,
                          )
                        }
                      >
                        ↓
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <section className={styles.card}>
              <h2>{t("Категории")}</h2>
              {data.categories.map((c) => (
                <div key={c.id} className={styles.row}>
                  <span>
                    {c.title_bg} / {c.title_en}
                  </span>
                  <button onClick={() => openCategory(c)}>
                    {t("Редактировать")}
                  </button>
                </div>
              ))}
              <button
                onClick={() =>
                  openCategory({
                    slug: "",
                    title_bg: "",
                    title_en: "",
                    sort_order: data.categories.length,
                  })
                }
              >
                {t("Добавить категорию")}
              </button>
            </section>
          </>
        )}
        {(page === 2 || page === 3) && (
          <section className={styles.card}>
            <div className={styles.row}>
              <h2>{menus[page]}</h2>
              <button onClick={() => newDoc(page === 2 ? "service" : "post")}>
                {t("Добавить")}
              </button>
            </div>
            {docs.map((d, i) => (
              <article
                key={d.id}
                className={styles.row}
                draggable
                onDragStart={() => {
                  dragging.current = d.id;
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragging.current)
                    reorder(
                      "documents",
                      docs.map((x) => x.id),
                      dragging.current,
                      d.id,
                    );
                }}
              >
                <div>
                  <strong>
                    {d.content_bg.title || d.content_en.title || d.slug}
                  </strong>
                  <p>
                    {d.published ? t("Опубликовано") : t("Скрыто / черновик")}{" "}
                    {data.documents.some(
                      (copy) => copy.content_bg.adminDraftOf === d.id,
                    ) && (
                      <span className={styles.draftBadge}>
                        {adminLang === "bg" ? "Има чернова" : "Есть черновик"}
                      </span>
                    )}{" "}
                    · {d.slug}
                  </p>
                </div>
                <div className={styles.actions}>
                  <button
                    onClick={() => {
                      openDoc(d);
                      setLang("bg");
                    }}
                  >
                    {t("Редактировать")}
                  </button>
                  <button
                    disabled={busy || i === 0}
                    onClick={() =>
                      reorder(
                        "documents",
                        docs.map((x) => x.id),
                        d.id,
                        docs[i - 1].id,
                      )
                    }
                  >
                    ↑
                  </button>
                  <button
                    disabled={busy || i === docs.length - 1}
                    onClick={() =>
                      reorder(
                        "documents",
                        docs.map((x) => x.id),
                        d.id,
                        docs[i + 1].id,
                      )
                    }
                  >
                    ↓
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
        {page === 4 && (
          <section className={styles.card}>
            <div className={styles.actions}>
              <input
                aria-label={t("Поиск заявок")}
                placeholder={t("Имя, телефон, email, услуга")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                aria-label={t("Фильтр статуса")}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">{t("Все статусы")}</option>
                <option value="new">{t("Новая")}</option>
                <option value="in_progress">{t("В обработке")}</option>
                <option value="completed">{t("Выполнена")}</option>
              </select>
            </div>
            <button
              onClick={() =>
                csvDownload(
                  filteredInquiries as unknown as Record<string, unknown>[],
                )
              }
            >
              CSV ↓
            </button>
            {filteredInquiries.map((i) => (
              <article className={styles.inquiry} key={i.id}>
                <div className={styles.row}>
                  <h2>{i.name}</h2>
                  <time>{new Date(i.created_at).toLocaleString()}</time>
                </div>
                <p>
                  <a href={`tel:${i.phone}`}>{i.phone}</a> ·{" "}
                  <a href={`mailto:${i.email}`}>{i.email}</a>
                </p>
                <p>
                  {i.service} ·{" "}
                  {i.source === "calculator"
                    ? t("Калькулятор")
                    : t("Форма сайта")}
                </p>
                <p className={styles.prose}>{i.message}</p>
                <label>
                  {t("Статус")}
                  <select
                    disabled={busy}
                    value={i.status}
                    onChange={(e) =>
                      run(async () => {
                        await api("save", {
                          table: "inquiries",
                          record: { id: i.id, status: e.target.value },
                        });
                        await refresh();
                      })
                    }
                  >
                    <option value="new">{t("Новая")}</option>
                    <option value="in_progress">{t("В обработке")}</option>
                    <option value="completed">{t("Выполнена")}</option>
                  </select>
                </label>
                <InquiryNotes id={i.id} lang={adminLang} />
              </article>
            ))}
            {!filteredInquiries.length && (
              <p>
                {t(
                  "Заявок по этому запросу нет. Старые письма автоматически не импортируются.",
                )}
              </p>
            )}
          </section>
        )}
        {page === 5 && (
          <>
            <ManagementWorkspace
              section="settings"
              initialKey={settingsTab}
              lang={adminLang}
              media={data.media}
              documents={data.documents}
              refreshParent={refresh}
            />
            <section className={styles.card}>
              <h2>
                {adminLang === "bg"
                  ? t("Рекламни банери")
                  : t("Рекламные баннеры")}
              </h2>
              <button onClick={() => newDoc("banner")}>
                {adminLang === "bg" ? t("Добави банер") : t("Добавить баннер")}
              </button>
              {docs.map((d) => (
                <button key={d.id} onClick={() => openDoc(d)}>
                  {d.content_bg.title || d.content_en.title}
                </button>
              ))}
            </section>
            <section className={styles.card}>
              <h2>
                {adminLang === "bg"
                  ? "Поддръжка и резервни копия"
                  : "Обслуживание и резервные копии"}
              </h2>
              <p>
                {adminLang === "bg"
                  ? "Изтегляне и възстановяване на архиви и технически инструкции са отделени от ежедневните настройки."
                  : "Архивы, восстановление и технические инструкции отделены от повседневных настроек."}
              </p>
              <button onClick={() => goTo(11)}>
                {adminLang === "bg"
                  ? "Техническа поддръжка"
                  : "Техническое обслуживание"}{" "}
                ↗
              </button>
            </section>
            <section className={styles.card}>
              <h2>{t("Изменить пароль")}</h2>
              <Field
                label={t("Текущий пароль")}
                type="password"
                value={current}
                onChange={setCurrent}
              />
              <Field
                label={t("Новый пароль (минимум 12 символов, буквы и цифры)")}
                type="password"
                value={nextPassword}
                onChange={setNextPassword}
              />
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api("password", { current, password: nextPassword });
                    setCurrent("");
                    setNextPassword("");
                    setUser("");
                  }, t("Пароль изменён. Войдите снова."))
                }
              >
                {t("Сменить пароль и завершить сеансы")}
              </button>
            </section>
          </>
        )}
        {page === 11 && (
          <>
            <section className={styles.card}>
              <h2>{t("Постоянная база данных и облачные файлы")}</h2>
              <p>
                {t(
                  "Материалы сохраняются в Supabase. После публикации изменения видны на сайте без нового развёртывания. Черновики доступны только администратору.",
                )}
              </p>
              <button
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api("seed", {});
                    await refresh();
                  }, t("Существующие материалы импортированы без перезаписи"))
                }
              >
                {t("Импортировать существующий контент")}
              </button>
              <p>
                {t(
                  "Первый запуск: импортируйте текущие фото, видео, статьи и услуги. Повторный импорт не перезаписывает правки.",
                )}
              </p>
            </section>
            <section className={styles.card}>
              <h2>{t("Резервные копии")}</h2>
              <p>
                {t(
                  "Free не включает автоматический независимый бэкап. Сохраняйте копию регулярно и перед изменениями. ZIP включает JSON и облачные файлы (до 150 МБ за один экспорт, лучше на компьютере). Исходные файлы сайта остаются в Git.",
                )}
              </p>
              <div className={styles.actions}>
                <a className={styles.button} href="/api/admin/backup" download>
                  {t("Скачать JSON")}
                </a>
                <button
                  disabled={busy}
                  onClick={() => run(backup, t("Резервный ZIP скачан"))}
                >
                  {t("Скачать JSON + файлы (ZIP)")}
                </button>
              </div>
              <p>
                {t(
                  "Для крупных библиотек: JSON и каждый облачный оригинал отдельно.",
                )}
              </p>
              {data.media
                .filter((m) => m.storage_path)
                .map((m) => (
                  <button
                    key={m.id}
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        const r = await api("file", { id: m.id });
                        const file = await fetch(r.url);
                        if (!file.ok) throw new Error(t("Ошибка скачивания"));
                        download(m.storage_path!, await file.blob());
                      }, t("Оригинал скачан"))
                    }
                  >
                    {m.title_bg} ↓
                  </button>
                ))}
              <details>
                <summary>{t("Восстановление копии")}</summary>
                <p>
                  {t(
                    "Сначала сохраните текущую резервную копию. Импорт JSON объединяет данные по ID и не удаляет текущие записи. Если поменялся проект Supabase, сначала выполните SQL-схему и создайте администратора. Максимум JSON — 2 МБ.",
                  )}
                </p>
                <label>
                  {t("1. Выберите manifest.json или JSON-экспорт")}
                  <input
                    type="file"
                    accept="application/json,.json"
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (
                        !confirm(
                          t(
                            "Восстановить данные из выбранной копии? Записи с одинаковыми ID будут перезаписаны.",
                          ),
                        )
                      )
                        return;
                      run(async () => {
                        if (file.size > 1900000)
                          throw new Error(
                            t(
                              "JSON больше 2 МБ: требуется восстановление владельцем базы",
                            ),
                          );
                        const parsed = JSON.parse(await file.text());
                        await api("restore", { confirm: true, data: parsed });
                        await refresh();
                      }, t("JSON восстановлен. При необходимости загрузите оригиналы ниже."));
                    }}
                  />
                </label>
                <label>
                  {t("2. Выберите оригиналы из папки media распакованного ZIP")}
                  <input
                    type="file"
                    multiple
                    disabled={busy}
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      if (!files.length) return;
                      if (
                        !confirm(t("Восстановить оригиналы с теми же именами?"))
                      )
                        return;
                      run(async () => {
                        for (const file of files) {
                          if (file.size > 50 * 1024 * 1024)
                            throw new Error(t("Максимум 50 МБ на файл"));
                          const { signedUrl } = await api("restore-file", {
                            path: file.name,
                          });
                          const r = await fetch(signedUrl, {
                            method: "PUT",
                            headers: {
                              "Content-Type":
                                file.type || "application/octet-stream",
                            },
                            body: file,
                          });
                          if (!r.ok)
                            throw new Error(t("Ошибка восстановления файла"));
                        }
                        await refresh();
                      }, t("Оригиналы восстановлены"));
                    }}
                  />
                </label>
              </details>
            </section>
            <section className={styles.card}>
              <h2>
                {adminLang === "bg" ? "Push и интеграции" : "Push и интеграции"}
              </h2>
              <p>
                {adminLang === "bg"
                  ? "За push собственикът трябва да приложи добавъчната миграция 03 и да настрои три защитени сървърни променливи: ADMIN_PUSH_PUBLIC_KEY, ADMIN_PUSH_PRIVATE_KEY, ADMIN_PUSH_SUBJECT. Не ги въвеждайте тук или в чата. След еднократно внедряване се абонирайте от всяко устройство."
                  : "Для push владелец должен применить добавочную миграцию 03 и настроить три защищённые серверные переменные: ADMIN_PUSH_PUBLIC_KEY, ADMIN_PUSH_PRIVATE_KEY, ADMIN_PUSH_SUBJECT. Не вводите их здесь или в чате. После однократного развёртывания подпишитесь с каждого устройства."}
              </p>
              <p>
                {adminLang === "bg"
                  ? "Google статистиката не е свързана по Ваше желание. Не въвеждайте API ключове в редакторите. Настройките за push са описани отделно."
                  : "Google-статистика не подключена по вашему решению. Не вводите API-ключи в редакторы. Настройка push описана отдельно."}
              </p>
            </section>
          </>
        )}
        {viewer !== null && (
          <MediaViewer
            items={data.media}
            index={viewer}
            onChange={setViewer}
            onClose={() => setViewer(null)}
            lang={adminLang}
          />
        )}
        {media && (
          <div
            className={styles.overlay}
            role="dialog"
            aria-modal="true"
            aria-label={t("Редактор CMS")}
            data-cms-editor
          >
            <form
              className={styles.editor}
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await api("save", { table: "media", record: media });
                  setMedia(null);
                  await refresh();
                });
              }}
            >
              <h2>{t("Редактировать материал")}</h2>
              {(["bg", "en"] as const).map((l) => (
                <div key={l}>
                  <Field
                    label={`${adminLang === "bg" ? "Заглавие" : "Название"} (${l.toUpperCase()})`}
                    value={media[`title_${l}`]}
                    onChange={(v) => setMedia({ ...media, [`title_${l}`]: v })}
                  />
                  <Field
                    label={`${adminLang === "bg" ? "Описание" : "Описание"} (${l.toUpperCase()})`}
                    large
                    value={media[`description_${l}`]}
                    onChange={(v) =>
                      setMedia({ ...media, [`description_${l}`]: v })
                    }
                  />
                </div>
              ))}
              <Field
                label={t("ALT — Български")}
                value={media.alt_bg || ""}
                onChange={(v) => setMedia({ ...media, alt_bg: v })}
              />
              <Field
                label="ALT — English"
                value={media.alt_en || ""}
                onChange={(v) => setMedia({ ...media, alt_en: v })}
              />
              <label>
                {t("Категория")}
                <select
                  value={media.category_id || ""}
                  onChange={(e) =>
                    setMedia({ ...media, category_id: e.target.value || null })
                  }
                >
                  <option value="">{t("Без категории")}</option>
                  {data.categories.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.title_bg}
                    </option>
                  ))}
                </select>
              </label>
              {media.kind === "video" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const { url } = await api("file", { id: media.id });
                      const result = await generatePoster(media.id, url);
                      setMedia({ ...media, poster_path: result.poster });
                      setRecordBaseline((previous) =>
                        JSON.stringify({
                          ...JSON.parse(previous || "{}"),
                          poster_path: result.poster,
                        }),
                      );
                      await refresh();
                    }, t("Обложка создана из кадра видео"))
                  }
                >
                  {t("Создать обложку из видео")}
                </button>
              )}
              {media.kind === "video" && media.poster_path && (
                <img
                  className={styles.cover}
                  src={media.poster_path}
                  alt={t("Обложка видео")}
                />
              )}
              {media.kind === "video" && (
                <label>
                  {t("Обложка видео")}
                  <select
                    value={media.poster_path || ""}
                    onChange={(e) =>
                      setMedia({
                        ...media,
                        poster_path: e.target.value || null,
                      })
                    }
                  >
                    <option value="">{t("Без обложки")}</option>
                    {media.poster_path &&
                      !data.media.some(
                        (m) => m.source_path === media.poster_path,
                      ) && (
                        <option value={media.poster_path}>
                          {t("Текущая обложка")}
                        </option>
                      )}
                    {data.media
                      .filter((m) => m.kind === "image")
                      .map((m) => (
                        <option key={m.id} value={m.source_path}>
                          {m.title_bg || m.title_en}
                        </option>
                      ))}
                  </select>
                  <p>
                    {t(
                      "Загрузите обложку в галерею как фото, затем выберите её здесь.",
                    )}
                  </p>
                </label>
              )}
              <p className={styles.recordStatus}>
                {publicationLabel(media.published, adminLang)}
              </p>
              {media.kind === "image" && (
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={media.featured_home}
                    onChange={(e) =>
                      setMedia({ ...media, featured_home: e.target.checked })
                    }
                  />
                  {t("Показывать на главной")}
                </label>
              )}
              <p className={styles.muted}>
                {adminLang === "bg"
                  ? "Запазването като чернова скрива материала от публичната галерия. За статии и услуги черновите се пазят отделно."
                  : "Сохранение медиаматериала как черновика скрывает его из публичной галереи. У статей и услуг черновики хранятся отдельно."}
              </p>
              <div className={styles.editorDock}>
                <span className={styles.saveState}>
                  {recordDirty
                    ? adminLang === "bg"
                      ? "Незапазени промени"
                      : "Есть изменения"
                    : adminLang === "bg"
                      ? "Без промени"
                      : "Без изменений"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setViewer(
                      Math.max(
                        0,
                        data.media.findIndex((m) => m.id === media.id),
                      ),
                    )
                  }
                >
                  {t("Предпросмотр")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveMedia(false)}
                >
                  {adminLang === "bg" ? "Запази чернова" : "Сохранить черновик"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveMedia(true)}
                >
                  {adminLang === "bg" ? "Публикувай" : "Опубликовать"}
                </button>
                <button type="button" onClick={closeRecord}>
                  {t("Отмена")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove("media", media.id)}
                >
                  {t("Удалить")}
                </button>
              </div>
            </form>
          </div>
        )}
        {category && (
          <div
            className={styles.overlay}
            role="dialog"
            aria-modal="true"
            aria-label={t("Редактор CMS")}
            data-cms-editor
          >
            <form
              className={styles.editor}
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await api("save", { table: "categories", record: category });
                  setCategory(null);
                  await refresh();
                });
              }}
            >
              <h2>{t("Категория")}</h2>
              <Field
                label={t("Slug (латиница, дефис)")}
                value={category.slug || ""}
                onChange={(v) => setCategory({ ...category, slug: v })}
              />
              <Field
                label={t("Български")}
                value={category.title_bg || ""}
                onChange={(v) => setCategory({ ...category, title_bg: v })}
              />
              <Field
                label="English"
                value={category.title_en || ""}
                onChange={(v) => setCategory({ ...category, title_en: v })}
              />
              <div className={styles.editorDock}>
                <button disabled={busy}>{t("Сохранить")}</button>
                <button type="button" onClick={closeRecord}>
                  {t("Отмена")}
                </button>
                {category.id && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove("categories", category.id!)}
                  >
                    {t("Удалить")}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
        {doc && editContent && (
          <div
            className={styles.overlay}
            role="dialog"
            aria-modal="true"
            aria-label={t("Редактор CMS")}
            data-cms-editor
          >
            <form
              className={styles.editor}
              onSubmit={(e) => {
                e.preventDefault();
                saveDocument(false);
              }}
            >
              <h2>
                {doc.kind === "post"
                  ? t("Статья")
                  : doc.kind === "service"
                    ? t("Услуга")
                    : doc.kind === "banner"
                      ? t("Баннер")
                      : t("Настройки")}
              </h2>
              <Field
                label={
                  adminLang === "bg" ? "Адрес на страницата" : "Адрес страницы"
                }
                value={doc.slug}
                onChange={(v) => setDoc({ ...doc, slug: v })}
              />
              <div className={styles.actions}>
                <button
                  type="button"
                  aria-pressed={lang === "bg"}
                  onClick={() => setLang("bg")}
                >
                  {t("Български")}
                </button>
                <button
                  type="button"
                  aria-pressed={lang === "en"}
                  onClick={() => setLang("en")}
                >
                  English
                </button>
              </div>
              <Field
                label={t("Заголовок")}
                value={editContent.title}
                onChange={(v) => patchContent("title", v)}
              />
              <Field
                label={t("Подзаголовок")}
                value={editContent.subtitle}
                onChange={(v) => patchContent("subtitle", v)}
              />
              <Field
                large
                label={t("Описание")}
                value={editContent.description}
                onChange={(v) => patchContent("description", v)}
              />
              <Field
                large
                label={t(
                  "Основной текст (пустая строка разделяет абзацы; HTML не используется)",
                )}
                value={editContent.body.join("\n\n")}
                onChange={(v) => patchContent("body", v.split("\n\n"))}
              />
              <Field
                large
                label={t("Преимущества (по одному на строку)")}
                value={editContent.features.join("\n")}
                onChange={(v) =>
                  patchContent("features", v.split("\n").filter(Boolean))
                }
              />
              <label>
                {t("Обложка")}
                <select
                  value={editContent.image}
                  onChange={(e) => patchContent("image", e.target.value)}
                >
                  <option value="">{t("Без обложки")}</option>
                  {editContent.image &&
                    !data.media.some(
                      (m) => m.source_path === editContent.image,
                    ) && (
                      <option value={editContent.image}>
                        {t("Текущая обложка")}
                      </option>
                    )}
                  {data.media
                    .filter((m) => m.kind === "image")
                    .map((m) => (
                      <option key={m.id} value={m.source_path}>
                        {m.title_bg || m.title_en}
                      </option>
                    ))}
                </select>
              </label>
              <Field
                label={t("Описание изображения (alt)")}
                value={editContent.imageAlt}
                onChange={(v) => patchContent("imageAlt", v)}
              />
              {editContent.image && (
                <img
                  className={styles.cover}
                  src={editContent.image}
                  alt={editContent.imageAlt}
                />
              )}
              <label>
                {adminLang === "bg"
                  ? "Допълнителни снимки (изберете няколко)"
                  : "Дополнительные фотографии (выберите несколько)"}
                <select
                  multiple
                  value={editContent.images}
                  onChange={(e) =>
                    patchContent(
                      "images",
                      Array.from(e.target.selectedOptions).map((o) => o.value),
                    )
                  }
                >
                  {data.media
                    .filter((m) => m.kind === "image")
                    .map((m) => (
                      <option value={m.source_path} key={m.id}>
                        {m.title_bg || m.title_en}
                      </option>
                    ))}
                </select>
              </label>
              <Field
                label={t("Ссылка внутри сайта (например /bg/contact)")}
                value={editContent.href}
                onChange={(v) => patchContent("href", v)}
              />
              <Field
                label={t("SEO-заголовок")}
                value={doc[lang === "bg" ? "seo_title_bg" : "seo_title_en"]}
                onChange={(v) =>
                  setDoc({
                    ...doc,
                    [lang === "bg" ? "seo_title_bg" : "seo_title_en"]: v,
                  })
                }
              />
              <Field
                large
                label={t("SEO-описание")}
                value={
                  doc[
                    lang === "bg" ? "seo_description_bg" : "seo_description_en"
                  ]
                }
                onChange={(v) =>
                  setDoc({
                    ...doc,
                    [lang === "bg"
                      ? "seo_description_bg"
                      : "seo_description_en"]: v,
                  })
                }
              />
              {doc.kind === "settings" && (
                <fieldset>
                  <legend>{t("Контакты и социальные сети")}</legend>
                  {(
                    [
                      "email",
                      "phoneDisplay",
                      "phoneTel",
                      "facebook",
                      "instagram",
                      "tiktok",
                      "youtube",
                    ] as const
                  ).map((k) => (
                    <Field
                      key={k}
                      label={k}
                      value={editContent.contact?.[k] || ""}
                      onChange={(v) =>
                        patchContent("contact", {
                          ...editContent.contact,
                          [k]: v,
                        })
                      }
                    />
                  ))}
                </fieldset>
              )}
              <details>
                <summary>{t("Предпросмотр текста")}</summary>
                <article className={styles.prose}>
                  <h2>{editContent.title}</h2>
                  <p>{editContent.description}</p>
                  {editContent.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                  {editContent.images.map((src) => (
                    <img key={src} src={src} alt={t("Предпросмотр")} />
                  ))}
                </article>
              </details>
              <p className={styles.recordStatus}>
                {doc.published
                  ? adminLang === "bg"
                    ? "На сайта има публикувана версия. Черновата не я заменя."
                    : "На сайте есть опубликованная версия. Черновик не заменяет её."
                  : adminLang === "bg"
                    ? "Редактирате чернова. Използвайте „Публикувай“, за да приложите промените."
                    : "Вы редактируете черновик. Нажмите «Опубликовать», чтобы применить изменения."}
              </p>
              <div className={styles.editorDock}>
                <span className={styles.saveState}>
                  {recordDirty
                    ? adminLang === "bg"
                      ? "Незапазени промени"
                      : "Есть изменения"
                    : adminLang === "bg"
                      ? "Без промени"
                      : "Без изменений"}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveDocument(false)}
                >
                  {adminLang === "bg" ? "Запази чернова" : "Сохранить черновик"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDocumentPreview(true)}
                >
                  {t("Предпросмотр")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveDocument(true)}
                >
                  {adminLang === "bg" ? "Публикувай" : "Опубликовать"}
                </button>
                <button type="button" disabled={busy} onClick={closeRecord}>
                  {t("Отмена")}
                </button>
                {doc.id && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove("documents", doc.id)}
                  >
                    {adminLang === "bg" ? "В кошчето" : "В корзину"}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
        {documentPreview && doc && editContent && (
          <div
            className={styles.previewOverlay}
            data-preview-dialog
            data-top-preview
            role="dialog"
            aria-modal="true"
            aria-label={t("Предпросмотр")}
          >
            <div className={styles.previewWindow}>
              <header>
                <h2>{t("Предпросмотр")}</h2>
                <div className={styles.actions}>
                  <button
                    aria-pressed={documentDevice === "desktop"}
                    onClick={() => setDocumentDevice("desktop")}
                  >
                    {adminLang === "bg" ? "Компютър" : "Компьютер"}
                  </button>
                  <button
                    aria-pressed={documentDevice === "mobile"}
                    onClick={() => setDocumentDevice("mobile")}
                  >
                    {adminLang === "bg" ? "Телефон" : "Телефон"}
                  </button>
                </div>
                <button onClick={() => setDocumentPreview(false)}>
                  {adminLang === "bg"
                    ? "Назад към редактора"
                    : "Назад к редактору"}{" "}
                  ×
                </button>
              </header>
              <article
                className={styles.documentPreview}
                style={{
                  maxWidth: documentDevice === "mobile" ? 390 : 960,
                  width: "100%",
                  margin: "0 auto",
                }}
              >
                {editContent.image && (
                  <img src={editContent.image} alt={editContent.imageAlt} />
                )}
                <h1>{editContent.title}</h1>
                <p className={styles.previewLead}>{editContent.description}</p>
                {editContent.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {editContent.images.map((src) => (
                  <img key={src} src={src} alt={editContent.imageAlt} />
                ))}
              </article>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function MenuIcon({ index }: { index: number }) {
  const paths = [
    "M3 12 12 3l9 9v9H3Z",
    "M3 3h18v18H3Zm0 13 6-6 5 5 3-3 4 4",
    "M12 21V10M12 14C3 14 3 6 3 3c9 0 9 7 9 11Zm0-4C12 3 18 3 21 3c0 6-3 9-9 9",
    "M4 3h16v18H4Zm4 5h8M8 12h8M8 16h5",
    "M3 5h18v14H3Zm0 0 9 8 9-8",
    "M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-8 0v6",
    "M3 3h18v18H3Zm0 5h18M8 8v13",
    "M5 3h14v18H5Zm3 4h8M8 12h2m4 0h2m-8 4h2m4 0h2",
    "M12 3 3 7v6c0 4 9 7 9 7s9-3 9-7V7ZM8 12l3 3 5-6",
    "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6",
    "M4 21v-7m6 7V9m6 12V3m5 18H1",
  ];
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[index] || paths[0]} />
    </svg>
  );
}
