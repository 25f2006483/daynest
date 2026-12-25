import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Field, selectClass } from "@/components/nest/fields";
import { HabitForm } from "@/components/nest/forms/LifeForms";
import { DeleteButton, Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { HabitTick, RoutineSteps } from "@/components/nest/trackers";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { TIMES_OF_DAY, toneClass } from "@/lib/nest/constants";
import { useAdd, useRemove, useRows, useSettings, type Row } from "@/lib/nest/data";
import { dayOf, fromKey, lastDays, shiftKey, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import { completionRate, habitStreak, isScheduled } from "@/lib/nest/progress";

export const Route = createFileRoute("/_authenticated/habits")({
  head: () => pageHead("Habits and routines", "Habits, streaks, statistics and routines."),
  component: Habits,
});

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const describe = (habit: Row<"habits">) =>
  habit.frequency === "weekly"
    ? `${habit.weekly_target} times a week`
    : habit.frequency === "custom"
      ? [...habit.days].sort().map((d) => DAY_NAMES[d]).join(", ")
      : "Every day";

function RoutineCard({ routine, steps, logs }: { routine: Row<"routines">; steps: Row<"routine_steps">[]; logs: Row<"routine_step_logs">[] }) {
  const addStep = useAdd("routine_steps");
  const removeStep = useRemove("routine_steps");
  const removeRoutine = useRemove("routines");
  const [title, setTitle] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim()) addStep.mutate({ routine_id: routine.id, title: title.trim() }, { onSuccess: () => setTitle("") });
  }

  return (
    <Paper>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-script text-xl text-rose-ink">{routine.time_of_day}</p>
          <h3 className="text-lg break-words">{routine.name}</h3>
        </div>
        <DeleteButton what={`the routine ${routine.name}`} onConfirm={() => removeRoutine.mutate(routine.id)} />
      </div>
      <RoutineSteps steps={steps} logs={logs} date={todayKey()} />
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <Input aria-label={`New step for ${routine.name}`} placeholder="Add a step" maxLength={120} required value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" variant="secondary" disabled={addStep.isPending}>
          Add
        </Button>
      </form>
      {steps.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">Remove steps</summary>
          {steps.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate">{s.title}</span>
              <DeleteButton what={`the step ${s.title}`} onConfirm={() => removeStep.mutate(s.id)} />
            </div>
          ))}
        </details>
      )}
    </Paper>
  );
}

function Habits() {
  const today = todayKey();
  const week = lastDays(7);
  const month = lastDays(30);
  const { settings } = useSettings();
  const habits = useRows("habits");
  const logs = useRows("habit_logs", { order: "log_date", dateColumn: "log_date", from: shiftKey(today, -400) });
  const routines = useRows("routines");
  const steps = useRows("routine_steps");
  const stepLogs = useRows("routine_step_logs", { dateColumn: "log_date", from: today, to: today });
  const removeHabit = useRemove("habits");
  const addRoutine = useAdd("routines");
  const [name, setName] = useState("");
  const [time, setTime] = useState<string>("morning");
  const [editing, setEditing] = useState<Row<"habits"> | null>(null);

  const rules = (list: Row<"habits">[]) => list.map((h) => ({ ...h, since: dayOf(h.created_at) }));
  const overall = completionRate(rules(habits.data ?? []), logs.data ?? [], month);
  const order = (time: string) => TIMES_OF_DAY.findIndex((t) => t === time);

  return (
    <>
      <PageHeader kicker="small things, often" title="Habits and routines">
        {overall !== null && (
          <p className="rounded-full bg-tone-sage px-4 py-2 text-sm">{overall}% kept over 30 days</p>
        )}
      </PageHeader>
      <LoadState queries={[habits, logs, routines, steps, stepLogs]} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Paper tape title="This week">
          {habits.isSuccess && habits.data.length === 0 && <Empty>Plant your first habit.</Empty>}
          <ul className="grid gap-4">
            {habits.data?.map((habit) => {
              const mine = (logs.data ?? []).filter((l) => l.habit_id === habit.id);
              const streak = habitStreak(habit, mine.map((l) => l.log_date), today, settings.week_starts_on);
              const rate = completionRate(rules([habit]), mine, month);
              return (
                <li key={habit.id} className="border-b border-dashed pb-4 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className={`size-4 shrink-0 rounded-full border ${toneClass(habit.tone)}`} />
                    <span className="min-w-0 flex-1 font-medium break-words">{habit.name}</span>
                    <Button variant="ghost" size="icon" aria-label={`Edit ${habit.name}`} onClick={() => setEditing(habit)}>
                      <Pencil className="text-muted-foreground" />
                    </Button>
                    <DeleteButton what={`the habit ${habit.name}`} onConfirm={() => removeHabit.mutate(habit.id)} />
                  </div>
                  <p className="mb-2 text-xs text-muted-foreground">
                    {describe(habit)} · {streak} {habit.frequency === "weekly" ? "week" : "day"} streak
                    {rate !== null && ` · ${rate}% in 30 days`} · kept {mine.length} times
                  </p>
                  <div className="grid max-w-md grid-cols-7 justify-items-center gap-1">
                    {week.map((day) => (
                      <div key={day} className={`grid justify-items-center gap-1 text-xs text-muted-foreground ${isScheduled(habit, day) ? "" : "opacity-40"}`}>
                        {format(fromKey(day), "EEEEE")}
                        <HabitTick habit={habit} date={day} logs={mine} />
                      </div>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </Paper>

        <div className="grid content-start gap-6">
          <Paper title="Plant a habit">
            <HabitForm />
          </Paper>
          <Paper title="Create a routine">
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) addRoutine.mutate({ name: name.trim(), time_of_day: time }, { onSuccess: () => setName("") });
              }}
            >
              <Field label="Routine name">
                {(id) => <Input id={id} required maxLength={80} placeholder="Slow Sunday reset" value={name} onChange={(e) => setName(e.target.value)} />}
              </Field>
              <Field label="Time of day">
                {(id) => (
                  <select id={id} className={selectClass} value={time} onChange={(e) => setTime(e.target.value)}>
                    {TIMES_OF_DAY.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Button type="submit" variant="secondary" disabled={addRoutine.isPending}>
                Add routine
              </Button>
            </form>
          </Paper>
        </div>
      </div>

      {!!routines.data?.length && (
        <section className="mt-10">
          <h2 className="mb-4 text-3xl">Routines, ticked off today</h2>
          <div className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...routines.data]
              .sort((a, b) => order(a.time_of_day) - order(b.time_of_day))
              .map((routine) => (
                <RoutineCard
                  key={routine.id}
                  routine={routine}
                  steps={(steps.data ?? []).filter((s) => s.routine_id === routine.id)}
                  logs={stepLogs.data ?? []}
                />
              ))}
          </div>
        </section>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto">
          <DialogTitle className="font-display text-2xl">Edit habit</DialogTitle>
          <DialogDescription className="sr-only">Habit details</DialogDescription>
          {editing && <HabitForm habit={editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
