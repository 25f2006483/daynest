import { createFileRoute, Link } from "@tanstack/react-router";
import { Archive, ArchiveRestore, Pencil, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { GoalForm } from "@/components/nest/forms/LifeForms";
import { DeleteButton, Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { TickButton } from "@/components/nest/trackers";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { HORIZONS } from "@/lib/nest/constants";
import { useAdd, useEdit, useRemove, useRows, type Row } from "@/lib/nest/data";
import { prettyDate, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import { goalPercent } from "@/lib/nest/progress";

export const Route = createFileRoute("/_authenticated/goals")({
  head: () => pageHead("Goals", "Yearly, monthly and short-term goals with milestones."),
  component: Goals,
});

function GoalCard({
  goal,
  steps,
  boards,
  onEdit,
}: {
  goal: Row<"goals">;
  steps: Row<"goal_steps">[];
  boards: Row<"vision_boards">[];
  onEdit: () => void;
}) {
  const editGoal = useEdit("goals");
  const removeGoal = useRemove("goals");
  const addStep = useAdd("goal_steps");
  const editStep = useEdit("goal_steps");
  const removeStep = useRemove("goal_steps");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const percent = goalPercent(goal, steps);
  const horizon = HORIZONS.find((h) => h.value === goal.horizon)?.label;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    addStep.mutate(
      { goal_id: goal.id, title: title.trim(), due_date: due || null },
      {
        onSuccess: () => {
          setTitle("");
          setDue("");
        },
      },
    );
  }

  return (
    <Paper tape={!goal.completed_on}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-script text-xl text-rose-ink capitalize">
            {horizon} · {goal.area}
          </p>
          <h2 className="text-2xl break-words">{goal.title}</h2>
          {goal.target_date && <p className="text-xs text-muted-foreground">By {prettyDate(goal.target_date)}</p>}
        </div>
        <div className="flex shrink-0">
          <Button variant="ghost" size="icon" aria-label="Edit goal" onClick={onEdit}>
            <Pencil className="text-muted-foreground" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={goal.archived ? "Restore goal" : "Archive goal"}
            onClick={() => editGoal.mutate({ id: goal.id, patch: { archived: !goal.archived } })}
          >
            {goal.archived ? <ArchiveRestore className="text-muted-foreground" /> : <Archive className="text-muted-foreground" />}
          </Button>
          <DeleteButton what="this goal" onConfirm={() => removeGoal.mutate(goal.id)} />
        </div>
      </div>
      {goal.why && <p className="mt-2 text-sm break-words">{goal.why}</p>}
      <div className="my-4 flex items-center gap-3">
        <Progress value={percent} aria-label={`${goal.title} progress`} />
        <span className="text-sm font-medium">{percent}%</span>
      </div>
      <ul className="grid gap-2">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center gap-3">
            <TickButton
              checked={!!step.completed_on}
              label={step.title}
              disabled={editStep.isPending}
              onClick={() => editStep.mutate({ id: step.id, patch: { completed_on: step.completed_on ? null : todayKey() } })}
            />
            <span className={`min-w-0 flex-1 break-words ${step.completed_on ? "text-muted-foreground line-through" : ""}`}>
              {step.title}
              {step.due_date && <span className="block text-xs text-muted-foreground">{prettyDate(step.due_date)}</span>}
            </span>
            <Button variant="ghost" size="icon" aria-label={`Remove milestone ${step.title}`} onClick={() => removeStep.mutate(step.id)}>
              <X className="text-muted-foreground" />
            </Button>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
        <Input aria-label={`New milestone for ${goal.title}`} placeholder="Next milestone" maxLength={160} required value={title} onChange={(e) => setTitle(e.target.value)} className="min-w-40 flex-1" />
        <Input type="date" aria-label="Milestone date" value={due} onChange={(e) => setDue(e.target.value)} className="w-40" />
        <Button type="submit" variant="secondary" disabled={addStep.isPending}>
          Add
        </Button>
      </form>
      {boards.map((board) => (
        <Link key={board.id} to="/vision" search={{ board: board.id }} className="mt-3 mr-3 inline-block text-sm text-rose-ink underline">
          Vision: {board.title}
        </Link>
      ))}
      <Button
        variant="outline"
        className="mt-4 w-full rounded-full"
        disabled={editGoal.isPending}
        onClick={() => editGoal.mutate({ id: goal.id, patch: { completed_on: goal.completed_on ? null : todayKey() } })}
      >
        {goal.completed_on ? "Reopen this goal" : "I did it — mark achieved"}
      </Button>
    </Paper>
  );
}

function Goals() {
  const goals = useRows("goals", { ascending: false });
  const steps = useRows("goal_steps");
  const boards = useRows("vision_boards");
  const [editing, setEditing] = useState<Row<"goals"> | "new" | null>(null);
  const [horizon, setHorizon] = useState("all");
  const shown = (goals.data ?? []).filter((g) => horizon === "all" || g.horizon === horizon);
  const active = shown.filter((g) => !g.completed_on && !g.archived);
  const achieved = shown.filter((g) => g.completed_on && !g.archived);
  const archived = shown.filter((g) => g.archived);

  const grid = (list: Row<"goals">[]) => (
    <div className="grid items-start gap-7 md:grid-cols-2">
      {list.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          steps={(steps.data ?? []).filter((s) => s.goal_id === goal.id)}
          boards={(boards.data ?? []).filter((b) => b.goal_id === goal.id)}
          onEdit={() => setEditing(goal)}
        />
      ))}
    </div>
  );

  return (
    <>
      <PageHeader kicker="the life you're growing" title="Goals">
        <Button onClick={() => setEditing("new")}>New goal</Button>
      </PageHeader>
      <LoadState queries={[goals, steps, boards]} />
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Timeframe">
        {[{ value: "all", label: "All" }, ...HORIZONS].map((h) => (
          <Button key={h.value} size="sm" variant={horizon === h.value ? "default" : "outline"} aria-pressed={horizon === h.value} onClick={() => setHorizon(h.value)}>
            {h.label}
          </Button>
        ))}
      </div>
      {goals.isSuccess && active.length === 0 && <Empty>Name a dream, then give it a first milestone.</Empty>}
      {grid(active)}
      {achieved.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-5 text-3xl">Completed</h2>
          {grid(achieved)}
        </section>
      )}
      {archived.length > 0 && (
        <details className="mt-10">
          <summary className="cursor-pointer font-display text-2xl">Archived ({archived.length})</summary>
          <div className="mt-5">{grid(archived)}</div>
        </details>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto">
          <DialogTitle className="font-display text-2xl">{editing === "new" ? "New goal" : "Edit goal"}</DialogTitle>
          <DialogDescription className="sr-only">Goal details</DialogDescription>
          {editing && <GoalForm {...(editing === "new" ? {} : { goal: editing })} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
