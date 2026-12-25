/** Events, assignments and study sessions: used by their sections, Home, calendar and quick-add. */
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdd, useEdit, useRows, type Row } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { Field, selectClass } from "../fields";

function SubjectSelect({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const subjects = useRows("subjects");
  return (
    <select id={id} className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">No subject</option>
      {subjects.data?.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}

export function TaskForm({ task, onDone }: { task?: Row<"study_tasks">; onDone?: () => void }) {
  const add = useAdd("study_tasks");
  const edit = useEdit("study_tasks");
  const [title, setTitle] = useState(task?.title ?? "");
  const [due, setDue] = useState(task?.due_date ?? "");
  const [subject, setSubject] = useState(task?.subject_id ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const values = { title: title.trim(), due_date: due || null, subject_id: subject || null };
    const done = {
      onSuccess: () => {
        if (!task) setTitle("");
        toast.success("Task saved.");
        onDone?.();
      },
    };
    if (task) edit.mutate({ id: task.id, patch: values }, done);
    else add.mutate(values, done);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field label="Assignment or task">
        {(id) => (
          <Input id={id} required maxLength={200} value={title} placeholder="Read chapter four" onChange={(e) => setTitle(e.target.value)} />
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Deadline">
          {(id) => <Input id={id} type="date" value={due} onChange={(e) => setDue(e.target.value)} />}
        </Field>
        <Field label="Subject">{(id) => <SubjectSelect id={id} value={subject} onChange={setSubject} />}</Field>
      </div>
      <Button type="submit" disabled={add.isPending || edit.isPending}>
        {task ? "Save changes" : "Add task"}
      </Button>
    </form>
  );
}

export function EventForm({
  event: existing,
  date,
  onDone,
}: {
  event?: Row<"events">;
  date?: string;
  onDone?: () => void;
}) {
  const add = useAdd("events");
  const edit = useEdit("events");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [kind, setKind] = useState(existing?.kind ?? "event");
  const [day, setDay] = useState(existing?.event_date ?? date ?? todayKey());
  const [time, setTime] = useState(existing?.start_time?.slice(0, 5) ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const values = { title: title.trim(), kind, event_date: day, start_time: time || null, notes };
    const done = {
      onSuccess: () => {
        if (!existing) {
          setTitle("");
          setTime("");
          setNotes("");
        }
        toast.success("On the calendar.");
        onDone?.();
      },
    };
    if (existing) edit.mutate({ id: existing.id, patch: values }, done);
    else add.mutate(values, done);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <Field label="Title">
          {(id) => <Input id={id} required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label="Type">
          {(id) => (
            <select id={id} className={selectClass} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="event">Event</option>
              <option value="reminder">Reminder</option>
            </select>
          )}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day">
          {(id) => <Input id={id} type="date" required value={day} onChange={(e) => setDay(e.target.value)} />}
        </Field>
        <Field label="Time (optional)">
          {(id) => <Input id={id} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}
        </Field>
      </div>
      <Field label="Notes">
        {(id) => <Input id={id} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />}
      </Field>
      <Button type="submit" disabled={add.isPending || edit.isPending}>
        {existing ? "Save changes" : "Add to calendar"}
      </Button>
    </form>
  );
}

export function SessionForm({ session, onDone }: { session?: Row<"study_sessions">; onDone?: () => void }) {
  const add = useAdd("study_sessions");
  const edit = useEdit("study_sessions");
  const [planned, setPlanned] = useState(session?.planned ?? false);
  const [minutes, setMinutes] = useState(String(session?.minutes ?? 25));
  const [subject, setSubject] = useState(session?.subject_id ?? "");
  const [date, setDate] = useState(session?.session_date ?? todayKey());
  const [time, setTime] = useState(session?.start_time?.slice(0, 5) ?? "");
  const [note, setNote] = useState(session?.note ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    const values = {
      planned,
      minutes: Math.round(Number(minutes)),
      subject_id: subject || null,
      session_date: date,
      start_time: time || null,
      note,
    };
    const done = {
      onSuccess: () => {
        if (!session) setNote("");
        toast.success(planned ? "Session planned." : "Study time logged.");
        onDone?.();
      },
    };
    if (session) edit.mutate({ id: session.id, patch: values }, done);
    else add.mutate(values, done);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Label className="flex items-center gap-2">
        <Checkbox checked={planned} onCheckedChange={(v) => setPlanned(v === true)} />
        This is a plan for later
      </Label>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Minutes">
          {(id) => <Input id={id} type="number" min={1} max={1440} step={1} required value={minutes} onChange={(e) => setMinutes(e.target.value)} />}
        </Field>
        <Field label="Day">
          {(id) => <Input id={id} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Field label="Start time">
          {(id) => <Input id={id} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}
        </Field>
      </div>
      <Field label="Subject studied">{(id) => <SubjectSelect id={id} value={subject} onChange={setSubject} />}</Field>
      <Field label="Notes">
        {(id) => <Input id={id} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <Button type="submit" disabled={add.isPending || edit.isPending}>
        {session ? "Save changes" : planned ? "Plan session" : "Log study time"}
      </Button>
    </form>
  );
}
