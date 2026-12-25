/** The rules daynest uses to count streaks, completion, sleep and goal progress. */
import { shiftKey, weekdayOf, weekStartKey, type WeekStart } from "./dates";

export interface HabitRule {
  frequency: string;
  days: readonly number[];
  weekly_target: number;
}

export const isScheduled = (habit: HabitRule, day: string): boolean =>
  habit.frequency !== "custom" || habit.days.includes(weekdayOf(day));

/**
 * Daily and chosen-day habits count scheduled days kept in a row. Times-a-week habits
 * count weeks in a row that met the target. Today (or this week) is still open, so it
 * never breaks a streak.
 */
export function habitStreak(
  habit: HabitRule,
  logDates: readonly string[],
  today: string,
  weekStartsOn: WeekStart = 1,
): number {
  if (logDates.length === 0) return 0;
  const kept = new Set(logDates);
  const earliest = [...logDates].sort()[0] ?? today;
  let streak = 0;

  if (habit.frequency === "weekly") {
    let week = weekStartKey(today, weekStartsOn);
    for (let first = true; week >= weekStartKey(earliest, weekStartsOn); first = false) {
      let count = 0;
      for (let i = 0; i < 7; i += 1) if (kept.has(shiftKey(week, i))) count += 1;
      if (count >= habit.weekly_target) streak += 1;
      else if (!first) break;
      week = shiftKey(week, -7);
    }
    return streak;
  }

  for (let day = today; day >= earliest; day = shiftKey(day, -1)) {
    if (kept.has(day)) streak += 1;
    else if (day !== today && isScheduled(habit, day)) break;
  }
  return streak;
}

/** Percentage of what a habit asked for over the given past days, never above 100. */
export function completionRate(
  habits: readonly (HabitRule & { id: string; since: string })[],
  logs: readonly { habit_id: string; log_date: string }[],
  days: readonly string[],
): number | null {
  let asked = 0;
  let done = 0;
  for (const habit of habits) {
    const mine = new Set(logs.filter((l) => l.habit_id === habit.id).map((l) => l.log_date));
    // A day counts from when the habit was added, or earlier if it was ticked.
    const open = days.filter((d) => d >= habit.since || mine.has(d));
    const wanted =
      habit.frequency === "weekly"
        ? Math.ceil((open.length / 7) * habit.weekly_target)
        : open.filter((d) => isScheduled(habit, d)).length;
    asked += wanted;
    done += Math.min(wanted, open.filter((d) => mine.has(d)).length);
  }
  return asked === 0 ? null : Math.round((done / asked) * 100);
}

/** Hours slept between bedtime and waking ("HH:mm"), crossing midnight when needed. */
export function sleepHours(bedtime: string, wake: string): number | null {
  if (!bedtime || !wake) return null;
  const minutes = (value: string) => {
    const [h = 0, m = 0] = value.split(":").map(Number);
    return h * 60 + m;
  };
  const slept = (minutes(wake) - minutes(bedtime) + 1440) % 1440;
  return Math.round((slept / 60) * 10) / 10;
}

/** Share of a goal's milestones that are done. A finished goal is always 100. */
export function goalPercent(
  goal: { completed_on: string | null },
  steps: readonly { completed_on: string | null }[],
): number {
  if (goal.completed_on) return 100;
  if (steps.length === 0) return 0;
  return Math.round((steps.filter((step) => step.completed_on).length / steps.length) * 100);
}
