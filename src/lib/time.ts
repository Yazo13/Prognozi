/**
 * საქართველო ცხოვრობს UTC+4-ზე, ზაფხულის დროის გარეშე.
 * ყველა „დღე“ საიტზე თბილისის დროით ითვლება.
 */
export const TZ = "Asia/Tbilisi";
const OFFSET = "+04:00";
const OFFSET_MS = 4 * 60 * 60 * 1000;

/** YYYY-MM-DD თბილისის დროით */
export function dayKey(d: Date = new Date()): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

export function isDayKey(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

/** [დღის დასაწყისი, შემდეგი დღის დასაწყისი) UTC-ში */
export function dayRange(key: string): [Date, Date] {
  const start = new Date(`${key}T00:00:00${OFFSET}`);
  return [start, new Date(start.getTime() + 86_400_000)];
}

export function shiftDay(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** datetime-local ველი („2026-11-27T21:00“) → Date, თბილისის დროით */
export function parseLocalDateTime(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00${OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → datetime-local ველის მნიშვნელობა თბილისის დროით */
export function toLocalInput(d: Date): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 16);
}

const MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
const WEEKDAYS = ["კვირა", "ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი"];

export function formatTime(d: Date): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(11, 16);
}

/** „27 ნოემბერი“ */
export function formatDay(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** „პარასკევი, 27 ნოემბერი“ */
export function formatDayLong(key: string): string {
  const wd = new Date(`${key}T12:00:00Z`).getUTCDay();
  return `${WEEKDAYS[wd]}, ${formatDay(key)}`;
}

export function formatDateTime(d: Date): string {
  return `${formatDay(dayKey(d))}, ${formatTime(d)}`;
}

/** დღის სახელი ახლანდელ დღესთან მიმართებით */
export function relativeDayLabel(key: string, today = dayKey()): string {
  if (key === today) return "დღეს";
  if (key === shiftDay(today, -1)) return "გუშინ";
  if (key === shiftDay(today, 1)) return "ხვალ";
  return formatDay(key);
}

const WD_SHORT = ["კვ", "ორშ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ"];
export function weekdayShort(key: string): string {
  return WD_SHORT[new Date(`${key}T12:00:00Z`).getUTCDay()];
}
