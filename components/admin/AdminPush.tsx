"use client";
import { useEffect, useState } from "react";
import styles from "./admin.module.css";
async function pushRequest(body?: unknown) {
  const r = await fetch("/api/admin/push", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Push unavailable");
  return data;
}
function keyBytes(key: string) {
  const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
export function AdminPush({
  lang,
  onSetup,
}: {
  lang: "ru" | "bg";
  onSetup: () => void;
}) {
  const t = (ru: string, bg: string) => (lang === "bg" ? bg : ru);
  const [support, setSupport] = useState(true),
    [ready, setReady] = useState(false),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [subscribed, setSubscribed] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    async function check() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (alive) {
          setSupport(false);
          setLoading(false);
        }
        return;
      }
      try {
        const status = await pushRequest();
        if (!alive) return;
        setReady(status.ready);
        const registration =
          await navigator.serviceWorker.getRegistration("/admin");
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          const stored = await pushRequest({
            action: "status",
            endpoint: subscription.endpoint,
          });
          if (alive) setSubscribed(stored.subscribed);
        }
      } catch (e) {
        if (alive)
          setError(e instanceof Error ? e.message : "Push unavailable");
      } finally {
        if (alive) setLoading(false);
      }
    }
    check();
    return () => {
      alive = false;
    };
  }, []);
  async function toggle() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.register(
        "/admin/sw.js",
        { scope: "/admin" },
      );
      if (subscribed) {
        const sub = await registration.pushManager.getSubscription();
        if (sub) {
          await pushRequest({ action: "unsubscribe", endpoint: sub.endpoint });
          await sub.unsubscribe();
        }
        setSubscribed(false);
        setMessage(
          t(
            "Уведомления отключены на этом устройстве",
            "Известията са изключени на това устройство",
          ),
        );
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted")
        throw new Error(
          t(
            "Браузер не разрешил уведомления. Измените разрешение сайта в настройках браузера.",
            "Браузърът не разреши известия. Променете разрешението на сайта в настройките на браузъра.",
          ),
        );
      const status = await pushRequest();
      if (!status.ready)
        throw new Error(
          t("Push ещё не настроен", "Push все още не е настроен"),
        );
      if (!registration.active)
        await new Promise<void>((resolve, reject) => {
          const worker = registration.installing || registration.waiting;
          if (!worker) return reject(new Error("Service worker unavailable"));
          const timer = setTimeout(
            () => reject(new Error("Service worker timeout")),
            15000,
          );
          const listener = () => {
            if (worker.state === "activated") {
              clearTimeout(timer);
              worker.removeEventListener("statechange", listener);
              resolve();
            }
          };
          worker.addEventListener("statechange", listener);
          listener();
        });
      const sub =
        (await registration.pushManager.getSubscription()) ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(status.publicKey),
        }));
      try {
        await pushRequest({ action: "subscribe", subscription: sub.toJSON() });
      } catch (e) {
        await sub.unsubscribe();
        throw e;
      }
      setSubscribed(true);
      setMessage(
        t(
          "Устройство подписано. Доставка зависит от разрешений ОС и сети.",
          "Устройството е абонирано. Доставката зависи от разрешенията на ОС и мрежата.",
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Push unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={`${styles.card} ${styles.pushCard}`}>
      <div>
        <p className={styles.eyebrow}>
          {t("НЕ ПРОПУСТИТЕ КЛИЕНТА", "НЕ ПРОПУСКАЙТЕ КЛИЕНТ")}
        </p>
        <h2>{t("Уведомления на телефоне", "Известия на телефона")}</h2>
        <p>
          {loading
            ? t("Проверка доступности…", "Проверка на достъпността…")
            : !support
              ? t(
                  "Этот браузер не поддерживает Web Push. На iPhone требуется установка на главный экран и iOS 16.4+.",
                  "Този браузър не поддържа Web Push. На iPhone е нужно добавяне към началния екран и iOS 16.4+.",
                )
              : !ready
                ? t(
                    "Push пока не активирован на сервере. Уведомления внутри открытой панели продолжают работать.",
                    "Push все още не е активиран на сървъра. Известията в отворения панел работят.",
                  )
                : subscribed
                  ? t(
                      "Push включён на этом устройстве",
                      "Push е включен на това устройство",
                    )
                  : t(
                      "Получайте короткое уведомление о новой заявке без данных клиента на экране блокировки.",
                      "Получавайте кратко известие за ново запитване без клиентски данни на заключения екран.",
                    )}
        </p>
      </div>
      {ready && support ? (
        <button disabled={busy || loading} onClick={toggle}>
          {subscribed
            ? t("Отключить на устройстве", "Изключи на устройството")
            : t("Включить уведомления", "Включи известия")}
        </button>
      ) : (
        <button disabled={loading} onClick={onSetup}>
          {t("Что нужно для подключения", "Какво е нужно за свързване")}
        </button>
      )}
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
    </section>
  );
}
