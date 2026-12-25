import {
  BookOpen,
  CalendarPlus,
  Droplet,
  GraduationCap,
  HeartPulse,
  ListChecks,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAdd, useRows, useSaveWellness } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { MoodPicker } from "./fields";
import { DiaryForm } from "./forms/DiaryForm";
import { CheckInForm } from "./forms/LifeForms";
import { EventForm, SessionForm, TaskForm } from "./forms/PlanForms";
import { HabitTick, WaterTracker } from "./trackers";

type Kind = "diary" | "session" | "task" | "water" | "habit" | "wellness" | "event";

const CHOICES: { kind: Kind; label: string; icon: LucideIcon; tone: string }[] = [
  { kind: "diary", label: "Diary entry", icon: BookOpen, tone: "bg-tone-lilac" },
  { kind: "session", label: "Study session", icon: GraduationCap, tone: "bg-tone-sage" },
  { kind: "task", label: "Task", icon: ListChecks, tone: "bg-tone-butter" },
  { kind: "water", label: "Water", icon: Droplet, tone: "bg-tone-sky" },
  { kind: "habit", label: "Habit done", icon: Sprout, tone: "bg-tone-sage" },
  { kind: "wellness", label: "Wellness log", icon: HeartPulse, tone: "bg-tone-blush" },
  { kind: "event", label: "Calendar event", icon: CalendarPlus, tone: "bg-tone-blush" },
];

/** One line is enough; "All the details" opens the full form. */
function QuickLine({ kind, onDone }: { kind: "task" | "event" | "session"; onDone: () => void }) {
  const task = useAdd("study_tasks");
  const event = useAdd("events");
  const session = useAdd("study_sessions");
  const [value, setValue] = useState("");
  const today = todayKey();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    const done = {
      onSuccess: () => {
        toast.success("Added for today.");
        onDone();
      },
    };
    if (kind === "task") task.mutate({ title: value.trim(), due_date: today }, done);
    if (kind === "event") event.mutate({ title: value.trim(), event_date: today }, done);
    if (kind === "session") session.mutate({ minutes: Math.round(Number(value)), session_date: today }, done);
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        autoFocus
        required
        aria-label={kind === "session" ? "Minutes studied today" : "Title"}
        placeholder={kind === "session" ? "Minutes studied today" : kind === "task" ? "A task due today" : "An event today"}
        {...(kind === "session" ? { type: "number", min: 1, max: 1440, step: 1 } : { maxLength: 160 })}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <Button type="submit" disabled={task.isPending || event.isPending || session.isPending}>
        Add
      </Button>
    </form>
  );
}

function HabitChecks() {
  const today = todayKey();
  const habits = useRows("habits");
  const logs = useRows("habit_logs", { dateColumn: "log_date", from: today, to: today });
  if (habits.data?.length === 0) return <p>You haven't added a habit yet. Plant one under Wellness.</p>;
  return (
    <ul className="grid gap-2">
      {habits.data?.map((habit) => (
        <li key={habit.id} className="flex items-center gap-3">
          <HabitTick habit={habit} date={today} logs={logs.data ?? []} />
          <span className="min-w-0 break-words">{habit.name}</span>
        </li>
      ))}
    </ul>
  );
}

function QuickMood({ onDone }: { onDone: () => void }) {
  const save = useSaveWellness();
  return (
    <MoodPicker
      label="How are you right now?"
      value={null}
      onChange={(mood) =>
        save.mutate(
          { date: todayKey(), patch: { mood } },
          {
            onSuccess: () => {
              toast.success("Mood noted.");
              onDone();
            },
          },
        )
      }
    />
  );
}

export function QuickAdd({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [detailed, setDetailed] = useState(false);
  const change = (next: boolean) => {
    if (!next) {
      setKind(null);
      setDetailed(false);
    }
    onOpenChange(next);
  };
  const close = () => change(false);
  const hasDepth = kind === "task" || kind === "event" || kind === "session" || kind === "wellness";

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {kind ? CHOICES.find((c) => c.kind === kind)?.label : "Quick add"}
          </DialogTitle>
          <DialogDescription>
            {kind ? "Saved straight into your daynest." : "What would you like to tuck in?"}
          </DialogDescription>
        </DialogHeader>
        {!kind && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CHOICES.map(({ kind: value, label, icon: Icon, tone }) => (
              <button
                key={value}
                type="button"
                onClick={() => setKind(value)}
                className={`grid justify-items-center gap-2 rounded-2xl border p-4 text-sm font-medium transition hover:-rotate-1 hover:scale-105 ${tone}`}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
        )}
        {kind === "diary" && <DiaryForm onDone={close} />}
        {kind === "water" && <WaterTracker date={todayKey()} />}
        {kind === "habit" && <HabitChecks />}
        {!detailed && (kind === "task" || kind === "event" || kind === "session") && (
          <QuickLine kind={kind} onDone={close} />
        )}
        {!detailed && kind === "wellness" && <QuickMood onDone={close} />}
        {detailed && kind === "task" && <TaskForm onDone={close} />}
        {detailed && kind === "event" && <EventForm onDone={close} />}
        {detailed && kind === "session" && <SessionForm onDone={close} />}
        {detailed && kind === "wellness" && <CheckInForm date={todayKey()} onDone={close} />}
        {hasDepth && (
          <Button variant="outline" onClick={() => setDetailed(!detailed)}>
            {detailed ? "Keep it quick" : "All the details"}
          </Button>
        )}
        {kind && (
          <Button
            variant="ghost"
            onClick={() => {
              setKind(null);
              setDetailed(false);
            }}
          >
            Choose something else
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
