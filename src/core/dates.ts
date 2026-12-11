// Fechas en formato YYYY-MM-DD, siempre con la hora de Madrid.
const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
export const today = () => fmt.format(new Date());

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const weekday = (iso: string) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7; // 0 = lunes
export const mondayOf = (iso: string) => addDays(iso, -weekday(iso));
export const weekDays = (start: string) => [0, 1, 2, 3, 4].map((i) => addDays(start, i));

// La semana que se enseña al abrir: la actual; el sábado y el domingo, la siguiente
export function defaultWeek(): string {
  const t = today();
  return weekday(t) >= 5 ? addDays(mondayOf(t), 7) : mondayOf(t);
}
export const isMonday = (s: string | null): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && weekday(s) === 0;

const SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const LONG = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const shortDay = (iso: string) => SHORT[weekday(iso)];
export const longDay = (iso: string) => LONG[weekday(iso)];
export const dayNum = (iso: string) => Number(iso.slice(8, 10));
export const monthName = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];

export function weekLabel(start: string): string {
  const end = addDays(start, 4);
  return monthName(start) === monthName(end)
    ? `${dayNum(start)} – ${dayNum(end)} ${monthName(end)}`
    : `${dayNum(start)} ${monthName(start)} – ${dayNum(end)} ${monthName(end)}`;
}
