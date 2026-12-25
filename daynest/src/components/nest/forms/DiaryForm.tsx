import { Heart } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ofTheDay, PROMPTS } from "@/lib/nest/constants";
import { useAdd, useEdit, useUser, type Row } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { removePhotos, uploadPhoto } from "@/lib/nest/photos";
import { Field, MoodPicker, PhotoInput } from "../fields";

export function DiaryForm({
  entry,
  onDone,
}: {
  entry?: Row<"journal_entries">;
  onDone?: () => void;
}) {
  const userId = useUser()?.id;
  const add = useAdd("journal_entries");
  const edit = useEdit("journal_entries");
  const [detailed, setDetailed] = useState(!!entry);
  const [date, setDate] = useState(entry?.entry_date ?? todayKey());
  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.body ?? "");
  const [gratitude, setGratitude] = useState(entry?.gratitude ?? "");
  const [category, setCategory] = useState(entry?.category ?? "");
  const [tags, setTags] = useState(entry?.tags.join(", ") ?? "");
  const [favorite, setFavorite] = useState(entry?.is_favorite ?? false);
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const prompt = entry?.prompt || ofTheDay(PROMPTS, date || todayKey());

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!userId) return;
    if (!title.trim() && !body.trim() && !gratitude.trim() && !file && !entry?.image_path) {
      toast.error("Write a few words or add a photo first.");
      return;
    }
    setBusy(true);
    let uploaded: string | null = null;
    try {
      if (file) uploaded = await uploadPhoto(userId, file);
      const values = {
        entry_date: date,
        title: title.trim(),
        body,
        gratitude,
        prompt: detailed ? prompt : (entry?.prompt ?? ""),
        category: category.trim(),
        tags: [...new Set(tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 20),
        is_favorite: favorite,
        mood,
        image_path: uploaded ?? entry?.image_path ?? null,
      };
      if (entry) {
        await edit.mutateAsync({ id: entry.id, patch: values });
        if (uploaded) await removePhotos([entry.image_path]);
      } else {
        await add.mutateAsync(values);
        setTitle("");
        setBody("");
        setGratitude("");
        setTags("");
        setMood(null);
        setFavorite(false);
      }
      setFile(null);
      toast.success("Tucked into your diary.");
      onDone?.();
    } catch (error) {
      console.error(error);
      await removePhotos([uploaded]);
      if (file && !uploaded) toast.error("The photo didn't upload. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="flex gap-2" role="group" aria-label="Entry style">
        {[false, true].map((value) => (
          <Button
            key={String(value)}
            type="button"
            size="sm"
            variant={detailed === value ? "default" : "outline"}
            aria-pressed={detailed === value}
            onClick={() => setDetailed(value)}
          >
            {value ? "Detailed page" : "Quick note"}
          </Button>
        ))}
      </div>
      {detailed && (
        <p className="font-script text-2xl text-rose-ink">{prompt}</p>
      )}
      <Field label="Dear diary">
        {(id) => (
          <Textarea
            id={id}
            rows={detailed ? 9 : 4}
            maxLength={50000}
            value={body}
            placeholder="What happened, and how did it feel?"
            onChange={(e) => setBody(e.target.value)}
            className="ruled border-0 bg-transparent px-0 text-base shadow-none"
          />
        )}
      </Field>
      <MoodPicker value={mood} onChange={setMood} />
      {detailed && (
        <>
          <div className="grid gap-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <Field label="Date">
              {(id) => (
                <Input id={id} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              )}
            </Field>
            <Field label="Title">
              {(id) => (
                <Input id={id} maxLength={160} value={title} placeholder="Name this page" onChange={(e) => setTitle(e.target.value)} />
              )}
            </Field>
          </div>
          <Field label="Grateful for">
            {(id) => (
              <Textarea id={id} rows={2} maxLength={5000} value={gratitude} onChange={(e) => setGratitude(e.target.value)} />
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              {(id) => (
                <Input id={id} maxLength={40} value={category} placeholder="Life, study, travel…" onChange={(e) => setCategory(e.target.value)} />
              )}
            </Field>
            <Field label="Tags (comma separated)">
              {(id) => <Input id={id} maxLength={200} value={tags} onChange={(e) => setTags(e.target.value)} />}
            </Field>
          </div>
          <PhotoInput
            file={file}
            onChange={setFile}
            label={entry?.image_path ? "Replace the photo" : "Paste in a photo"}
          />
          <Button type="button" variant="outline" aria-pressed={favorite} onClick={() => setFavorite(!favorite)}>
            <Heart className={favorite ? "fill-current text-rose-ink" : ""} />
            {favorite ? "A favourite page" : "Mark as favourite"}
          </Button>
        </>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : entry ? "Save changes" : "Save this page"}
      </Button>
    </form>
  );
}
