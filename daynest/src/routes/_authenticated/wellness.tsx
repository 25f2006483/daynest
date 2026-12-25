import { createFileRoute } from "@tanstack/react-router";
import { format } from "date-fns";
import { useState, type ReactElement } from "react";
import { Bar, BarChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { axis, tooltip } from "@/components/nest/chart";
import { ActivityForm, CheckInForm } from "@/components/nest/forms/LifeForms";
import { DeleteButton, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { WaterTracker } from "@/components/nest/trackers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SELF_CARE } from "@/lib/nest/constants";
import { useAdd, useRemove, useRows, useSettings, type Row } from "@/lib/nest/data";
import { fromKey, lastDays, prettyDate, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";

export const Route = createFileRoute("/_authenticated/wellness")({
  head: () => pageHead("Wellness", "Hydration, sleep, fitness, self-care, mood and energy."),
  component: Wellness,
});

function ActivityList({ list }: { list: Row<"activities">[] }) {
  const remove = useRemove("activities");
  if (list.length === 0) return <p className="mt-3 text-sm text-muted-foreground">Nothing logged for this day.</p>;
  return (
    <ul className="mt-3">
      {list.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-2 border-b border-dashed last:border-0">
          <span className="min-w-0 break-words">
            {a.name}
            {a.minutes !== null && ` · ${a.minutes} min`}
          </span>
          <DeleteButton what={a.name} onConfirm={() => remove.mutate(a.id)} />
        </li>
      ))}
    </ul>
  );
}

function Wellness() {
  const [date, setDate] = useState(todayKey());
  const days = lastDays(14);
  const { settings } = useSettings();
  const activities = useRows("activities", { dateColumn: "log_date", from: date, to: date });
  const history = useRows("wellness_logs", { order: "log_date", ascending: false, dateColumn: "log_date", from: lastDays(60)[0] ?? date });
  const past = useRows("activities", { dateColumn: "log_date", from: days[0] ?? date });
  const add = useAdd("activities");

  const data = days.map((key) => {
    const log = history.data?.find((l) => l.log_date === key);
    return {
      day: format(fromKey(key), "d MMM"),
      Mood: log?.mood ?? null,
      Energy: log?.energy ?? null,
      Sleep: log?.sleep_hours ?? null,
      Water: log?.water_ml ?? 0,
      Steps: log?.steps ?? 0,
      Workouts: (past.data ?? []).filter((a) => a.log_date === key && a.category === "fitness").reduce((n, a) => n + (a.minutes ?? 0), 0),
    };
  });

  const chart = (label: string, child: ReactElement) => (
    <div className="mt-4 h-44" role="img" aria-label={`${label} over the last fourteen days`}>
      <p className="text-sm font-medium">{label}</p>
      <ResponsiveContainer height="90%">{child}</ResponsiveContainer>
    </div>
  );
  const bar = (key: "Water" | "Sleep" | "Workouts" | "Steps", color: string, goal?: number) => (
    <BarChart data={data}>
      <XAxis dataKey="day" {...axis} />
      {/* The axis always reaches the goal, even before anything is logged. */}
      <YAxis width={40} {...(goal ? { domain: [0, Math.max(goal, ...data.map((d) => d[key] ?? 0))] } : {})} {...axis} />
      <Tooltip {...tooltip} />
      {goal && <ReferenceLine y={goal} stroke="var(--chart-1)" strokeDasharray="4 4" />}
      <Bar dataKey={key} fill={color} radius={[6, 6, 0, 0]} />
    </BarChart>
  );
  const of = (category: string) => (activities.data ?? []).filter((a) => a.category === category);
  const sleeps = (history.data ?? []).filter((l) => l.sleep_hours !== null);

  return (
    <>
      <PageHeader kicker="be soft with yourself" title="Wellness">
        <Input
          type="date"
          aria-label="Day being logged"
          value={date}
          max={todayKey()}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="w-44 bg-card"
        />
      </PageHeader>
      <LoadState queries={[activities, history, past]} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Paper tape title="Mood, energy and sleep">
          <CheckInForm key={date} date={date} />
        </Paper>
        <div className="grid gap-6">
          <Paper title="Hydration">
            <WaterTracker date={date} />
            {chart("Water (ml)", bar("Water", "var(--chart-5)", settings.water_goal_ml))}
          </Paper>
          <Paper title="How you've felt">
            {chart(
              "Mood and energy",
              <LineChart data={data}>
                <XAxis dataKey="day" {...axis} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} width={24} {...axis} />
                <Tooltip {...tooltip} />
                <Line dataKey="Mood" stroke="var(--chart-1)" strokeWidth={2.5} connectNulls />
                <Line dataKey="Energy" stroke="var(--chart-2)" strokeWidth={2.5} connectNulls />
              </LineChart>,
            )}
          </Paper>
        </div>

        <Paper title="Sleep history">
          {chart("Hours slept", bar("Sleep", "var(--chart-4)", settings.sleep_goal))}
          <ul className="mt-3 max-h-48 overflow-y-auto text-sm">
            {sleeps.length === 0 && <li className="text-muted-foreground">No sleep logged yet.</li>}
            {sleeps.map((l) => (
              <li key={l.id}>
                {prettyDate(l.log_date)} · {l.sleep_hours} h{l.bedtime && l.wake_time && ` (${l.bedtime.slice(0, 5)} – ${l.wake_time.slice(0, 5)})`}
              </li>
            ))}
          </ul>
        </Paper>
        <Paper title="Movement">
          <ActivityForm category="fitness" date={date} />
          <ActivityList list={of("fitness")} />
          {chart("Workout minutes", bar("Workouts", "var(--chart-2)"))}
          {chart("Steps", bar("Steps", "var(--chart-3)"))}
        </Paper>
        <Paper title="Self-care" className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            {SELF_CARE.map((name) => (
              <Button
                key={name}
                size="sm"
                variant="secondary"
                disabled={add.isPending || of("selfcare").some((a) => a.name === name)}
                onClick={() => add.mutate({ category: "selfcare", name, log_date: date })}
              >
                + {name}
              </Button>
            ))}
          </div>
          <ActivityForm category="selfcare" date={date} />
          <ActivityList list={of("selfcare")} />
        </Paper>
      </div>
    </>
  );
}
