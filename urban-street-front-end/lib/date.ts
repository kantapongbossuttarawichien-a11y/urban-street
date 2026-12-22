const BANGKOK_TIME_ZONE = "Asia/Bangkok";

const bangkokDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BANGKOK_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const bangkokHourFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: BANGKOK_TIME_ZONE,
  hourCycle: "h23",
  hour: "2-digit",
});

/** Formats a Date as YYYY-MM-DD in Asia/Bangkok timezone. */
export function formatBangkokDate(date: Date): string {
  return bangkokDateFormatter.format(date);
}

/** Returns the 0-23 hour integer for a Date in Asia/Bangkok timezone. */
export function getBangkokHour(date: Date): number {
  return parseInt(bangkokHourFormatter.format(date), 10);
}
