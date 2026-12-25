/** Small daily controls used on Home and in their own sections. */
import { Check, Droplet, Minus } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { toneClass } from "@/lib/nest/constants";
import { useRows, useSaveWellness, useSettings, useToggleTick, type Row } from "@/lib/nest/data";

export function TickButton({
  checked,
  label,
  onClick,
  tone = "bg-card",
  disabled,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
  tone?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-9 shrink-0 place-items-center rounded-full border border-input transition hover:scale-105 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground ${tone}`}
    >
      {checked && <Check className="size-4" />}
    </button>
  );
}

export function WaterTracker({ date }: { date: string }) {
  const logs = useRows("wellness_logs", { dateColumn: "log_date", from: date, to: date });
  const save = useSaveWellness();
  const { settings } = useSettings();
  const [custom, setCustom] = useState("");
  const water = logs.data?.[0]?.water_ml ?? 0;
  const goal = settings.water_goal_ml;
  const busy = save.isPending || !logs.isSuccess;
  const set = (value: number) =>
    save.mutate({ date, patch: { water_ml: Math.min(20000, Math.max(0, Math.round(value))) } });

  function addCustom(event: FormEvent) {
    event.preventDefault();
    set(water + Number(custom));
    setCustom("");
  }

  return (
    <div className="min-w-0">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-medium">
        <Droplet className="size-4 text-chart-5" /> {water} of {goal} ml
      </p>
      <Progress value={Math.min(100, (water / goal) * 100)} aria-label="Water today" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => set(water + 250)}>
          +250 ml
        </Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => set(water + 500)}>
          +500 ml
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Take away 250 ml"
          disabled={busy || water === 0}
          onClick={() => set(water - 250)}
        >
          <Minus />
        </Button>
      </div>
      <form onSubmit={addCustom} className="mt-2 flex gap-2">
        <Input
          type="number"
          min={1}
          max={5000}
          required
          aria-label="Custom amount of water in ml"
          placeholder="Custom ml"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          className="w-32"
        />
        <Button type="submit" size="sm" variant="outline" disabled={busy}>
          Add
        </Button>
      </form>
    </div>
  );
}

export function HabitTick({
  habit,
  date,
  logs,
}: {
  habit: Row<"habits">;
  date: string;
  logs: Row<"habit_logs">[];
}) {
  const toggle = useToggleTick();
  const log = logs.find((l) => l.habit_id === habit.id && l.log_date === date);
  return (
    <TickButton
      checked={!!log}
      label={`${habit.name} on ${date}`}
      tone={toneClass(habit.tone)}
      disabled={toggle.isPending}
      onClick={() => toggle.mutate({ kind: "habit", itemId: habit.id, date, logId: log?.id })}
    />
  );
}

export function RoutineSteps({
  steps,
  logs,
  date,
}: {
  steps: Row<"routine_steps">[];
  logs: Row<"routine_step_logs">[];
  date: string;
}) {
  const toggle = useToggleTick();
  return (
    <ul className="grid gap-2">
      {steps.map((step) => {
        const log = logs.find((l) => l.step_id === step.id && l.log_date === date);
        return (
          <li key={step.id} className="flex items-center gap-3">
            <TickButton
              checked={!!log}
              label={step.title}
              disabled={toggle.isPending}
              onClick={() => toggle.mutate({ kind: "step", itemId: step.id, date, logId: log?.id })}
            />
            <span className={`min-w-0 break-words ${log ? "text-muted-foreground line-through" : ""}`}>
              {step.title}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
