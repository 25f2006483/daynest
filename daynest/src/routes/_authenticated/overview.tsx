import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type ReactElement } from "react";
import { toast } from "sonner";
import { Bar, BarChart, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { axis, tooltip } from "@/components/nest/chart";
import { Photo } from "@/components/nest/fields";
import { Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useRows, useSaveReflection, useSettings } from "@/lib/nest/data";
import { dayOf, fromKey, longDate, periodDays, prettyDate, shiftPeriod, todayKey, type Period } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import { completionRate, goalPercent } from "@/lib/nest/progress";

export const Route = createFileRoute("/_authenticated/overview")({
  validateSearch: (search: Record<string, unknown>): { view?: Period } =>
    search["view"] === "month" ? { view: "month" } : {},
  head: () => pageHead("Overview", "Your week and month, gathered together."),
  component: Overview,
});

const PIE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const average = (values: (number | null)[]) => {
  const present = values.filter((v): v is number => v !== null);
  return present.length ? Math.round((present.reduce((a, b) => a + b, 0) / present.length) * 10) / 10 : null;
};

function Reflection({ month }: { month: string }) {
  const rows = useRows("reflections", { order: "month", dateColumn: "month", from: month, to: month });
  const save = useSaveReflection();
  const [draft, setDraft] = useState<string | null>(null);
  const body = draft ?? rows.data?.[0]?.body ?? "";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ month, body }, { onSuccess: () => toast.success("Reflection saved.") });
      }}
      className="grid gap-3"
    >
      <Textarea aria-label="Monthly reflection" rows={6} maxLength={5000} className="ruled" placeholder="What bloomed this month? What would you like to carry forward?" value={body} disabled={!rows.isSuccess} onChange={(e) => setDraft(e.target.value)} />
      <Button type="submit" disabled={save.isPending || !rows.isSuccess}>
        Save reflection
      </Button>
    </form>
  );
}

function Overview() {
  const { view = "week" } = Route.useSearch();
  const [anchor, setAnchor] = useState(todayKey());
  const { settings } = useSettings();
  const days = periodDays(view, anchor, settings.week_starts_on);
  const before = periodDays(view, shiftPeriod(view, anchor, -1), settings.week_starts_on);
  const from = days[0] ?? anchor;
  const to = days.at(-1) ?? anchor;
  const both = { from: before[0] ?? from, to };

  // Read this period and the one before, then split them for the comparison.
  const habits = useRows("habits");
  const habitLogs = useRows("habit_logs", { dateColumn: "log_date", ...both });
  const sessions = useRows("study_sessions", { dateColumn: "session_date", ...both });
  const tasks = useRows("study_tasks", { dateColumn: "completed_on", ...both });
  const wellness = useRows("wellness_logs", { order: "log_date", dateColumn: "log_date", ...both });
  const subjects = useRows("subjects");
  const goals = useRows("goals");
  const steps = useRows("goal_steps");
  const topics = useRows("topics", { dateColumn: "completed_on", from, to });
  const entries = useRows("journal_entries", { dateColumn: "entry_date", from, to });
  const memories = useRows("memories", { order: "memory_date", dateColumn: "memory_date", from, to });

  const actual = (sessions.data ?? []).filter((s) => !s.planned);
  const inside = (list: string[], day: string | null) => !!day && list.includes(day);

  const data = days.map((day) => {
    const log = wellness.data?.find((w) => w.log_date === day);
    return {
      key: day,
      day: format(fromKey(day), view === "week" ? "EEE" : "d"),
      Habits: habitLogs.data?.filter((l) => l.log_date === day).length ?? 0,
      Study: actual.filter((s) => s.session_date === day).reduce((n, s) => n + s.minutes, 0),
      Tasks: tasks.data?.filter((t) => t.completed_on === day).length ?? 0,
      Mood: log?.mood ?? null,
      Sleep: log?.sleep_hours ?? null,
      Water: log?.water_ml ?? 0,
    };
  });

  const measure = (list: string[]) => {
    const logs = wellness.data?.filter((w) => list.includes(w.log_date)) ?? [];
    const habitList = (habits.data ?? []).map((h) => ({ ...h, since: dayOf(h.created_at) }));
    return {
      hours: Math.round((actual.filter((s) => list.includes(s.session_date)).reduce((n, s) => n + s.minutes, 0) / 60) * 10) / 10,
      tasks: tasks.data?.filter((t) => inside(list, t.completed_on)).length ?? 0,
      habits: completionRate(habitList, habitLogs.data ?? [], list.filter((d) => d <= todayKey())),
      water: average(logs.map((l) => (l.water_ml > 0 ? l.water_ml : null))),
      sleep: average(logs.map((l) => l.sleep_hours)),
      mood: average(logs.map((l) => l.mood)),
    };
  };
  const now = measure(days);
  const then = measure(before);

  const compare = (current: number | null, previous: number | null, unit: string) => {
    if (current === null || previous === null) return "no earlier data";
    const change = Math.round((current - previous) * 10) / 10;
    return change === 0 ? `same as last ${view}` : `${change > 0 ? "+" : ""}${change}${unit} on last ${view}`;
  };
  const show = (value: number | null, unit = "") => (value === null ? "–" : `${value}${unit}`);

  const stats = [
    { label: "Study hours", value: show(now.hours, " h"), note: compare(now.hours, then.hours, " h"), tone: "bg-tone-sage" },
    { label: "Completed tasks", value: show(now.tasks), note: compare(now.tasks, then.tasks, ""), tone: "bg-tone-butter" },
    { label: "Habit completion", value: show(now.habits, "%"), note: compare(now.habits, then.habits, " pts"), tone: "bg-tone-blush" },
    { label: "Water per logged day", value: show(now.water, " ml"), note: compare(now.water, then.water, " ml"), tone: "bg-tone-sky" },
    { label: "Average sleep", value: show(now.sleep, " h"), note: compare(now.sleep, then.sleep, " h"), tone: "bg-tone-lilac" },
    { label: "Average mood of 5", value: show(now.mood), note: compare(now.mood, then.mood, ""), tone: "bg-tone-blush" },
  ];

  const productive = data
    .map((d) => ({ ...d, score: d.Study / 30 + d.Tasks + d.Habits }))
    .filter((d) => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const distribution = [...(subjects.data ?? []), null]
    .map((s) => ({
      name: s?.name ?? "No subject",
      minutes: actual.filter((x) => days.includes(x.session_date) && x.subject_id === (s?.id ?? null)).reduce((n, x) => n + x.minutes, 0),
    }))
    .filter((d) => d.minutes > 0);

  const achievements = [
    ...(goals.data ?? []).filter((g) => inside(days, g.completed_on)).map((g) => `Goal achieved: ${g.title}`),
    ...(steps.data ?? []).filter((s) => inside(days, s.completed_on)).map((s) => `Milestone reached: ${s.title}`),
    ...(topics.data ?? []).map((t) => `Topic completed: ${t.title}`),
    ...(entries.data?.length ? [`${entries.data.length} diary ${entries.data.length === 1 ? "page" : "pages"} written`] : []),
  ];
  const active = (goals.data ?? []).filter((g) => !g.archived && !g.completed_on);

  const chart = (title: string, child: ReactElement) => (
    <Paper title={title}>
      <div className="h-52" role="img" aria-label={`${title} by day`}>
        <ResponsiveContainer>{child}</ResponsiveContainer>
      </div>
    </Paper>
  );
  const bar = (key: string, color: string) => (
    <BarChart data={data}>
      <XAxis dataKey="day" {...axis} />
      <YAxis width={38} allowDecimals={false} {...axis} />
      <Tooltip {...tooltip} />
      <Bar dataKey={key} fill={color} radius={[5, 5, 0, 0]} />
    </BarChart>
  );
  const line = (key: string, color: string, domain?: [number, number]) => (
    <LineChart data={data}>
      <XAxis dataKey="day" {...axis} />
      <YAxis width={28} {...(domain ? { domain } : {})} {...axis} />
      <Tooltip {...tooltip} />
      <Line dataKey={key} stroke={color} strokeWidth={2.5} connectNulls />
    </LineChart>
  );

  return (
    <>
      <PageHeader kicker={`${prettyDate(from)} – ${prettyDate(to)}`} title={view === "week" ? "Your week" : format(fromKey(anchor), "MMMM yyyy")}>
        <div className="flex flex-wrap gap-2">
          {(["week", "month"] as const).map((option) => (
            <Button key={option} asChild variant={view === option ? "default" : "outline"}>
              <Link to="/overview" search={option === "month" ? { view: "month" } : {}}>
                {option === "week" ? "Weekly" : "Monthly"}
              </Link>
            </Button>
          ))}
          <Button variant="outline" size="icon" aria-label={`Previous ${view}`} onClick={() => setAnchor(shiftPeriod(view, anchor, -1))}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" aria-label={`Next ${view}`} onClick={() => setAnchor(shiftPeriod(view, anchor, 1))}>
            <ChevronRight />
          </Button>
        </div>
      </PageHeader>
      <LoadState queries={[habits, habitLogs, sessions, tasks, wellness, subjects, goals, steps, topics, entries, memories]} />

      <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className={`rounded-2xl p-4 ${stat.tone}`}>
            <dt className="text-sm">{stat.label}</dt>
            <dd className="font-display text-3xl">{stat.value}</dd>
            <dd className="text-xs">{stat.note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        {chart("Study minutes", bar("Study", "var(--chart-2)"))}
        <Paper title="Subjects">
          {distribution.length === 0 ? (
            <Empty>No study time in this period.</Empty>
          ) : (
            <div className="h-52" role="img" aria-label="Study minutes by subject">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={distribution} dataKey="minutes" nameKey="name" innerRadius={40} outerRadius={70}>
                    {distribution.map((d, i) => (
                      <Cell key={d.name} fill={PIE[i % PIE.length] ?? "var(--chart-1)"} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltip} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Paper>
        {chart("Habits kept", bar("Habits", "var(--chart-4)"))}
        {chart("Water (ml)", bar("Water", "var(--chart-5)"))}
        {chart("Sleep (hours)", line("Sleep", "var(--chart-3)"))}
        {chart("Mood", line("Mood", "var(--chart-1)", [1, 5]))}

        <Paper tape title="Most productive days">
          {productive.length === 0 && <Empty>Study, tick a task or keep a habit to see this.</Empty>}
          <ol className="grid gap-2">
            {productive.map((d, i) => (
              <li key={d.key} className="rounded-xl bg-tone-butter p-3">
                <p className="font-display">
                  {i + 1}. {longDate(d.key)}
                </p>
                <p className="text-sm">
                  {d.Study} study min · {d.Tasks} tasks · {d.Habits} habits
                </p>
              </li>
            ))}
          </ol>
        </Paper>
        <Paper title="Goal progress">
          {active.length === 0 && <Empty>No open goals.</Empty>}
          <ul className="grid gap-3">
            {active.map((g) => {
              const percent = goalPercent(g, (steps.data ?? []).filter((s) => s.goal_id === g.id));
              return (
                <li key={g.id}>
                  <p className="mb-1 flex justify-between gap-2 text-sm">
                    <span className="truncate">{g.title}</span>
                    <span>{percent}%</span>
                  </p>
                  <Progress value={percent} aria-label={`${g.title} progress`} />
                </li>
              );
            })}
          </ul>
        </Paper>
        <Paper title={view === "month" ? "This month's achievements" : "This week's achievements"}>
          {achievements.length === 0 && <Empty>Your wins will gather here.</Empty>}
          <ul className="list-disc pl-5">
            {achievements.map((a, i) => (
              <li key={i} className="break-words">
                {a}
              </li>
            ))}
          </ul>
        </Paper>
        <Paper title={`Reflection on ${format(fromKey(anchor), "MMMM")}`}>
          <Reflection key={anchor.slice(0, 7)} month={`${anchor.slice(0, 7)}-01`} />
        </Paper>
      </div>

      {!!memories.data?.length && (
        <Paper title="Moments from this time" className="mt-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {memories.data.map((m) => (
              <Link key={m.id} to="/memories" className="paper -rotate-1 rounded-sm p-2">
                {m.image_path && <Photo path={m.image_path} alt={m.title} className="aspect-square w-full" />}
                <p className="font-script text-xl break-words">{m.title}</p>
              </Link>
            ))}
          </div>
        </Paper>
      )}
    </>
  );
}
