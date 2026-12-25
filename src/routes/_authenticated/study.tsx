import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { useState } from "react";
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { axis, tooltip } from "@/components/nest/chart";
import { selectClass, TonePicker } from "@/components/nest/fields";
import { SessionForm, TaskForm } from "@/components/nest/forms/PlanForms";
import { ItemActions, ItemTick } from "@/components/nest/ItemActions";
import { Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { StudyTimer } from "@/components/nest/StudyTimer";
import { SubjectCard } from "@/components/nest/SubjectCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import type { AgendaItem } from "@/lib/nest/agenda";
import { toneClass, type Tone } from "@/lib/nest/constants";
import { useAdd, useRows, useSettings, type Row } from "@/lib/nest/data";
import { fromKey, lastDays, periodDays, prettyDate, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";

export const Route = createFileRoute("/_authenticated/study")({
  head: () => pageHead("Study planner", "Subjects, topics, deadlines, timers and targets."),
  component: Study,
});

const PIE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function Study() {
  const today = todayKey();
  const { settings } = useSettings();
  const week = periodDays("week", today, settings.week_starts_on);
  const month = lastDays(30);
  const subjects = useRows("subjects");
  const topics = useRows("topics");
  const tasks = useRows("study_tasks", { order: "due_date" });
  const sessions = useRows("study_sessions", { order: "session_date", ascending: false, dateColumn: "session_date", from: lastDays(120)[0] ?? today });
  const addSubject = useAdd("subjects");
  const [name, setName] = useState("");
  const [tone, setTone] = useState<Tone>("sage");
  const [filter, setFilter] = useState("");

  const all = sessions.data ?? [];
  const actual = all.filter((s) => !s.planned);
  const plans = all.filter((s) => s.planned);
  const sum = (list: Row<"study_sessions">[]) => list.reduce((n, s) => n + s.minutes, 0);
  const subjectOf = (id: string | null) => subjects.data?.find((s) => s.id === id);
  const inWeek = (s: Row<"study_sessions">) => week.includes(s.session_date);

  const chart = week.map((day) => ({
    day: format(fromKey(day), "EEE"),
    Planned: sum(plans.filter((s) => s.session_date === day)),
    Actual: sum(actual.filter((s) => s.session_date === day)),
  }));
  const distribution = [...(subjects.data ?? []), null]
    .map((subject) => ({
      name: subject?.name ?? "No subject",
      minutes: sum(actual.filter((s) => s.session_date >= (month[0] ?? today) && s.subject_id === (subject?.id ?? null))),
    }))
    .filter((d) => d.minutes > 0);

  const shown = (tasks.data ?? []).filter((t) => !filter || t.subject_id === filter);
  const open = shown.filter((t) => !t.completed_on);
  const done = shown.filter((t) => t.completed_on);

  const taskItem = (task: Row<"study_tasks">): AgendaItem => ({
    key: task.id,
    date: task.due_date ?? "",
    time: "",
    kind: "task",
    title: task.title,
    detail: "",
    done: !!task.completed_on,
    record: { table: "study_tasks", row: task },
  });

  const taskRow = (task: Row<"study_tasks">) => {
    const subject = subjectOf(task.subject_id);
    return (
      <li key={task.id} className="flex items-center gap-3 border-b border-dashed py-2 last:border-0">
        <ItemTick item={taskItem(task)} />
        <div className="min-w-0 flex-1">
          <p className={`break-words ${task.completed_on ? "text-muted-foreground line-through" : "font-medium"}`}>{task.title}</p>
          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {subject && <span className={`rounded-full px-2 text-foreground ${toneClass(subject.tone)}`}>{subject.name}</span>}
            {task.due_date && (
              <span className={!task.completed_on && task.due_date < today ? "text-destructive" : ""}>Due {prettyDate(task.due_date)}</span>
            )}
          </p>
        </div>
        <ItemActions item={taskItem(task)} />
      </li>
    );
  };

  const target = (label: string, value: number, goal: number) => (
    <div>
      <p className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span>
          {value} of {goal} min
        </span>
      </p>
      <Progress value={goal ? Math.min(100, (value / goal) * 100) : 0} aria-label={label} />
    </div>
  );

  return (
    <>
      <PageHeader kicker="one chapter at a time" title="Study planner" />
      <LoadState queries={[subjects, topics, tasks, sessions]} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Paper tape title="Focus time">
          <StudyTimer />
        </Paper>
        <Paper title="Targets">
          <div className="mb-4 grid gap-3">
            {target("Today", sum(actual.filter((s) => s.session_date === today)), settings.study_goal_minutes)}
            {target("This week", sum(actual.filter(inWeek)), settings.study_week_goal_minutes)}
          </div>
          <div className="h-52" role="img" aria-label="Planned against actual study minutes this week">
            <ResponsiveContainer>
              <BarChart data={chart}>
                <XAxis dataKey="day" {...axis} />
                <YAxis width={34} allowDecimals={false} {...axis} />
                <Tooltip {...tooltip} />
                <Legend />
                <Bar dataKey="Planned" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Actual" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Paper>
      </div>

      <section className="mt-8">
        <h2 className="mb-4 text-3xl">Subjects</h2>
        <form
          className="mb-5 flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) addSubject.mutate({ name: name.trim(), tone }, { onSuccess: () => setName("") });
          }}
        >
          <Input aria-label="Subject name" placeholder="Biology, design history…" maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-card sm:w-64" />
          <TonePicker value={tone} onChange={setTone} />
          <Button type="submit" disabled={addSubject.isPending}>
            Add subject
          </Button>
        </form>
        {subjects.isSuccess && subjects.data.length === 0 && <Empty>Add your first subject to track its chapters.</Empty>}
        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
          {subjects.data?.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              topics={(topics.data ?? []).filter((t) => t.subject_id === subject.id)}
              planned={sum(plans.filter((s) => s.subject_id === subject.id && inWeek(s)))}
              actual={sum(actual.filter((s) => s.subject_id === subject.id && inWeek(s)))}
            />
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Paper title="Assignments and deadlines">
          <TaskForm />
          {!!subjects.data?.length && (
            <select aria-label="Show subject" className={`${selectClass} mt-5`} value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.data.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <ul className="mt-4">{open.map(taskRow)}</ul>
          {tasks.isSuccess && open.length === 0 && <Empty>No open tasks. Lovely.</Empty>}
          {done.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-muted-foreground">Finished ({done.length})</summary>
              <ul>{done.map(taskRow)}</ul>
            </details>
          )}
        </Paper>

        <div className="grid content-start gap-6">
          <Paper title="Add or plan a session">
            <SessionForm />
          </Paper>
          <Paper title="Where your time went">
            {distribution.length === 0 ? (
              <Empty>Log study time to see it by subject.</Empty>
            ) : (
              <div className="h-56" role="img" aria-label="Study minutes by subject, last thirty days">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={distribution} dataKey="minutes" nameKey="name" innerRadius={45} outerRadius={75}>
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
          <Paper title="Session history">
            {sessions.isSuccess && all.length === 0 && <Empty>No sessions yet.</Empty>}
            <ul className="max-h-96 overflow-y-auto">
              {all.map((s) => (
                <li key={s.id} className="flex items-center gap-2 border-b border-dashed py-1 text-sm last:border-0">
                  {s.planned && (
                    <ItemTick item={{ key: s.id, date: s.session_date, time: "", kind: "study", title: "planned session", detail: "", done: s.completed, record: { table: "study_sessions", row: s } }} />
                  )}
                  <span className="min-w-0 flex-1 break-words">
                    {prettyDate(s.session_date)} · {s.minutes} min{s.planned ? " planned" : ""}
                    {subjectOf(s.subject_id) && ` · ${subjectOf(s.subject_id)?.name}`}
                    {s.note && ` · ${s.note}`}
                  </span>
                  <ItemActions item={{ key: s.id, date: s.session_date, time: "", kind: "study", title: "session", detail: "", done: true, record: { table: "study_sessions", row: s } }} />
                </li>
              ))}
            </ul>
          </Paper>
        </div>
      </div>
    </>
  );
}
