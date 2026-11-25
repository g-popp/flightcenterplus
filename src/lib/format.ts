// Formatierungs- und Datumshelfer (deutsch, lokale Zeit).

const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
export const formatEUR = (v: number) => eur.format(v);

export const formatSignedEUR = (v: number) => (v > 0 ? "+" : "") + eur.format(v);

export function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h}:${m.toString().padStart(2, "0")}`;
}

export function formatHours(min: number) {
  return (min / 60).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export const pad = (n: number) => n.toString().padStart(2, "0");

/** yyyy-mm-dd in lokaler Zeit */
export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** yyyy-mm-ddTHH:mm in lokaler Zeit */
export function isoDateTime(d: Date) {
  return `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function parseISO(s: string) {
  // "2026-11-25" oder "2026-11-25T10:30" als lokale Zeit interpretieren
  const [date, time] = s.split("T");
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = (time ?? "00:00").split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi);
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function daysBetween(a: Date, b: Date) {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("de-DE", o);
const fDayShort = fmt({ weekday: "short" });
const fDayLong = fmt({ weekday: "long" });
const fDate = fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
const fDateShort = fmt({ day: "numeric", month: "short" });
const fDateLong = fmt({ weekday: "long", day: "numeric", month: "long" });
const fMonth = fmt({ month: "long", year: "numeric" });
const fMonthShort = fmt({ month: "short" });
const fTime = fmt({ hour: "2-digit", minute: "2-digit" });

export const formatWeekdayShort = (d: Date) => fDayShort.format(d).replace(".", "");
export const formatWeekday = (d: Date) => fDayLong.format(d);
export const formatDate = (d: Date) => fDate.format(d);
export const formatDateShort = (d: Date) => fDateShort.format(d);
export const formatDateLong = (d: Date) => fDateLong.format(d);
export const formatMonth = (d: Date) => fMonth.format(d);
export const formatMonthShort = (d: Date) => fMonthShort.format(d).replace(".", "");
export const formatTime = (d: Date) => fTime.format(d);

export function relativeDay(d: Date, now = new Date()) {
  const diff = daysBetween(now, d);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Morgen";
  if (diff === 2) return "Übermorgen";
  if (diff === -1) return "Gestern";
  if (diff > 0 && diff < 7) return formatWeekday(d);
  return formatDateShort(d);
}

export function timeToMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(m: number) {
  const mm = ((m % 1440) + 1440) % 1440;
  return `${pad(Math.floor(mm / 60))}:${pad(mm % 60)}`;
}

export function initials(first: string, last: string) {
  return (first[0] ?? "") + (last[0] ?? "");
}
