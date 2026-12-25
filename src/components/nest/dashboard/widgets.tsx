/** The pieces of Home. Each reads the signed-in person's own records. */
import { Link } from "@tanstack/react-router";
import { BookOpen, CheckSquare, Clock, Droplet, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { AGENDA_KINDS, useAgenda, type AgendaItem } from "@/lib/nest/agenda";
import { moodOf, toneClass } from "@/lib/nest/constants";
import { useRows, useSettings, type DashboardWidget } from "@/lib/nest/data";
import { lastDays, longDate, prettyDate, shiftKey, todayKey, weekStartKey } from "@/lib/nest/dates";
import { goalPercent, habitStreak, isScheduled } from "@/lib/nest/progress";
import { Photo } from "../fields";
import { DiaryForm } from "../forms/DiaryForm";
import { EventForm, SessionForm, TaskForm } from "../forms/PlanForms";
import { ItemActions, ItemTick } from "../ItemActions";
import { MiniCalendar } from "../MiniCalendar";
import { Empty } from "../Paper";
import { HabitTick, RoutineSteps } from "../trackers";

const more = "text-sm text-rose-ink underline-offset-4 hover:underline";
const hours = (minutes: number) => `${Math.round((minutes / 60) * 10) / 10} h`;

function Frame({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-medium">{title}</h2>
        {action}
      </header>
      {children}
    </>
  );
}

function Summary() {
  const today = todayKey();
  const { settings } = useSettings();
  const sessions = useRows("study_sessions", { dateColumn: "session_date", from: today, to: today });
  const tasks = useRows("study_tasks", { dateColumn: "completed_on", from: today, to: today });
  const wellness = useRows("wellness_logs", { dateColumn: "log_date", from: today, to: today });
  const studied = (sessions.data ?? []).filter((s) => !s.planned).reduce((n, s) => n + s.minutes, 0);
  const mood = moodOf(wellness.data?.[0]?.mood ?? null);
  const cards = [
    { label: "Study hours today", value: hours(studied), icon: Clock, tone: "bg-tone-sage", to: "/study" as const },
    { label: "Tasks completed", value: String(tasks.data?.length ?? 0), icon: CheckSquare, tone: "bg-tone-butter", to: "/study" as const },
    { label: `Water of ${settings.water_goal_ml} ml`, value: `${wellness.data?.[0]?.water_ml ?? 0} ml`, icon: Droplet, tone: "bg-tone-sky", to: "/wellness" as const },
    { label: "Today's mood", value: mood?.label ?? "Not yet", icon: mood?.icon ?? BookOpen, tone: "bg-tone-blush", to: "/wellness" as const },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, tone, to }, index) => (
        <Link key={label} to={to} className={`min-w-0 rounded-2xl p-4 transition hover:rotate-0 hover:scale-[1.03] ${tone} ${index % 2 ? "rotate-1" : "-rotate-1"}`}>
          <Icon className="mb-2 size-5" />
          <p className="truncate font-display text-2xl">{value}</p>
          <p className="text-xs">{label}</p>
        </Link>
      ))}
    </div>
  );
}

function ScheduleRow({ item, overdue }: { item: AgendaItem; overdue: boolean }) {
  return (
    <li className={`flex items-center gap-2 rounded-2xl p-2 pl-3 ${AGENDA_KINDS[item.kind].tone}`}>
      <ItemTick item={item} />
      <div className="min-w-0 flex-1">
        <p className={`font-medium break-words ${item.done ? "line-through" : ""}`}>{item.title}</p>
        <p className="text-xs">
          {overdue ? `Overdue since ${prettyDate(item.date)}` : item.time || AGENDA_KINDS[item.kind].label}
        </p>
      </div>
      <ItemActions item={item} />
    </li>
  );
}

function Schedule() {
  const today = todayKey();
  const agenda = useAgenda(shiftKey(today, -60), today);
  const routines = useRows("routines");
  const steps = useRows("routine_steps");
  const stepLogs = useRows("routine_step_logs", { dateColumn: "log_date", from: today, to: today });
  const [adding, setAdding] = useState<"event" | "task" | "study" | null>(null);
  const planned = agenda.items.filter((i) => i.kind === "event" || i.kind === "reminder" || i.kind === "task" || (i.kind === "study" && i.record?.table === "study_sessions" && i.record.row.planned));
  const todays = planned.filter((i) => i.date === today);
  const overdue = planned.filter((i) => i.date < today && !i.done && (i.kind === "task" || i.kind === "reminder"));

  return (
    <Frame
      title="Today's schedule"
      action={<Link to="/calendar" className={more}>Calendar</Link>}
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {([["event", "Event or reminder"], ["task", "Assignment"], ["study", "Study session"]] as const).map(([kind, label]) => (
          <Button key={kind} size="sm" variant="outline" onClick={() => setAdding(kind)}>
            <Plus /> {label}
          </Button>
        ))}
      </div>
      {todays.length + overdue.length === 0 && <Empty>Nothing scheduled. The day is yours.</Empty>}
      <ul className="grid gap-2">
        {overdue.map((item) => (
          <ScheduleRow key={item.key} item={item} overdue />
        ))}
        {todays.map((item) => (
          <ScheduleRow key={item.key} item={item} overdue={false} />
        ))}
      </ul>
      {!!routines.data?.length && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {routines.data.map((routine) => (
            <div key={routine.id} className="min-w-0">
              <h3 className="mb-2 font-medium">
                {routine.name} <span className="font-script text-lg text-muted-foreground">{routine.time_of_day}</span>
              </h3>
              <RoutineSteps steps={(steps.data ?? []).filter((s) => s.routine_id === routine.id)} logs={stepLogs.data ?? []} date={today} />
            </div>
          ))}
        </div>
      )}
      <Dialog open={!!adding} onOpenChange={(open) => !open && setAdding(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto">
          <DialogTitle className="font-display text-2xl">Add to today</DialogTitle>
          <DialogDescription className="sr-only">New schedule item</DialogDescription>
          {adding === "event" && <EventForm onDone={() => setAdding(null)} />}
          {adding === "task" && <TaskForm onDone={() => setAdding(null)} />}
          {adding === "study" && <SessionForm onDone={() => setAdding(null)} />}
        </DialogContent>
      </Dialog>
    </Frame>
  );
}

function Habits() {
  const today = todayKey();
  const { settings } = useSettings();
  const habits = useRows("habits");
  const logs = useRows("habit_logs", { order: "log_date", dateColumn: "log_date", from: shiftKey(today, -400) });
  const due = (habits.data ?? []).filter((h) => isScheduled(h, today));
  const done = due.filter((h) => logs.data?.some((l) => l.habit_id === h.id && l.log_date === today)).length;
  const percent = due.length ? Math.round((done / due.length) * 100) : 0;
  return (
    <Frame title="Little habits" action={<Link to="/habits" className={more}>All</Link>}>
      {habits.isSuccess && due.length === 0 && <Empty>Plant a habit and tick it here.</Empty>}
      {due.length > 0 && (
        <div className="mb-3">
          <p className="mb-1 text-sm">{percent}% done today</p>
          <Progress value={percent} aria-label="Habits done today" />
        </div>
      )}
      <ul className="grid gap-2">
        {due.map((habit) => {
          const streak = habitStreak(habit, (logs.data ?? []).filter((l) => l.habit_id === habit.id).map((l) => l.log_date), today, settings.week_starts_on);
          return (
            <li key={habit.id} className={`flex items-center gap-2 rounded-full p-1.5 pr-3 ${toneClass(habit.tone)}`}>
              <HabitTick habit={habit} date={today} logs={logs.data ?? []} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{habit.name}</span>
              <span className="shrink-0 text-xs">
                {streak} {habit.frequency === "weekly" ? "wk" : "day"}
              </span>
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

function Study() {
  const today = todayKey();
  const { settings } = useSettings();
  const weekStart = weekStartKey(today, settings.week_starts_on);
  const sessions = useRows("study_sessions", { order: "session_date", ascending: false, dateColumn: "session_date", from: shiftKey(today, -30), to: today });
  const subjects = useRows("subjects");
  const topics = useRows("topics");
  const actual = (sessions.data ?? []).filter((s) => !s.planned);
  const todayMinutes = actual.filter((s) => s.session_date === today).reduce((n, s) => n + s.minutes, 0);
  const weekMinutes = actual.filter((s) => s.session_date >= weekStart).reduce((n, s) => n + s.minutes, 0);
  const target = (label: string, value: number, goal: number) => (
    <div>
      <p className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span>
          {hours(value)} of {hours(goal)}
        </span>
      </p>
      <Progress value={goal ? Math.min(100, (value / goal) * 100) : 0} aria-label={`${label} study target`} />
    </div>
  );
  return (
    <Frame title="Study" action={<Link to="/study" className={more}>Planner</Link>}>
      <div className="grid gap-3">
        {target("Today", todayMinutes, settings.study_goal_minutes)}
        {target("This week", weekMinutes, settings.study_week_goal_minutes)}
      </div>
      {!!subjects.data?.length && (
        <ul className="mt-4 grid gap-2">
          {subjects.data.map((subject) => {
            const mine = (topics.data ?? []).filter((t) => t.subject_id === subject.id);
            const done = mine.filter((t) => t.completed_on).length;
            return (
              <li key={subject.id} className={`flex justify-between gap-2 rounded-full px-3 py-1 text-sm ${toneClass(subject.tone)}`}>
                <span className="truncate">{subject.name}</span>
                <span className="shrink-0">{mine.length ? `${done}/${mine.length} topics` : "no topics yet"}</span>
              </li>
            );
          })}
        </ul>
      )}
      <h3 className="mt-4 mb-1 font-medium">Recent sessions</h3>
      {actual.length === 0 && <p className="text-sm text-muted-foreground">No sessions in the last month.</p>}
      <ul className="text-sm">
        {actual.slice(0, 3).map((s) => (
          <li key={s.id}>
            {prettyDate(s.session_date)} · {s.minutes} min
            {subjects.data?.find((x) => x.id === s.subject_id)?.name && ` · ${subjects.data.find((x) => x.id === s.subject_id)?.name}`}
          </li>
        ))}
      </ul>
    </Frame>
  );
}

function Goals() {
  const today = todayKey();
  const goals = useRows("goals", { ascending: false });
  const steps = useRows("goal_steps");
  const pins = useRows("vision_items", { ascending: false });
  const active = (goals.data ?? []).filter((g) => !g.completed_on && !g.archived);
  const milestones = (steps.data ?? [])
    .filter((s) => s.due_date && !s.completed_on && active.some((g) => g.id === s.goal_id))
    .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""))
    .slice(0, 3);
  const images = (pins.data ?? []).filter((p) => p.image_path).slice(0, 3);
  return (
    <Frame title="Goals in bloom" action={<Link to="/goals" className={more}>All goals</Link>}>
      {goals.isSuccess && active.length === 0 && <Empty>What are you dreaming of?</Empty>}
      <ul className="grid gap-3">
        {active.slice(0, 4).map((goal) => {
          const percent = goalPercent(goal, (steps.data ?? []).filter((s) => s.goal_id === goal.id));
          return (
            <li key={goal.id}>
              <p className="mb-1 flex justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{goal.title}</span>
                <span>{percent}%</span>
              </p>
              <Progress value={percent} aria-label={`${goal.title} progress`} />
            </li>
          );
        })}
      </ul>
      {milestones.length > 0 && (
        <>
          <h3 className="mt-4 mb-1 font-medium">Upcoming milestones</h3>
          <ul className="text-sm">
            {milestones.map((m) => (
              <li key={m.id} className={m.due_date && m.due_date < today ? "text-destructive" : ""}>
                {m.due_date && prettyDate(m.due_date)} · {m.title}
              </li>
            ))}
          </ul>
        </>
      )}
      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {images.map((pin, i) => (
            <Link key={pin.id} to="/vision" search={{ board: pin.board_id }} className={`paper rounded-sm p-1 ${i % 2 ? "rotate-2" : "-rotate-2"}`}>
              <Photo path={pin.image_path ?? ""} alt={pin.note || "Vision board picture"} className="aspect-square w-full" />
            </Link>
          ))}
        </div>
      )}
    </Frame>
  );
}

function Diary() {
  const today = todayKey();
  const entries = useRows("journal_entries", { order: "entry_date", dateColumn: "entry_date", from: shiftKey(today, -365), ascending: false });
  const wellness = useRows("wellness_logs", { dateColumn: "log_date", from: today, to: today });
  const [writing, setWriting] = useState(false);
  const entry = entries.data?.[0];
  const mood = moodOf(wellness.data?.[0]?.mood ?? entries.data?.find((e) => e.entry_date === today)?.mood ?? null);
  return (
    <Frame title="Journal page" action={<Link to="/diary" className={more}>Open diary</Link>}>
      <p className="mb-2 text-sm text-muted-foreground">Today's mood: {mood?.label ?? "not noted yet"}</p>
      {entry ? (
        <div className="rounded-lg border bg-background p-4">
          <p className="font-script text-lg text-rose-ink">{longDate(entry.entry_date)}</p>
          {entry.title && <p className="font-display break-words">{entry.title}</p>}
          <p className="ruled line-clamp-4 break-words">{entry.body || entry.gratitude}</p>
        </div>
      ) : (
        <Empty>Your first page is waiting.</Empty>
      )}
      <Button className="mt-3 w-full rounded-full" onClick={() => setWriting(true)}>
        <BookOpen /> Write an entry
      </Button>
      <Dialog open={writing} onOpenChange={setWriting}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-xl">
          <DialogTitle className="font-display text-2xl">Dear diary</DialogTitle>
          <DialogDescription className="sr-only">New diary entry</DialogDescription>
          <DiaryForm onDone={() => setWriting(false)} />
        </DialogContent>
      </Dialog>
    </Frame>
  );
}

function CalendarPreview() {
  const today = todayKey();
  const [anchor, setAnchor] = useState(today);
  const [selected, setSelected] = useState<string | null>(null);
  const agenda = useAgenda(shiftKey(anchor, -45), shiftKey(anchor, 45));
  const dated = agenda.items.filter((i) => i.kind === "event" || i.kind === "reminder" || i.kind === "task" || i.kind === "goal");
  const shown = selected
    ? dated.filter((i) => i.date === selected)
    : dated.filter((i) => i.date >= today && !i.done).slice(0, 4);
  return (
    <Frame title="Calendar" action={<Link to="/calendar" className={more}>Full calendar</Link>}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
        <MiniCalendar anchor={anchor} onAnchor={setAnchor} marked={new Set(dated.map((i) => i.date))} selected={selected} onSelect={(d) => setSelected(d === selected ? null : d)} />
        <div>
          <h3 className="mb-2 font-medium">{selected ? longDate(selected) : "Upcoming events and deadlines"}</h3>
          {shown.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
          <ul className="grid gap-2">
            {shown.map((i) => (
              <li key={i.key} className={`rounded-xl px-3 py-2 text-sm ${AGENDA_KINDS[i.kind].tone}`}>
                <span className="font-medium break-words">{i.title}</span>
                <span className="block text-xs">{prettyDate(i.date)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Frame>
  );
}

function Vision() {
  const pins = useRows("vision_items", { ascending: false });
  const picture = pins.data?.find((p) => p.image_path);
  const words = pins.data?.find((p) => !p.image_path);
  return (
    <Frame title="Vision board" action={<Link to="/vision" className={more}>Boards</Link>}>
      {!picture && !words && <Empty>Pin a dream to see it here.</Empty>}
      {picture?.image_path && <Photo path={picture.image_path} alt={picture.note || "Vision board picture"} className="max-h-64 w-full rounded-xl" />}
      {words && <p className={`mt-3 rounded-xl p-4 font-script text-2xl break-words ${toneClass(words.tone)}`}>{words.note}</p>}
    </Frame>
  );
}

function Memory() {
  const days = lastDays(365);
  const memories = useRows("memories", { order: "memory_date", ascending: false, dateColumn: "memory_date", from: days[0] ?? todayKey() });
  const memory = memories.data?.[0];
  return (
    <Frame title="A kept moment" action={<Link to="/memories" className={more}>Memories</Link>}>
      {!memory && <Empty>Keep a memory and it lands here.</Empty>}
      {memory && (
        <Link to="/memories" className="paper tape mx-auto block max-w-xs -rotate-2 rounded-sm p-3">
          {memory.image_path && <Photo path={memory.image_path} alt={memory.title} className="aspect-square w-full" />}
          <p className="mt-2 text-center font-script text-2xl break-words">{memory.title}</p>
          <p className="text-center text-xs text-muted-foreground">{prettyDate(memory.memory_date)}</p>
        </Link>
      )}
    </Frame>
  );
}

export const WIDGETS: Record<string, { title: string; render: () => ReactNode }> = {
  summary: { title: "Daily summary", render: () => <Summary /> },
  schedule: { title: "Today's schedule", render: () => <Schedule /> },
  habits: { title: "Habits", render: () => <Habits /> },
  study: { title: "Study overview", render: () => <Study /> },
  diary: { title: "Diary preview", render: () => <Diary /> },
  goals: { title: "Goals", render: () => <Goals /> },
  vision: { title: "Vision board", render: () => <Vision /> },
  calendar: { title: "Calendar preview", render: () => <CalendarPreview /> },
  memory: { title: "Memory", render: () => <Memory /> },
};

export const DEFAULT_LAYOUT: DashboardWidget[] = (
  [
    ["summary", "full"],
    ["schedule", "large"],
    ["habits", "small"],
    ["study", "medium"],
    ["diary", "medium"],
    ["goals", "large"],
    ["vision", "small"],
    ["calendar", "large"],
    ["memory", "small"],
  ] as const
).map(([id, size]) => ({ id, size, hidden: false }));
