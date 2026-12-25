/** Edit, delete and complete a scheduled item, writing back to its own section. */
import { Pencil } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { AgendaItem } from "@/lib/nest/agenda";
import { useAdd, useEdit, useRemove } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { EventForm, SessionForm, TaskForm } from "./forms/PlanForms";
import { DeleteButton } from "./Paper";
import { TickButton } from "./trackers";

export function ItemTick({ item }: { item: AgendaItem }) {
  const editEvent = useEdit("events");
  const editTask = useEdit("study_tasks");
  const editSession = useEdit("study_sessions");
  const addSession = useAdd("study_sessions");
  const record = item.record;
  if (record?.table === "events") {
    return (
      <TickButton
        checked={!!record.row.done_on}
        label={`Done: ${item.title}`}
        disabled={editEvent.isPending}
        onClick={() => editEvent.mutate({ id: record.row.id, patch: { done_on: record.row.done_on ? null : todayKey() } })}
      />
    );
  }
  if (record?.table === "study_tasks") {
    return (
      <TickButton
        checked={!!record.row.completed_on}
        label={`Done: ${item.title}`}
        disabled={editTask.isPending}
        onClick={() => editTask.mutate({ id: record.row.id, patch: { completed_on: record.row.completed_on ? null : todayKey() } })}
      />
    );
  }
  // Ticking a planned session records the study time once.
  if (record?.table === "study_sessions" && record.row.planned) {
    const plan = record.row;
    return (
      <TickButton
        checked={plan.completed}
        label={`Done: ${item.title}`}
        disabled={plan.completed || editSession.isPending || addSession.isPending}
        onClick={() =>
          editSession.mutate(
            { id: plan.id, patch: { completed: true } },
            {
              onSuccess: () =>
                addSession.mutate({
                  minutes: plan.minutes,
                  subject_id: plan.subject_id,
                  session_date: todayKey(),
                  note: plan.note,
                }),
            },
          )
        }
      />
    );
  }
  return null;
}

export function ItemActions({ item }: { item: AgendaItem }) {
  const [editing, setEditing] = useState(false);
  const record = item.record;
  const remove = useRemove(record?.table ?? "events");
  if (!record) return null;
  const close = () => setEditing(false);

  return (
    <div className="flex shrink-0">
      {record.table !== "activities" && (
        <Button variant="ghost" size="icon" aria-label={`Edit ${item.title}`} onClick={() => setEditing(true)}>
          <Pencil className="text-muted-foreground" />
        </Button>
      )}
      <DeleteButton what={`“${item.title}”`} onConfirm={() => remove.mutate(record.row.id)} />
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto">
          <DialogTitle className="font-display text-2xl">Edit</DialogTitle>
          <DialogDescription className="sr-only">Change this item</DialogDescription>
          {record.table === "events" && <EventForm event={record.row} onDone={close} />}
          {record.table === "study_tasks" && <TaskForm task={record.row} onDone={close} />}
          {record.table === "study_sessions" && <SessionForm session={record.row} onDone={close} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
