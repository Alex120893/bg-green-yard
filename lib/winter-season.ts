const sofiaMonth = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Sofia",
  month: "numeric",
});

/** Meteorological winter in Bulgaria: December 1 through the last day of February. */
export function isWinterSeason(date = new Date()): boolean {
  const month = Number(sofiaMonth.format(date));
  return month === 12 || month === 1 || month === 2;
}
