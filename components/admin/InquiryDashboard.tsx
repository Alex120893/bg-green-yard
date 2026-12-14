"use client";
import { useState } from "react";
import { inquirySeries, type InquiryPoint } from "@/lib/cms/admin-experience";
import type { AdminLanguage } from "./ManagementWorkspace";
import styles from "./admin.module.css";
export function InquiryDashboard({
  rows,
  lang,
  onOpen,
}: {
  rows: InquiryPoint[];
  lang: AdminLanguage;
  onOpen: () => void;
}) {
  const [days, setDays] = useState(30);
  const [now] = useState(() => new Date());
  const points = inquirySeries(rows, days, now);
  const total = points.reduce((sum, p) => sum + p.total, 0),
    max = Math.max(1, ...points.map((p) => p.total));
  const t = (ru: string, bg: string) => (lang === "bg" ? bg : ru);
  return (
    <section className={`${styles.card} ${styles.dashboardChart}`}>
      <div className={styles.row}>
        <div>
          <p className={styles.eyebrow}>
            {t("РЕАЛЬНЫЕ ДАННЫЕ САЙТА", "РЕАЛНИ ДАННИ ОТ САЙТА")}
          </p>
          <h2>{t("Заявки клиентов", "Клиентски запитвания")}</h2>
        </div>
        <select
          aria-label={t("Период графика", "Период на графиката")}
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          {[7, 30, 90].map((n) => (
            <option key={n} value={n}>
              {n} {t("дней", "дни")}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.chartHeadline}>
        <strong>{total}</strong>
        <span>
          {t("заявок за выбранный период", "запитвания за избрания период")}
        </span>
      </div>
      {rows.length === 0 ? (
        <div className={styles.emptyState}>
          {t(
            "Пока нет сохранённых заявок. Новые обращения появятся здесь автоматически.",
            "Все още няма запазени запитвания. Новите ще се покажат тук автоматично.",
          )}
        </div>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${Math.max(7, points.length) * 18} 140`}
            role="img"
            aria-label={t(
              "Количество заявок по дням; точные значения в таблице ниже",
              "Брой запитвания по дни; точните стойности са в таблицата по-долу",
            )}
            className={styles.inquiryChart}
          >
            {points.map((p, i) => (
              <g key={p.date}>
                <title>
                  {p.date}: {p.total}
                </title>
                <rect
                  x={i * 18 + 3}
                  y={126 - (p.total / max) * 110}
                  width="12"
                  height={Math.max(1, (p.contact / max) * 110)}
                  fill="#205d3f"
                  rx="3"
                />
                <rect
                  x={i * 18 + 3}
                  y={126 - (p.calculator / max) * 110}
                  width="12"
                  height={(p.calculator / max) * 110}
                  fill="#9cbb60"
                  rx="3"
                />
              </g>
            ))}
          </svg>
          <div className={styles.chartLegend}>
            <span>● {t("Форма сайта", "Форма на сайта")}</span>
            <span>● {t("Калькулятор", "Калкулатор")}</span>
          </div>
          <details>
            <summary>
              {t("Точные значения по дням", "Точни стойности по дни")}
            </summary>
            <div className={styles.tableScroll}>
              <table>
                <thead>
                  <tr>
                    <th>{t("Дата", "Дата")}</th>
                    <th>{t("Форма", "Форма")}</th>
                    <th>{t("Калькулятор", "Калкулатор")}</th>
                    <th>{t("Всего", "Общо")}</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.date}>
                      <td>{p.date}</td>
                      <td>{p.contact}</td>
                      <td>{p.calculator}</td>
                      <td>{p.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      <div className={styles.actions}>
        <button onClick={onOpen}>
          {t("Открыть все заявки", "Отвори всички запитвания")} ↗
        </button>
      </div>
      <p className={styles.muted}>
        {t(
          "Источник: сохранённые заявки сайта и калькулятора. Часовой пояс — София. Это не посещаемость Google Analytics.",
          "Източник: запазени запитвания от сайта и калкулатора. Часова зона — София. Това не е посещаемост от Google Analytics.",
        )}
      </p>
    </section>
  );
}
