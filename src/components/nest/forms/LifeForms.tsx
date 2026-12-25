/** Goals, habits, activities and the daily wellness check-in. */
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EXERCISES, GOAL_AREAS, HORIZONS, SELF_CARE, type Tone } from "@/lib/nest/constants";
import { useAdd, useEdit, useRows, useSaveWellness, type Row } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { sleepHours } from "@/lib/nest/progress";
import { Field, MoodPicker, selectClass, TonePicker } from "../fields";

export function GoalForm({ goal, onDone }: { goal?: Row<"goals">; onDone?: () => void }) {
  const add = useAdd("goals");
  const edit = useEdit("goals");
  const [title, setTitle] = useState(goal?.title ?? "");
  const [area, setArea] = useState(goal?.area ?? "personal");
  const [horizon, setHorizon] = useState(goal?.horizon ?? "short");
  const [why, setWhy] = useState(goal?.why ?? "");
  const [target, setTarget] = useState(goal?.target_date ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const values = { title: title.trim(), area, horizon, why, target_date: target || null };
    const done = {
      onSuccess: () => {
        if (!goal) {
          setTitle("");
          setWhy("");
          setTarget("");
        }
        toast.success("Goal saved.");
        onDone?.();
      },
    };
    if (goal) edit.mutate({ id: goal.id, patch: values }, done);
    else add.mutate(values, done);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field label="Goal">
        {(id) => <Input id={id} required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Timeframe">
          {(id) => (
            <select id={id} className={selectClass} value={horizon} onChange={(e) => setHorizon(e.target.value)}>
              {HORIZONS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Category">
          {(id) => (
            <select id={id} className={selectClass} value={area} onChange={(e) => setArea(e.target.value)}>
              {GOAL_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Deadline">
          {(id) => <Input id={id} type="date" value={target} onChange={(e) => setTarget(e.target.value)} />}
        </Field>
      </div>
      <Field label="Why it matters">
        {(id) => <Textarea id={id} maxLength={2000} value={why} onChange={(e) => setWhy(e.target.value)} />}
      </Field>
      <Button type="submit" disabled={add.isPending || edit.isPending}>
        {goal ? "Save changes" : "Set this goal"}
      </Button>
    </form>
  );
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function HabitForm({ habit, onDone }: { habit?: Row<"habits">; onDone?: () => void }) {
  const add = useAdd("habits");
  const edit = useEdit("habits");
  const [name, setName] = useState(habit?.name ?? "");
  const [tone, setTone] = useState<Tone>((habit?.tone as Tone) ?? "blush");
  const [frequency, setFrequency] = useState(habit?.frequency ?? "daily");
  const [days, setDays] = useState<number[]>(habit?.days ?? [1, 2, 3, 4, 5]);
  const [times, setTimes] = useState(String(habit?.weekly_target ?? 3));

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    if (frequency === "custom" && days.length === 0) {
      toast.error("Choose at least one day.");
      return;
    }
    const values = {
      name: name.trim(),
      tone,
      frequency,
      days: frequency === "custom" ? days : [0, 1, 2, 3, 4, 5, 6],
      weekly_target: Number(times),
    };
    const done = {
      onSuccess: () => {
        if (!habit) setName("");
        toast.success("Habit saved.");
        onDone?.();
      },
    };
    if (habit) edit.mutate({ id: habit.id, patch: values }, done);
    else add.mutate(values, done);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field label="Habit">
        {(id) => (
          <Input id={id} required maxLength={80} value={name} placeholder="Stretch for ten minutes" onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
      <Field label="How often">
        {(id) => (
          <select id={id} className={selectClass} value={frequency} onChange={(e) => setFrequency(e.target.value)}>
            <option value="daily">Every day</option>
            <option value="weekly">A number of times a week</option>
            <option value="custom">On chosen days</option>
          </select>
        )}
      </Field>
      {frequency === "weekly" && (
        <Field label="Times a week">
          {(id) => <Input id={id} type="number" min={1} max={7} step={1} required value={times} onChange={(e) => setTimes(e.target.value)} />}
        </Field>
      )}
      {frequency === "custom" && (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Days">
          {WEEKDAYS.map((label, day) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant={days.includes(day) ? "default" : "outline"}
              aria-pressed={days.includes(day)}
              onClick={() => setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day])}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      <TonePicker value={tone} onChange={setTone} />
      <Button type="submit" disabled={add.isPending || edit.isPending}>
        {habit ? "Save changes" : "Add habit"}
      </Button>
    </form>
  );
}

export function ActivityForm({
  category,
  date,
  onDone,
}: {
  category: "fitness" | "selfcare";
  date?: string;
  onDone?: () => void;
}) {
  const add = useAdd("activities");
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("");
  const fitness = category === "fitness";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    add.mutate(
      {
        category,
        name: name.trim(),
        minutes: minutes === "" ? null : Math.round(Number(minutes)),
        log_date: date ?? todayKey(),
      },
      {
        onSuccess: () => {
          setName("");
          setMinutes("");
          toast.success("Logged.");
          onDone?.();
        },
      },
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <Field label={fitness ? "Exercise type" : "Self-care activity"}>
          {(id) => (
            <>
              <Input id={id} list={`${id}-ideas`} required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
              <datalist id={`${id}-ideas`}>
                {(fitness ? EXERCISES : SELF_CARE).map((idea) => (
                  <option key={idea} value={idea} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Minutes">
          {(id) => <Input id={id} type="number" min={0} max={1440} step={1} required={fitness} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}
        </Field>
      </div>
      <Button type="submit" variant="secondary" disabled={add.isPending}>
        {fitness ? "Log workout" : "Log self-care"}
      </Button>
    </form>
  );
}

const numberOrNull = (value: string) => (value === "" ? null : Number(value));

function CheckInFields({ date, log, onDone }: { date: string; log: Row<"wellness_logs"> | undefined; onDone?: (() => void) | undefined }) {
  const save = useSaveWellness();
  const [mood, setMood] = useState(log?.mood ?? null);
  const [energy, setEnergy] = useState(log?.energy?.toString() ?? "");
  const [bedtime, setBedtime] = useState(log?.bedtime?.slice(0, 5) ?? "");
  const [wake, setWake] = useState(log?.wake_time?.slice(0, 5) ?? "");
  const [sleep, setSleep] = useState(log?.sleep_hours?.toString() ?? "");
  const [steps, setSteps] = useState(log?.steps?.toString() ?? "");
  const [note, setNote] = useState(log?.note ?? "");
  const worked = sleepHours(bedtime, wake);

  function submit(event: FormEvent) {
    event.preventDefault();
    const stepValue = numberOrNull(steps);
    save.mutate(
      {
        date,
        patch: {
          mood,
          energy: numberOrNull(energy),
          bedtime: bedtime || null,
          wake_time: wake || null,
          sleep_hours: worked ?? numberOrNull(sleep),
          steps: stepValue === null ? null : Math.round(stepValue),
          note,
        },
      },
      {
        onSuccess: () => {
          toast.success("Check-in saved.");
          onDone?.();
        },
      },
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <MoodPicker value={mood} onChange={setMood} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Energy (1–5)">
          {(id) => <Input id={id} type="number" min={1} max={5} step={1} value={energy} onChange={(e) => setEnergy(e.target.value)} />}
        </Field>
        <Field label="Steps">
          {(id) => <Input id={id} type="number" min={0} max={200000} step={1} value={steps} onChange={(e) => setSteps(e.target.value)} />}
        </Field>
        <Field label="Bedtime">
          {(id) => <Input id={id} type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />}
        </Field>
        <Field label="Wake-up time">
          {(id) => <Input id={id} type="time" value={wake} onChange={(e) => setWake(e.target.value)} />}
        </Field>
      </div>
      {worked === null ? (
        <Field label="Or total sleep (hours)">
          {(id) => <Input id={id} type="number" min={0} max={24} step={0.1} value={sleep} onChange={(e) => setSleep(e.target.value)} />}
        </Field>
      ) : (
        <p className="text-sm">That's {worked} hours of sleep.</p>
      )}
      <Field label="Gentle note">
        {(id) => <Textarea id={id} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <Button type="submit" disabled={save.isPending}>
        Save check-in
      </Button>
    </form>
  );
}

export function CheckInForm({ date, onDone }: { date: string; onDone?: () => void }) {
  const day = useRows("wellness_logs", { dateColumn: "log_date", from: date, to: date });
  if (!day.isSuccess) return <p className="font-script text-xl">Turning the pages…</p>;
  return <CheckInFields key={date} date={date} log={day.data[0]} onDone={onDone} />;
}
