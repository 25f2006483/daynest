import { createFileRoute } from "@tanstack/react-router";
import { Heart, Pencil } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { Photo, selectClass } from "@/components/nest/fields";
import { DiaryForm } from "@/components/nest/forms/DiaryForm";
import { MiniCalendar } from "@/components/nest/MiniCalendar";
import { DeleteButton, Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { moodOf } from "@/lib/nest/constants";
import { useEdit, usePagedRows, useRemove, useRows, type Row } from "@/lib/nest/data";
import { longDate, monthGrid, prettyDate, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import { removePhotos } from "@/lib/nest/photos";

export const Route = createFileRoute("/_authenticated/diary")({
  head: () => pageHead("Diary", "Your private journal, with moods and photos."),
  component: Diary,
});

function Diary() {
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search);
  const [date, setDate] = useState<string | null>(null);
  const [favorite, setFavorite] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [anchor, setAnchor] = useState(todayKey());
  const pages = usePagedRows("journal_entries", "entry_date", ["title", "body", "gratitude"], {
    search: term,
    date,
    favorite,
    category,
    tag,
  });
  const grid = monthGrid(anchor, 1);
  const month = useRows("journal_entries", { dateColumn: "entry_date", from: grid[0] ?? anchor, to: grid.at(-1) ?? anchor });
  const all = useRows("journal_entries");
  const remove = useRemove("journal_entries");
  const edit = useEdit("journal_entries");
  const [editing, setEditing] = useState<Row<"journal_entries"> | null>(null);
  const entries = pages.data?.pages.flat() ?? [];
  const categories = [...new Set((all.data ?? []).map((e) => e.category).filter(Boolean))].sort();
  const tags = [...new Set((all.data ?? []).flatMap((e) => e.tags))].sort();
  const filtered = !!(search || date || favorite || category || tag);

  return (
    <>
      <PageHeader kicker="for your eyes only" title="Diary">
        <Input
          type="search"
          aria-label="Search your diary"
          placeholder="Search your pages"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-card sm:w-64"
        />
      </PageHeader>
      <LoadState queries={[pages, month, all]} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          <Paper tape title="A fresh page">
            <DiaryForm />
          </Paper>
          <Paper title="Browse by day">
            <div className="mx-auto max-w-sm">
              <MiniCalendar
                anchor={anchor}
                onAnchor={setAnchor}
                marked={new Set(month.data?.map((e) => e.entry_date))}
                selected={date}
                onSelect={(day) => setDate(day === date ? null : day)}
              />
            </div>
          </Paper>
        </div>

        <div className="grid content-start gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant={favorite ? "default" : "outline"} size="sm" aria-pressed={favorite} onClick={() => setFavorite(!favorite)}>
              <Heart /> Favourites
            </Button>
            {categories.length > 0 && (
              <select aria-label="Category" className={`${selectClass} w-auto`} value={category ?? ""} onChange={(e) => setCategory(e.target.value || null)}>
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
            {tags.length > 0 && (
              <select aria-label="Tag" className={`${selectClass} w-auto`} value={tag ?? ""} onChange={(e) => setTag(e.target.value || null)}>
                <option value="">All tags</option>
                {tags.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            )}
            {date && (
              <Button variant="secondary" size="sm" onClick={() => setDate(null)}>
                {prettyDate(date)} ×
              </Button>
            )}
          </div>
          {pages.isSuccess && entries.length === 0 && (
            <Empty>{filtered ? "No pages match that." : "Your first page is waiting."}</Empty>
          )}
          {entries.map((entry) => {
            const mood = moodOf(entry.mood);
            return (
              <Paper key={entry.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-script text-xl text-rose-ink">
                      {longDate(entry.entry_date)} · {entry.entry_date.slice(0, 4)}
                    </p>
                    <h2 className="text-2xl break-words">{entry.title || "Untitled page"}</h2>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      {mood && (
                        <span className="flex items-center gap-1">
                          <mood.icon className="size-4" /> {mood.label}
                        </span>
                      )}
                      {entry.category && <span className="rounded-full bg-tone-sage px-2 text-foreground">{entry.category}</span>}
                      {entry.tags.map((t) => (
                        <button key={t} type="button" onClick={() => setTag(t)} className="underline-offset-2 hover:underline">
                          #{t}
                        </button>
                      ))}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Favourite"
                      aria-pressed={entry.is_favorite}
                      onClick={() => edit.mutate({ id: entry.id, patch: { is_favorite: !entry.is_favorite } })}
                    >
                      <Heart className={entry.is_favorite ? "fill-current text-rose-ink" : "text-muted-foreground"} />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Edit page" onClick={() => setEditing(entry)}>
                      <Pencil className="text-muted-foreground" />
                    </Button>
                    <DeleteButton
                      what="this page"
                      onConfirm={() => remove.mutate(entry.id, { onSuccess: () => removePhotos([entry.image_path]) })}
                    />
                  </div>
                </div>
                {entry.image_path && (
                  <Photo path={entry.image_path} alt={entry.title || `Photo from ${prettyDate(entry.entry_date)}`} className="mt-3 max-h-96 w-full rounded-lg" />
                )}
                {entry.prompt && entry.body && <p className="mt-3 font-script text-lg text-muted-foreground">{entry.prompt}</p>}
                {entry.body && <p className="ruled mt-1 break-words whitespace-pre-wrap">{entry.body}</p>}
                {entry.gratitude && (
                  <p className="mt-3 rounded-xl bg-tone-butter p-3 text-sm break-words whitespace-pre-wrap">
                    <span className="font-script text-lg">Grateful for </span>
                    <br />
                    {entry.gratitude}
                  </p>
                )}
              </Paper>
            );
          })}
          {pages.hasNextPage && (
            <Button variant="outline" disabled={pages.isFetchingNextPage} onClick={() => pages.fetchNextPage()}>
              Earlier pages
            </Button>
          )}
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-xl">
          <DialogTitle className="font-display text-2xl">Edit page</DialogTitle>
          <DialogDescription className="sr-only">Change this diary entry</DialogDescription>
          {editing && <DiaryForm entry={editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
