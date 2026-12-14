import "server-only";
import { JWT } from "google-auth-library";
import { z } from "zod";
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
  );
export const reportRange = z
  .object({ start: date, end: date })
  .refine(
    (v) =>
      v.start <= v.end &&
      Date.parse(v.end) - Date.parse(v.start) <= 366 * 86400000,
    "Период должен быть не длиннее 366 дней",
  );
type GaResponse = {
  rows?: {
    dimensionValues?: { value?: string }[];
    metricValues?: { value?: string }[];
  }[];
};
export async function googleReports(start: string, end: string) {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
    property = process.env.GA4_PROPERTY_ID,
    site = process.env.GSC_SITE_URL;
  if (!email || !key || !property || !/^\d+$/.test(property) || !site)
    return {
      connected: false,
      error:
        "Для реальных отчётов нужны серверные GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, GA4_PROPERTY_ID и GSC_SITE_URL, а также права чтения в обоих сервисах.",
    };
  const auth = new JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: [
      "https://www.googleapis.com/auth/analytics.readonly",
      "https://www.googleapis.com/auth/webmasters.readonly",
    ],
  });
  const headers = await auth.getRequestHeaders();
  async function post(url: string, body: unknown) {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: headers.get("authorization") || "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw new Error(`GOOGLE_HTTP_${r.status}`);
    return r.json();
  }
  const report = (
    dimensions: string[],
    metrics: string[],
    extra: Record<string, unknown> = {},
  ) =>
    post(
      `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`,
      {
        dateRanges: [{ startDate: start, endDate: end }],
        dimensions: dimensions.map((name) => ({ name })),
        metrics: metrics.map((name) => ({ name })),
        limit: 100,
        ...extra,
      },
    ) as Promise<GaResponse>;
  // Each provider can fail independently; do not replace failed reports with zeros.
  const results = await Promise.allSettled([
    report([], ["activeUsers", "sessions", "screenPageViews"]),
    report(["sessionSourceMedium"], ["sessions"], {
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    }),
    report(["pagePath"], ["screenPageViews"], {
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    }),
    report(["eventName"], ["eventCount"], {
      dimensionFilter: {
        filter: {
          fieldName: "eventName",
          inListFilter: {
            values: [
              "calculator_use",
              "generate_lead",
              "phone_click",
              "contact_click",
            ],
          },
        },
      },
    }),
    post(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
      {
        startDate: start,
        endDate: end,
        dimensions: ["query"],
        rowLimit: 100,
        dataState: "final",
      },
    ),
  ]);
  function result(index: number) {
    const r = results[index];
    return r.status === "fulfilled"
      ? { data: r.value }
      : {
          error:
            r.reason instanceof Error &&
            /^GOOGLE_HTTP_\d+$/.test(r.reason.message)
              ? r.reason.message
              : "Google report unavailable",
        };
  }
  return {
    connected: true,
    start,
    end,
    overview: result(0),
    sources: result(1),
    pages: result(2),
    events: result(3),
    search: result(4),
    note: "GA4 использует часовой пояс ресурса. Search Console использует календарь Pacific Time и публикует данные с задержкой. Для Search Console запрошены окончательные данные, поэтому последние даты могут отсутствовать. События доступны с момента включения их отправки.",
  };
}
