import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";

export type WeekStart = 0 | 1;
export type Period = "week" | "month";
export const DATE_FORMATS = ["d MMM yyyy", "dd/MM/yyyy", "MM/dd/yyyy", "yyyy-MM-dd"] as const;

// The signed-in person's choices. Set by the signed-in layout before any page renders.
let timeZone: string | undefined;
let dateFormat = "d MMM yyyy";

export function setDatePreferences(zone: string, pattern: string): void {
  timeZone = zone || undefined;
  dateFormat = pattern;
}

/** The calendar day an instant falls on in the person's time zone. */
export function dayOf(instant: Date | string, zone: string | undefined = timeZone): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(zone ? { timeZone: zone } : {}),
  }).format(new Date(instant));
}

export const hourNow = (): number =>
  Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      ...(timeZone ? { timeZone } : {}),
    }).format(new Date()),
  );

// Calendar days are plain "yyyy-MM-dd" strings; arithmetic on them never crosses zones.
export const toKey = (date: Date): string => format(date, "yyyy-MM-dd");
export const fromKey = (key: string): Date => parseISO(key);
export const todayKey = (): string => dayOf(new Date());
export const shiftKey = (key: string, days: number): string => toKey(addDays(fromKey(key), days));
export const weekdayOf = (key: string): number => fromKey(key).getDay();
export const weekStartKey = (key: string, weekStartsOn: WeekStart): string =>
  toKey(startOfWeek(fromKey(key), { weekStartsOn }));

export const prettyDate = (key: string): string => format(fromKey(key), dateFormat);
export const longDate = (key: string): string => format(fromKey(key), "EEEE, d MMMM");

export function lastDays(count: number, endKey: string = todayKey()): string[] {
  const end = fromKey(endKey);
  return eachDayOfInterval({ start: subDays(end, count - 1), end }).map(toKey);
}

export function periodDays(period: Period, anchor: string, weekStartsOn: WeekStart): string[] {
  const date = fromKey(anchor);
  const interval =
    period === "week"
      ? { start: startOfWeek(date, { weekStartsOn }), end: endOfWeek(date, { weekStartsOn }) }
      : { start: startOfMonth(date), end: endOfMonth(date) };
  return eachDayOfInterval(interval).map(toKey);
}

/** Whole weeks covering the month, for a calendar grid. */
export function monthGrid(anchor: string, weekStartsOn: WeekStart): string[] {
  const date = fromKey(anchor);
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(date), { weekStartsOn }),
    end: endOfWeek(endOfMonth(date), { weekStartsOn }),
  }).map(toKey);
}

export function shiftPeriod(period: Period, anchor: string, direction: 1 | -1): string {
  const date = fromKey(anchor);
  return toKey(period === "week" ? addWeeks(date, direction) : addMonths(date, direction));
}
