/** One subject: weekly target, planned against actual, and its chapters and topics. */
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { toneClass } from "@/lib/nest/constants";
import { useAdd, useEdit, useRemove, type Row } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { DeleteButton } from "./Paper";
import { TickButton } from "./trackers";

export function SubjectCard({
  subject,
  topics,
  planned,
  actual,
}: {
  subject: Row<"subjects">;
  topics: Row<"topics">[];
  planned: number;
  actual: number;
}) {
  const addTopic = useAdd("topics");
  const editTopic = useEdit("topics");
  const removeTopic = useRemove("topics");
  const editSubject = useEdit("subjects");
  const removeSubject = useRemove("subjects");
  const [chapter, setChapter] = useState("");
  const [title, setTitle] = useState("");
  const done = topics.filter((t) => t.completed_on).length;
  const percent = topics.length ? Math.round((done / topics.length) * 100) : 0;
  const chapters = [...new Set(topics.map((t) => t.chapter))].sort();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim()) {
      addTopic.mutate({ subject_id: subject.id, chapter: chapter.trim(), title: title.trim() }, { onSuccess: () => setTitle("") });
    }
  }

  return (
    <article className="paper min-w-0 rounded-3xl p-4">
      <div className={`flex items-center justify-between gap-2 rounded-full pl-4 ${toneClass(subject.tone)}`}>
        <h3 className="truncate text-lg">{subject.name}</h3>
        <DeleteButton what={`the subject ${subject.name} and its topics`} onConfirm={() => removeSubject.mutate(subject.id)} />
      </div>
      <p className="mt-3 text-sm">
        This week: {actual} min studied · {planned} min planned
        {subject.weekly_target_minutes > 0 && ` · target ${subject.weekly_target_minutes} min`}
      </p>
      <label className="mt-2 flex items-center gap-2 text-sm">
        Weekly target (min)
        <Input
          type="number"
          min={0}
          max={10080}
          step={15}
          defaultValue={subject.weekly_target_minutes}
          className="h-8 w-24"
          onBlur={(e) => {
            const value = Math.min(10080, Math.max(0, Math.round(Number(e.target.value) || 0)));
            if (value !== subject.weekly_target_minutes) editSubject.mutate({ id: subject.id, patch: { weekly_target_minutes: value } });
          }}
        />
      </label>
      <p className="mt-3 mb-1 text-sm">
        {done} of {topics.length} topics complete
      </p>
      <Progress value={percent} aria-label={`${subject.name} topic progress`} />
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium text-rose-ink">Chapters and topics</summary>
        {chapters.map((name) => (
          <div key={name} className="mt-3">
            {name && <h4 className="font-display">{name}</h4>}
            <ul className="grid gap-1">
              {topics
                .filter((t) => t.chapter === name)
                .map((topic) => (
                  <li key={topic.id} className="flex items-center gap-2">
                    <TickButton
                      checked={!!topic.completed_on}
                      label={topic.title}
                      disabled={editTopic.isPending}
                      onClick={() => editTopic.mutate({ id: topic.id, patch: { completed_on: topic.completed_on ? null : todayKey() } })}
                    />
                    <span className={`min-w-0 flex-1 text-sm break-words ${topic.completed_on ? "line-through" : ""}`}>{topic.title}</span>
                    <DeleteButton what={`the topic ${topic.title}`} onConfirm={() => removeTopic.mutate(topic.id)} />
                  </li>
                ))}
            </ul>
          </div>
        ))}
        <form onSubmit={submit} className="mt-3 grid gap-2">
          <Input aria-label="Chapter" placeholder="Chapter (optional)" maxLength={120} value={chapter} onChange={(e) => setChapter(e.target.value)} />
          <div className="flex gap-2">
            <Input aria-label={`New topic for ${subject.name}`} placeholder="Topic" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={addTopic.isPending}>
              Add
            </Button>
          </div>
        </form>
      </details>
    </article>
  );
}
