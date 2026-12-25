import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Pencil } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { Photo } from "@/components/nest/fields";
import { MemoryForm } from "@/components/nest/forms/MemoryForm";
import { DeleteButton, Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { usePagedRows, useRemove, type Row } from "@/lib/nest/data";
import { prettyDate } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import { removePhotos } from "@/lib/nest/photos";

export const Route = createFileRoute("/_authenticated/memories")({
  head: () => pageHead("Memories", "A scrapbook of the moments you want to keep."),
  component: Memories,
});

function Memories() {
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search);
  const pages = usePagedRows("memories", "memory_date", ["title", "caption"], { search: term });
  const remove = useRemove("memories");
  const [editing, setEditing] = useState<Row<"memories"> | "new" | null>(null);
  const memories = pages.data?.pages.flat() ?? [];

  return (
    <>
      <PageHeader kicker="moments worth keeping" title="Memories">
        <div className="flex w-full gap-2 sm:w-auto">
          <Input
            type="search"
            aria-label="Search memories"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 bg-card sm:w-56"
          />
          <Button onClick={() => setEditing("new")}>New memory</Button>
        </div>
      </PageHeader>
      <LoadState queries={[pages]} />
      {pages.isSuccess && memories.length === 0 && (
        <Paper tape>
          <Empty>{search ? "No memories match that." : "Pin your first memory to the page."}</Empty>
        </Paper>
      )}

      <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
        {memories.map((memory, index) => (
          <motion.figure
            key={memory.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0, rotate: index % 2 ? 1.2 : -1.2 }}
            whileHover={{ rotate: 0, scale: 1.02 }}
            className="paper tape mb-8 break-inside-avoid rounded-sm p-3"
          >
            {memory.image_path && <Photo path={memory.image_path} alt={memory.title} className="w-full" />}
            <figcaption className="pt-3">
              <h2 className="font-script text-3xl break-words">{memory.title}</h2>
              {memory.caption && <p className="text-sm break-words whitespace-pre-wrap">{memory.caption}</p>}
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{prettyDate(memory.memory_date)}</span>
                <span className="flex">
                  <Button variant="ghost" size="icon" aria-label="Edit memory" onClick={() => setEditing(memory)}>
                    <Pencil className="text-muted-foreground" />
                  </Button>
                  <DeleteButton
                    what="this memory"
                    onConfirm={() =>
                      remove.mutate(memory.id, { onSuccess: () => removePhotos([memory.image_path]) })
                    }
                  />
                </span>
              </div>
            </figcaption>
          </motion.figure>
        ))}
      </div>
      {pages.hasNextPage && (
        <Button variant="outline" disabled={pages.isFetchingNextPage} onClick={() => pages.fetchNextPage()}>
          Older memories
        </Button>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto">
          <DialogTitle className="font-display text-2xl">
            {editing === "new" ? "New memory" : "Edit memory"}
          </DialogTitle>
          <DialogDescription className="sr-only">Memory details</DialogDescription>
          {editing && (
            <MemoryForm {...(editing === "new" ? {} : { memory: editing })} onDone={() => setEditing(null)} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
