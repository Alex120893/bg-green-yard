"use client";
import { useEffect, useState } from "react";
import styles from "./admin.module.css";
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
export function AdminInstall({ lang }: { lang: "ru" | "bg" }) {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null),
    [installed, setInstalled] = useState(false),
    [help, setHelp] = useState(false),
    [error, setError] = useState("");
  const t = (ru: string, bg: string) => (lang === "bg" ? bg : ru);
  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    const detect = () => setInstalled(display.matches);
    display.addEventListener("change", detect);
    queueMicrotask(detect);
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
    };
    const done = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    if ("serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/admin/sw.js", { scope: "/admin" })
        .catch(() =>
          setError(
            lang === "bg"
              ? "Браузърът не успя да включи режима на приложение. Сайтът е достъпен онлайн."
              : "Браузер не смог включить режим приложения. Сайт доступен онлайн.",
          ),
        );
    return () => {
      display.removeEventListener("change", detect);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", done);
    };
  }, [lang]);
  return (
    <div className={styles.installCard}>
      <span className={styles.appBadge}>BG</span>
      <div>
        <strong>
          {t("Панель на вашем телефоне", "Панелът на телефона Ви")}
        </strong>
        <p>
          {t(
            "Быстрый доступ с домашнего экрана. Вход остаётся защищённым.",
            "Бърз достъп от началния екран. Входът остава защитен.",
          )}
        </p>
      </div>
      <button
        disabled={installed}
        onClick={async () => {
          if (!prompt) {
            setHelp((v) => !v);
            return;
          }
          await prompt.prompt();
          const result = await prompt.userChoice;
          setPrompt(null);
          if (result.outcome === "accepted") setInstalled(true);
        }}
      >
        {installed
          ? t("Установлено", "Инсталирано")
          : t("Установить", "Инсталирай")}
      </button>
      {help && (
        <p className={styles.installHelp}>
          {t(
            "В Chrome/Android: меню браузера → «Установить приложение» или «Добавить на главный экран». В Safari/iPhone: «Поделиться» → «На экран Домой» (iOS 16.4+ для push). Пункт зависит от браузера; установка необязательна. Без интернета приватные данные не сохраняются.",
            "В Chrome/Android: меню на браузъра → „Инсталирай приложение“ или „Добави към началния екран“. В Safari/iPhone: „Сподели“ → „Добави към началния екран“ (iOS 16.4+ за push). Името зависи от браузъра; инсталирането е по желание. Частните данни не се пазят офлайн.",
          )}
        </p>
      )}
      {error && <p role="status">{error}</p>}
    </div>
  );
}
