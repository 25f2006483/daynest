import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field, Photo, selectClass, TonePicker } from "@/components/nest/fields";
import { DeleteButton, Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toneClass, type Tone } from "@/lib/nest/constants";
import { useAdd, useEdit, useRemove, useRows, useUser, type Row } from "@/lib/nest/data";
import { pageHead } from "@/lib/nest/head";
import { PHOTO_TYPES, photoProblem, removePhotos, uploadPhoto } from "@/lib/nest/photos";

export const Route = createFileRoute("/_authenticated/vision")({
  validateSearch: (search: Record<string, unknown>): { board?: string } =>
    typeof search["board"] === "string" ? { board: search["board"] } : {},
  head: () => pageHead("Vision boards", "Pin the pictures and words you're dreaming towards."),
  component: Vision,
});

const LAYOUTS = {
  collage: { label: "Collage", wrap: "columns-2 gap-4 lg:columns-4", item: "mb-4 break-inside-avoid", photo: "w-full" },
  grid: { label: "Grid", wrap: "grid grid-cols-2 gap-4 md:grid-cols-3", item: "", photo: "aspect-square w-full" },
  columns: { label: "Large", wrap: "grid gap-6 md:grid-cols-2", item: "", photo: "w-full" },
} as const;
type Layout = keyof typeof LAYOUTS;

function NewBoard({ goals }: { goals: Row<"goals">[] }) {
  const add = useAdd("vision_boards");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [intention, setIntention] = useState("");
  const [goal, setGoal] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    add.mutate(
      { title: title.trim(), category: category.trim(), intention, goal_id: goal || null },
      {
        onSuccess: () => {
          setTitle("");
          setCategory("");
          setIntention("");
          toast.success("Board created.");
        },
      },
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_1.4fr_1fr_auto] xl:items-end">
      <Field label="Board name">
        {(id) => <Input id={id} required maxLength={120} placeholder="My next year" value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <Field label="Category">
        {(id) => <Input id={id} maxLength={40} placeholder="Travel, home…" value={category} onChange={(e) => setCategory(e.target.value)} />}
      </Field>
      <Field label="Intention">
        {(id) => <Input id={id} maxLength={500} value={intention} onChange={(e) => setIntention(e.target.value)} />}
      </Field>
      <Field label="Linked goal">
        {(id) => (
          <select id={id} className={selectClass} value={goal} onChange={(e) => setGoal(e.target.value)}>
            <option value="">None</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Button type="submit" disabled={add.isPending}>
        Create board
      </Button>
    </form>
  );
}

function Board({ board, items, goals }: { board: Row<"vision_boards">; items: Row<"vision_items">[]; goals: Row<"goals">[] }) {
  const userId = useUser()?.id;
  const addItem = useAdd("vision_items");
  const editItem = useEdit("vision_items");
  const removeItem = useRemove("vision_items");
  const editBoard = useEdit("vision_boards");
  const removeBoard = useRemove("vision_boards");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("note");
  const [tone, setTone] = useState<Tone>("butter");
  const [uploading, setUploading] = useState(false);
  const layout = LAYOUTS[board.layout as Layout] ?? LAYOUTS.collage;
  const sorted = [...items].sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));

  async function pinPhotos(files: File[]) {
    if (!userId) return;
    setUploading(true);
    let position = Date.now();
    for (const file of files) {
      const problem = photoProblem(file);
      if (problem) {
        toast.error(`${file.name}: ${problem}`);
        continue;
      }
      let path: string | null = null;
      try {
        path = await uploadPhoto(userId, file);
        await addItem.mutateAsync({ board_id: board.id, image_path: path, kind: "image", position: position++ });
      } catch (error) {
        console.error(error);
        if (path) await removePhotos([path]);
        else toast.error(`${file.name} didn't upload. Please try again.`);
      }
    }
    setUploading(false);
  }

  // Renumber the whole board so a move always takes effect.
  async function move(index: number, by: -1 | 1) {
    const next = [...sorted];
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(index + by, 0, item);
    for (const [position, row] of next.entries()) {
      if (row.position !== position) await editItem.mutateAsync({ id: row.id, patch: { position } });
    }
  }

  return (
    <Paper tape>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {board.category && <p className="text-xs uppercase tracking-widest text-muted-foreground">{board.category}</p>}
          <h2 className="text-3xl break-words">{board.title}</h2>
          {board.intention && <p className="font-script text-2xl break-words text-rose-ink">{board.intention}</p>}
        </div>
        <DeleteButton
          what={`the board ${board.title}`}
          onConfirm={() => {
            // Not a mutate() callback: the board leaves the screen before that would run.
            const paths = items.map((i) => i.image_path);
            void removeBoard.mutateAsync(board.id).then(
              () => removePhotos(paths),
              () => {},
            );
          }}
        />
      </div>

      <div className="my-5 grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus-within:ring-2 focus-within:ring-ring">
            <ImagePlus className="size-4" />
            {uploading ? "Pinning…" : "Pin photos"}
            <input
              type="file"
              multiple
              accept={PHOTO_TYPES.join(",")}
              disabled={uploading}
              className="sr-only"
              onChange={(e) => {
                void pinPhotos(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </label>
          <select aria-label="Board layout" className={`${selectClass} w-auto`} value={board.layout} onChange={(e) => editBoard.mutate({ id: board.id, patch: { layout: e.target.value } })}>
            {Object.entries(LAYOUTS).map(([value, l]) => (
              <option key={value} value={value}>
                {l.label} layout
              </option>
            ))}
          </select>
          <select aria-label="Linked goal for this board" className={`${selectClass} w-auto max-w-full`} value={board.goal_id ?? ""} onChange={(e) => editBoard.mutate({ id: board.id, patch: { goal_id: e.target.value || null } })}>
            <option value="">No linked goal</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim()) {
              addItem.mutate({ board_id: board.id, note: note.trim(), kind, tone, position: Date.now() }, { onSuccess: () => setNote("") });
            }
          }}
        >
          <select aria-label="Pin type" className={`${selectClass} w-auto`} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="note">Note</option>
            <option value="affirmation">Affirmation</option>
          </select>
          <Input aria-label="Words to pin" placeholder={kind === "affirmation" ? "I am…" : "A word, a wish, a plan"} maxLength={300} required value={note} onChange={(e) => setNote(e.target.value)} className="min-w-40 flex-1" />
          <TonePicker value={tone} onChange={setTone} />
          <Button type="submit" variant="secondary" disabled={addItem.isPending}>
            Pin words
          </Button>
        </form>
      </div>

      {items.length === 0 && <Empty>Pin your first picture or word.</Empty>}
      <div className={layout.wrap}>
        {sorted.map((item, index) => (
          <motion.figure
            layout
            key={item.id}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1, rotate: board.layout === "collage" ? (index % 2 ? 1.2 : -1.2) : 0 }}
            className={`paper overflow-hidden rounded-lg p-2 ${layout.item} ${item.image_path ? "" : toneClass(item.tone)}`}
          >
            {item.image_path ? (
              <>
                <Photo path={item.image_path} alt={item.note || "Pinned picture"} className={`rounded ${layout.photo}`} />
                <input
                  aria-label="Caption"
                  placeholder="Add a caption"
                  defaultValue={item.note}
                  maxLength={300}
                  onBlur={(e) => {
                    const value = e.target.value.trim();
                    if (value !== item.note) editItem.mutate({ id: item.id, patch: { note: value } });
                  }}
                  className="mt-1 w-full bg-transparent text-center font-script text-xl focus-visible:outline-2"
                />
              </>
            ) : (
              <p className={`p-3 text-2xl break-words ${item.kind === "affirmation" ? "text-center font-display italic" : "font-script"}`}>
                {item.note}
              </p>
            )}
            <div className="flex justify-end">
              <Button variant="ghost" size="icon" aria-label="Move earlier" disabled={index === 0 || editItem.isPending} onClick={() => void move(index, -1)}>
                <ChevronLeft />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Move later" disabled={index === sorted.length - 1 || editItem.isPending} onClick={() => void move(index, 1)}>
                <ChevronRight />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Unpin" onClick={() => removeItem.mutate(item.id, { onSuccess: () => removePhotos([item.image_path]) })}>
                <X />
              </Button>
            </div>
          </motion.figure>
        ))}
      </div>
    </Paper>
  );
}

function Vision() {
  const { board: selected } = Route.useSearch();
  const boards = useRows("vision_boards", { ascending: false });
  const items = useRows("vision_items");
  const goals = useRows("goals");
  const board = boards.data?.find((b) => b.id === selected) ?? boards.data?.[0];

  return (
    <>
      <PageHeader kicker="see it before it happens" title="Vision boards" />
      <LoadState queries={[boards, items, goals]} />
      <Paper className="mb-8">
        <NewBoard goals={goals.data ?? []} />
      </Paper>
      {boards.isSuccess && boards.data.length === 0 && <Empty>Name a board above and start pinning.</Empty>}
      {!!boards.data?.length && (
        <nav aria-label="Your boards" className="mb-6 flex flex-wrap gap-2">
          {boards.data.map((b) => (
            <Link
              key={b.id}
              to="/vision"
              search={{ board: b.id }}
              className={`max-w-full truncate rounded-full border px-4 py-1.5 text-sm ${b.id === board?.id ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {b.title}
            </Link>
          ))}
        </nav>
      )}
      {board && <Board key={board.id} board={board} items={(items.data ?? []).filter((i) => i.board_id === board.id)} goals={goals.data ?? []} />}
    </>
  );
}
