import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, Scaling, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DEFAULT_LAYOUT, WIDGETS } from "@/components/nest/dashboard/widgets";
import { Photo } from "@/components/nest/fields";
import { LoadState } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { AFFIRMATIONS, ofTheDay } from "@/lib/nest/constants";
import { useRows, useSaveSettings, useSettings, useUser, type DashboardWidget } from "@/lib/nest/data";
import { hourNow, longDate, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import { PHOTO_TYPES, photoProblem, removePhotos, uploadPhoto } from "@/lib/nest/photos";

export const Route = createFileRoute("/_authenticated/today")({
  head: () => pageHead("Home", "Your day at a glance."),
  component: Today,
});

const SPAN: Record<DashboardWidget["size"], string> = {
  small: "lg:col-span-2",
  medium: "lg:col-span-3",
  large: "lg:col-span-4",
  full: "lg:col-span-6",
};
const SIZES: DashboardWidget["size"][] = ["small", "medium", "large", "full"];

function Welcome() {
  const today = todayKey();
  const user = useUser();
  const { settings } = useSettings();
  const save = useSaveSettings();
  const [busy, setBusy] = useState(false);
  const name = (settings.display_name || user?.name || "").split(" ")[0];
  const hour = hourNow();
  const greeting = hour < 12 ? "good morning" : hour < 18 ? "good afternoon" : "good evening";

  async function setCover(file: File) {
    const problem = photoProblem(file);
    if (problem || !user) {
      if (problem) toast.error(problem);
      return;
    }
    setBusy(true);
    let path: string | null = null;
    try {
      path = await uploadPhoto(user.id, file);
      await save.mutateAsync({ cover_path: path });
      await removePhotos([settings.cover_path]);
    } catch (error) {
      console.error(error);
      await removePhotos([path]);
      if (!path) toast.error("The cover didn't upload. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <header className="paper tape relative mb-8 overflow-hidden rounded-3xl">
      {settings.cover_path && (
        <Photo path={settings.cover_path} alt="Your cover" className="h-44 w-full sm:h-56" />
      )}
      <div className="p-5 sm:p-8">
        <p className="text-sm text-muted-foreground">{longDate(today)}</p>
        <h1 className="mt-1 text-4xl font-medium break-words sm:text-5xl">
          {greeting}
          {name ? `, ${name}` : ""} <span className="text-rose-ink">♡</span>
        </h1>
        <p className="mt-3 max-w-xl font-script text-2xl sm:text-3xl">“{ofTheDay(AFFIRMATIONS, today)}”</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm focus-within:ring-2 focus-within:ring-ring hover:bg-accent">
            <ImagePlus className="size-4" />
            {busy ? "Uploading…" : settings.cover_path ? "Change cover" : "Add a cover picture"}
            <input
              type="file"
              accept={PHOTO_TYPES.join(",")}
              disabled={busy}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void setCover(file);
                e.target.value = "";
              }}
            />
          </label>
          {settings.cover_path && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const old = settings.cover_path;
                save.mutate({ cover_path: null }, { onSuccess: () => removePhotos([old]) });
              }}
            >
              Remove cover
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

function Reminders() {
  const today = todayKey();
  const { settings } = useSettings();
  const events = useRows("events", { dateColumn: "event_date", to: today });
  const due = (events.data ?? []).filter((e) => e.kind === "reminder" && !e.done_on);
  if (!settings.home_reminders || due.length === 0) return null;
  return (
    <p role="status" className="mb-6 rounded-2xl bg-tone-butter p-4 text-sm">
      <strong>Gentle reminder:</strong> {due.map((e) => e.title).join(" · ")}
    </p>
  );
}

function Today() {
  const query = useSettings();
  const save = useSaveSettings();
  const [draft, setDraft] = useState<DashboardWidget[] | null>(null);
  const saved = (query.settings.dashboard ?? DEFAULT_LAYOUT).filter((w) => w.id in WIDGETS);
  const layout = draft ?? saved;
  const missing = Object.keys(WIDGETS).filter((id) => !layout.some((w) => w.id === id));

  const change = (id: string, patch: Partial<DashboardWidget>) =>
    setDraft(layout.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  const move = (index: number, by: -1 | 1) => {
    const next = [...layout];
    const [item] = next.splice(index, 1);
    if (item) next.splice(index + by, 0, item);
    setDraft(next);
  };

  return (
    <>
      <Welcome />
      <Reminders />
      <LoadState queries={[query]} />

      <div className="mb-5 flex flex-wrap items-center justify-end gap-2">
        {!draft ? (
          <Button variant="outline" size="sm" onClick={() => setDraft(saved)}>
            Customise my page
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              disabled={save.isPending}
              onClick={() =>
                save.mutate(
                  { dashboard: draft },
                  {
                    onSuccess: () => {
                      setDraft(null);
                      toast.success("Your layout is saved.");
                    },
                  },
                )
              }
            >
              Save layout
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDraft(DEFAULT_LAYOUT)}>
              Restore default
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </>
        )}
      </div>

      {draft && missing.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-sm">Add a widget:</span>
          {missing.map((id) => (
            <Button key={id} size="sm" variant="secondary" onClick={() => setDraft([...layout, { id, size: "medium", hidden: false }])}>
              + {WIDGETS[id]?.title}
            </Button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-6">
        {layout.map((widget, index) => {
          const info = WIDGETS[widget.id];
          if (!info || (widget.hidden && !draft)) return null;
          const bare = widget.id === "summary";
          return (
            <motion.section
              layout
              key={widget.id}
              className={`min-w-0 ${SPAN[widget.size]} ${bare && !draft ? "" : "paper rounded-3xl p-5"} ${widget.hidden ? "opacity-50" : ""}`}
            >
              {draft && (
                <div className="mb-3 flex flex-wrap items-center gap-1 rounded-2xl bg-muted p-1">
                  <span className="mr-auto px-2 text-sm font-medium">{info.title}</span>
                  <Button size="icon" variant="ghost" aria-label={`Move ${info.title} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Move ${info.title} down`} disabled={index === layout.length - 1} onClick={() => move(index, 1)}>
                    <ArrowDown />
                  </Button>
                  {!bare && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="hidden capitalize lg:inline-flex"
                      aria-label={`Resize ${info.title}, now ${widget.size}`}
                      onClick={() => change(widget.id, { size: SIZES[(SIZES.indexOf(widget.size) + 1) % SIZES.length] ?? "medium" })}
                    >
                      <Scaling /> {widget.size}
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" aria-label={widget.hidden ? `Show ${info.title}` : `Hide ${info.title}`} onClick={() => change(widget.id, { hidden: !widget.hidden })}>
                    {widget.hidden ? <Eye /> : <EyeOff />}
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Remove ${info.title}`} onClick={() => setDraft(layout.filter((w) => w.id !== widget.id))}>
                    <X />
                  </Button>
                </div>
              )}
              {info.render()}
            </motion.section>
          );
        })}
      </div>
    </>
  );
}
