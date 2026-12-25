/**
 * Stopwatch and Pomodoro. A running timer is remembered in this browser so a refresh
 * doesn't lose it; finished time is saved to the account as a study session.
 */
import { Pause, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdd, useRows, useUser } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { selectClass } from "./fields";

interface TimerState {
  mode: "stopwatch" | "pomodoro";
  phase: "focus" | "break";
  startedAt: number | null;
  banked: number;
  focus: number;
  rest: number;
  subject: string;
}

const IDLE: TimerState = { mode: "pomodoro", phase: "focus", startedAt: null, banked: 0, focus: 25, rest: 5, subject: "" };

const clock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${total >= 3600 ? `${Math.floor(total / 3600)}:` : ""}${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
};

export function StudyTimer() {
  const userId = useUser()?.id ?? "";
  const storeKey = `daynest-timer-${userId}`;
  const [timer, setTimer] = useState<TimerState>(() => {
    try {
      return { ...IDLE, ...(JSON.parse(localStorage.getItem(storeKey) ?? "{}") as Partial<TimerState>) };
    } catch {
      return IDLE;
    }
  });
  const [now, setNow] = useState(() => Date.now());
  const subjects = useRows("subjects");
  const add = useAdd("study_sessions");
  const finishing = useRef(false);

  const elapsed = timer.banked + (timer.startedAt ? now - timer.startedAt : 0);
  const length = (timer.phase === "focus" ? timer.focus : timer.rest) * 60_000;
  const running = timer.startedAt !== null;

  useEffect(() => localStorage.setItem(storeKey, JSON.stringify(timer)), [timer, storeKey]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  async function save(ms: number) {
    const minutes = Math.min(1440, Math.round(ms / 60_000));
    if (minutes < 1) {
      toast("Under a minute, so nothing was saved.");
      return;
    }
    await add.mutateAsync({
      minutes,
      session_date: todayKey(),
      subject_id: subjects.data?.some((s) => s.id === timer.subject) ? timer.subject : null,
      note: timer.mode === "pomodoro" ? "Pomodoro" : "Timed session",
    });
    toast.success(`${minutes} minutes saved.`);
  }

  // A Pomodoro round ends by itself: save the focus time once, then offer the break.
  useEffect(() => {
    if (timer.mode !== "pomodoro" || !running || elapsed < length || finishing.current) return;
    finishing.current = true;
    const next = { ...timer, startedAt: null, banked: 0, phase: timer.phase === "focus" ? ("break" as const) : ("focus" as const) };
    setTimer(next);
    const work = timer.phase === "focus" ? save(length) : Promise.resolve();
    if (timer.phase === "break") toast("Break over. Ready when you are.");
    void work.catch(() => setTimer({ ...timer, startedAt: null, banked: length })).finally(() => {
      finishing.current = false;
    });
  });

  const start = () => {
    setNow(Date.now());
    setTimer({ ...timer, startedAt: Date.now() });
  };
  const pause = () => setTimer({ ...timer, startedAt: null, banked: elapsed });
  const stop = () => {
    const kept = { ...timer, startedAt: null, banked: elapsed };
    setTimer({ ...timer, startedAt: null, banked: 0, phase: "focus" });
    if (timer.phase === "focus") void save(elapsed).catch(() => setTimer(kept));
  };
  const idle = !running && timer.banked === 0;

  return (
    <div className="grid justify-items-center gap-4 text-center">
      <div className="flex gap-2" role="group" aria-label="Timer type">
        {(["pomodoro", "stopwatch"] as const).map((mode) => (
          <Button
            key={mode}
            size="sm"
            variant={timer.mode === mode ? "default" : "outline"}
            aria-pressed={timer.mode === mode}
            disabled={!idle}
            onClick={() => setTimer({ ...timer, mode, phase: "focus" })}
            className="capitalize"
          >
            {mode === "pomodoro" ? "Pomodoro" : "Study timer"}
          </Button>
        ))}
      </div>
      <p role="timer" className="font-display text-6xl tabular-nums">
        {timer.mode === "pomodoro" ? clock(length - elapsed) : clock(elapsed)}
      </p>
      {timer.mode === "pomodoro" && (
        <div className="flex items-center gap-2 text-sm">
          <span className="font-script text-xl">{timer.phase === "focus" ? "Focus" : "Break"}</span>
          {(["focus", "rest"] as const).map((key) => (
            <label key={key} className="flex items-center gap-1">
              {key === "focus" ? "focus" : "break"}
              <Input
                type="number"
                min={1}
                max={120}
                disabled={!idle}
                value={timer[key]}
                onChange={(e) => setTimer({ ...timer, [key]: Math.min(120, Math.max(1, Math.round(Number(e.target.value) || 1))) })}
                className="h-8 w-16"
              />
            </label>
          ))}
        </div>
      )}
      <select aria-label="Timer subject" className={`${selectClass} max-w-xs`} value={timer.subject} onChange={(e) => setTimer({ ...timer, subject: e.target.value })}>
        <option value="">No subject</option>
        {subjects.data?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        {running ? (
          <Button onClick={pause}>
            <Pause /> Pause
          </Button>
        ) : (
          <Button onClick={start} disabled={add.isPending}>
            <Play /> {timer.banked ? "Resume" : "Start"}
          </Button>
        )}
        <Button variant="outline" onClick={stop} disabled={idle || add.isPending}>
          <Square /> Stop and save
        </Button>
      </div>
    </div>
  );
}
