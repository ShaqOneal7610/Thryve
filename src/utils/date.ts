/** Local calendar day as "YYYY-MM-DD", used as a stable key for habit logs. */
export type DayKey = string;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(date.getDate() + days);
  return next;
}

export function toDayKey(date: Date): DayKey {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDayKey(key: DayKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Monday of the week containing `date` (weeks start on Monday throughout the app). */
export function startOfWeek(date: Date): Date {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() + 6) % 7));
}

/** e.g. "Saturday, December 19" */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

/** Time-of-day greeting, e.g. "Good evening". */
export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** e.g. 22:45 → "10:45 pm" */
export function formatClockTime(totalMinutes: number): string {
  const minutesInDay = 24 * 60;
  const normalized = ((totalMinutes % minutesInDay) + minutesInDay) % minutesInDay;
  const hours24 = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const period = hours24 < 12 ? 'am' : 'pm';
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

/** e.g. 185 → "3:05" */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Whole calendar days from `a` to `b` (positive when `b` is later). */
export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((fromDayKey(b).getTime() - fromDayKey(a).getTime()) / 86_400_000);
}

/** `key` moved by `days` calendar days. */
export function shiftDay(key: DayKey, days: number): DayKey {
  return toDayKey(addDays(fromDayKey(key), days));
}

/** e.g. "Dec 15 to 21" or "Nov 30 to Dec 6" for the week starting `monday`. */
export function formatWeekRange(monday: Date): string {
  const sunday = addDays(monday, 6);
  const month = (date: Date) => date.toLocaleDateString('en-US', { month: 'short' });
  return monday.getMonth() === sunday.getMonth()
    ? `${month(monday)} ${monday.getDate()} to ${sunday.getDate()}`
    : `${month(monday)} ${monday.getDate()} to ${month(sunday)} ${sunday.getDate()}`;
}
