export type InquiryPoint = {
  created_at: string;
  status: string;
  source: string;
};
export function inquirySeries(
  rows: InquiryPoint[],
  days: number,
  now = new Date(),
) {
  if (![7, 30, 90].includes(days)) throw new Error("Unsupported period");
  const day = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  const end = day(now);
  const anchor = new Date(`${end}T12:00:00Z`);
  const points = Array.from({ length: days }, (_, i) => {
    const d = new Date(anchor);
    d.setUTCDate(d.getUTCDate() - (days - i - 1));
    return { date: day(d), contact: 0, calculator: 0, total: 0 };
  });
  const map = new Map(points.map((p) => [p.date, p]));
  for (const row of rows) {
    const date = new Date(row.created_at);
    if (!Number.isFinite(date.getTime()) || date > now) continue;
    const p = map.get(day(date));
    if (!p) continue;
    p.total++;
    if (row.source === "calculator") p.calculator++;
    else p.contact++;
  }
  return points;
}
export function publicationLabel(value: boolean, lang: "ru" | "bg") {
  return lang === "bg"
    ? value
      ? "Публикувано"
      : "Чернова"
    : value
      ? "Опубликовано"
      : "Черновик";
}
export function changedRecord(baseline: string, value: unknown) {
  return baseline !== JSON.stringify(value);
}
