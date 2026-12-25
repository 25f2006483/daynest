/**
 * Everything dated, gathered by day for the calendar and Home. It reads each section's
 * own records; nothing is copied into a calendar table.
 */
import { useRows, type Row } from "./data";
import { prettyDate } from "./dates";

export const AGENDA_KINDS = {
  event: { label: "Events", tone: "bg-tone-blush" },
  reminder: { label: "Reminders", tone: "bg-tone-butter" },
  study: { label: "Study", tone: "bg-tone-sage" },
  task: { label: "Assignments", tone: "bg-tone-lilac" },
  goal: { label: "Goals", tone: "bg-tone-sky" },
  habit: { label: "Habits", tone: "bg-tone-sage" },
  routine: { label: "Routines", tone: "bg-tone-butter" },
  wellness: { label: "Wellness", tone: "bg-tone-blush" },
  diary: { label: "Diary", tone: "bg-tone-lilac" },
  memory: { label: "Memories", tone: "bg-tone-sky" },
} as const;
export type AgendaKind = keyof typeof AGENDA_KINDS;

export interface AgendaItem {
  key: string;
  date: string;
  time: string;
  kind: AgendaKind;
  title: string;
  detail: string;
  done: boolean;
  /** The record behind this item, when it can be edited in place. */
  record?:
    | { table: "events"; row: Row<"events"> }
    | { table: "study_tasks"; row: Row<"study_tasks"> }
    | { table: "study_sessions"; row: Row<"study_sessions"> }
    | { table: "activities"; row: Row<"activities"> };
}

export function useAgenda(from: string, to: string) {
  const range = (dateColumn: string) => ({ dateColumn, from, to });
  const events = useRows("events", range("event_date"));
  const tasks = useRows("study_tasks", range("due_date"));
  const sessions = useRows("study_sessions", range("session_date"));
  const goals = useRows("goals", range("target_date"));
  const milestones = useRows("goal_steps", range("due_date"));
  const habits = useRows("habits");
  const habitLogs = useRows("habit_logs", range("log_date"));
  const routines = useRows("routines");
  const steps = useRows("routine_steps");
  const stepLogs = useRows("routine_step_logs", range("log_date"));
  const activities = useRows("activities", range("log_date"));
  const wellness = useRows("wellness_logs", range("log_date"));
  const entries = useRows("journal_entries", range("entry_date"));
  const memories = useRows("memories", range("memory_date"));
  const queries = [
    events, tasks, sessions, goals, milestones, habits, habitLogs,
    routines, steps, stepLogs, activities, wellness, entries, memories,
  ];

  const items: AgendaItem[] = [];
  const add = (item: Omit<AgendaItem, "time" | "detail" | "done"> & Partial<AgendaItem>) =>
    items.push({ time: "", detail: "", done: false, ...item });

  for (const e of events.data ?? []) {
    add({
      key: e.id,
      date: e.event_date,
      time: e.start_time?.slice(0, 5) ?? "",
      kind: e.kind === "reminder" ? "reminder" : "event",
      title: e.title,
      detail: e.notes,
      done: !!e.done_on,
      record: { table: "events", row: e },
    });
  }
  for (const t of tasks.data ?? []) {
    if (!t.due_date) continue;
    add({
      key: t.id,
      date: t.due_date,
      kind: "task",
      title: t.title,
      detail: t.completed_on ? `Finished ${prettyDate(t.completed_on)}` : "Deadline",
      done: !!t.completed_on,
      record: { table: "study_tasks", row: t },
    });
  }
  for (const s of sessions.data ?? []) {
    add({
      key: s.id,
      date: s.session_date,
      time: s.start_time?.slice(0, 5) ?? "",
      kind: "study",
      title: s.planned ? `Planned study, ${s.minutes} min` : `Studied ${s.minutes} min`,
      detail: s.note,
      done: !s.planned || s.completed,
      record: { table: "study_sessions", row: s },
    });
  }
  for (const g of goals.data ?? []) {
    if (!g.target_date || g.archived) continue;
    add({ key: g.id, date: g.target_date, kind: "goal", title: g.title, detail: "Goal deadline", done: !!g.completed_on });
  }
  for (const m of milestones.data ?? []) {
    if (!m.due_date) continue;
    add({ key: m.id, date: m.due_date, kind: "goal", title: m.title, detail: "Milestone", done: !!m.completed_on });
  }
  for (const log of habitLogs.data ?? []) {
    const habit = habits.data?.find((h) => h.id === log.habit_id);
    if (habit) add({ key: log.id, date: log.log_date, kind: "habit", title: habit.name, done: true });
  }
  // One line per routine per day, however many of its steps were ticked.
  const ticked = new Map<string, number>();
  for (const log of stepLogs.data ?? []) {
    const routine = steps.data?.find((s) => s.id === log.step_id)?.routine_id;
    if (routine) ticked.set(`${routine}|${log.log_date}`, (ticked.get(`${routine}|${log.log_date}`) ?? 0) + 1);
  }
  for (const [key, count] of ticked) {
    const [id, date = from] = key.split("|");
    const routine = routines.data?.find((r) => r.id === id);
    if (!routine) continue;
    const total = steps.data?.filter((s) => s.routine_id === id).length ?? 0;
    add({ key, date, kind: "routine", title: routine.name, detail: `${count} of ${total} steps`, done: count >= total });
  }
  for (const a of activities.data ?? []) {
    add({
      key: a.id,
      date: a.log_date,
      kind: "wellness",
      title: a.name,
      detail: a.minutes === null ? "" : `${a.minutes} min`,
      done: true,
      record: { table: "activities", row: a },
    });
  }
  for (const w of wellness.data ?? []) {
    const detail = [
      w.water_ml ? `${w.water_ml} ml water` : "",
      w.sleep_hours === null ? "" : `${w.sleep_hours} h sleep`,
      w.mood === null ? "" : `mood ${w.mood}/5`,
    ].filter(Boolean).join(" · ");
    if (detail) add({ key: w.id, date: w.log_date, kind: "wellness", title: "Check-in", detail, done: true });
  }
  for (const e of entries.data ?? []) {
    add({ key: e.id, date: e.entry_date, kind: "diary", title: e.title || "Untitled page", detail: e.body.slice(0, 90) });
  }
  for (const m of memories.data ?? []) {
    add({ key: m.id, date: m.memory_date, kind: "memory", title: m.title, detail: m.caption });
  }

  items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  return { queries, items };
}
