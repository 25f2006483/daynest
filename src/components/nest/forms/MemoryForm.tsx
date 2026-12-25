import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdd, useEdit, useUser, type Row } from "@/lib/nest/data";
import { todayKey } from "@/lib/nest/dates";
import { removePhotos, uploadPhoto } from "@/lib/nest/photos";
import { Field, PhotoInput } from "../fields";

export function MemoryForm({ memory, onDone }: { memory?: Row<"memories">; onDone?: () => void }) {
  const userId = useUser()?.id;
  const add = useAdd("memories");
  const edit = useEdit("memories");
  const [title, setTitle] = useState(memory?.title ?? "");
  const [caption, setCaption] = useState(memory?.caption ?? "");
  const [date, setDate] = useState(memory?.memory_date ?? todayKey());
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!userId || !title.trim()) return;
    setBusy(true);
    let uploaded: string | null = null;
    try {
      if (file) uploaded = await uploadPhoto(userId, file);
      const values = {
        title: title.trim(),
        caption,
        memory_date: date,
        image_path: uploaded ?? memory?.image_path ?? null,
      };
      if (memory) {
        await edit.mutateAsync({ id: memory.id, patch: values });
        if (uploaded) await removePhotos([memory.image_path]);
      } else {
        await add.mutateAsync(values);
        setTitle("");
        setCaption("");
      }
      setFile(null);
      toast.success("Memory kept.");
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
      <Field label="Memory title">
        {(id) => (
          <Input id={id} required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
        )}
      </Field>
      <Field label="When">
        {(id) => (
          <Input id={id} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        )}
      </Field>
      <Field label="Caption">
        {(id) => (
          <Textarea id={id} maxLength={2000} value={caption} onChange={(e) => setCaption(e.target.value)} />
        )}
      </Field>
      <PhotoInput
        file={file}
        onChange={setFile}
        {...(memory?.image_path ? { label: "Replace the photo" } : {})}
      />
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : memory ? "Save changes" : "Keep this memory"}
      </Button>
    </form>
  );
}
