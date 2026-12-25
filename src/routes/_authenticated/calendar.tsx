import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { EventForm } from "@/components/nest/forms/PlanForms";
import { ItemActions, ItemTick } from "@/components/nest/ItemActions";
import { Empty, LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { AGENDA_KINDS, useAgenda, type AgendaItem, type AgendaKind } from "@/lib/nest/agenda";
import { useSettings } from "@/lib/nest/data";
import { fromKey, longDate, monthGrid, periodDays, prettyDate, shiftKey, shiftPeriod, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => pageHead("Calendar", "Study, deadlines, events, habits, wellness and milestones together."),
  component: CalendarPage,
});

type View = "month" | "week" | "day";

const SECTION: Record<AgendaKind, "/calendar" | "/study" | "/goals" | "/diary" | "/memories" | "/habits" | "/wellness"> = {
  event: "/calendar",
  reminder: "/calendar",
  study: "/study",
  task: "/study",
  goal: "/goals",
  habit: "/habits",
  routine: "/habits",
  wellness: "/wellness",
  diary: "/diary",
  memory: "/memories",
};

function Item({ item }: { item: AgendaItem }) {
  return (
    <li className={`flex items-center gap-2 rounded-2xl p-2 pl-3 ${AGENDA_KINDS[item.kind].tone}`}>
      <ItemTick item={item} />
      <div className="min-w-0 flex-1">
        <Link to={SECTION[item.kind]} className="text-xs underline-offset-2 hover:underline">
          {item.time && `${item.time} · `}
          {AGENDA_KINDS[item.kind].label}
        </Link>
        <p className={`font-medium break-words ${item.done && (item.kind === "task" || item.kind === "reminder") ? "line-through" : ""}`}>{item.title}</p>
        {item.detail && <p className="text-sm break-words">{item.detail}</p>}
      </div>
      <ItemActions item={item} />
    </li>
  );
}

function CalendarPage() {
  const today = todayKey();
  const [view, setView] = useState<View>("month");
  const [selected, setSelected] = useState(today);
  const [hidden, setHidden] = useState<AgendaKind[]>([]);
  const { settings } = useSettings();
  const days =
    view === "month"
      ? monthGrid(selected, settings.week_starts_on)
      : view === "week"
        ? periodDays("week", selected, settings.week_starts_on)
        : [selected];
  const range = useAgenda(days[0] ?? selected, days.at(-1) ?? selected);
  const ahead = useAgenda(today, shiftKey(today, 30));
  const visible = (i: AgendaItem) => !hidden.includes(i.kind);
  const items = range.items.filter(visible);
  const upcoming = ahead.items
    .filter((i) => visible(i) && !i.done && ["event", "reminder", "task", "study", "goal"].includes(i.kind))
    .slice(0, 8);
  const on = (day: string) => items.filter((i) => i.date === day);

  const move = (direction: 1 | -1) =>
    setSelected(view === "day" ? shiftKey(selected, direction) : shiftPeriod(view, selected, direction));

  const title =
    view === "month" ? format(fromKey(selected), "MMMM yyyy") : view === "week" ? `Week of ${prettyDate(days[0] ?? selected)}` : longDate(selected);

  return (
    <>
      <PageHeader kicker="everything in one place" title={title}>
        <div className="flex flex-wrap gap-2">
          {(["month", "week", "day"] as const).map((v) => (
            <Button key={v} variant={view === v ? "default" : "outline"} aria-pressed={view === v} onClick={() => setView(v)} className="capitalize">
              {v}
            </Button>
          ))}
          <Button variant="outline" size="icon" aria-label={`Previous ${view}`} onClick={() => move(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={() => setSelected(today)}>
            Today
          </Button>
          <Button variant="outline" size="icon" aria-label={`Next ${view}`} onClick={() => move(1)}>
            <ChevronRight />
          </Button>
        </div>
      </PageHeader>
      <LoadState queries={range.queries} />

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Show categories">
        {(Object.keys(AGENDA_KINDS) as AgendaKind[]).map((kind) => {
          const shown = !hidden.includes(kind);
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={shown}
              onClick={() => setHidden(shown ? [...hidden, kind] : hidden.filter((k) => k !== kind))}
              className={`rounded-full border px-3 py-1 text-xs ${shown ? AGENDA_KINDS[kind].tone : "bg-card text-muted-foreground line-through"}`}
            >
              {AGENDA_KINDS[kind].label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-6">
          {view === "month" && (
            <Paper className="!p-2 sm:!p-4">
              <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
                {days.slice(0, 7).map((d) => (
                  <span key={d} className="py-2">
                    {format(fromKey(d), "EEE")}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((day) => {
                  const list = on(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={day === selected}
                      aria-label={`${longDate(day)}, ${list.length} items`}
                      onClick={() => setSelected(day)}
                      className={`flex min-h-14 min-w-0 flex-col items-stretch gap-1 rounded-lg border p-1 text-left aria-pressed:border-ring aria-pressed:ring-2 aria-pressed:ring-ring sm:min-h-24 ${day.startsWith(selected.slice(0, 7)) ? "bg-card" : "bg-muted opacity-60"}`}
                    >
                      <span className={`grid size-6 place-items-center rounded-full text-xs ${day === today ? "bg-primary text-primary-foreground" : ""}`}>
                        {Number(day.slice(8))}
                      </span>
                      <span className="flex flex-wrap gap-0.5 sm:hidden">
                        {list.slice(0, 4).map((i) => (
                          <span key={i.key} className={`size-2 rounded-full border border-ring ${AGENDA_KINDS[i.kind].tone}`} />
                        ))}
                      </span>
                      <span className="hidden gap-0.5 sm:grid">
                        {list.slice(0, 3).map((i) => (
                          <span key={i.key} className={`truncate rounded px-1 text-[11px] ${AGENDA_KINDS[i.kind].tone}`}>
                            {i.title}
                          </span>
                        ))}
                        {list.length > 3 && <span className="text-[11px]">+{list.length - 3} more</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Paper>
          )}

          {view === "week" && (
            <div className="grid gap-3">
              {days.map((day) => (
                <Paper key={day}>
                  <button type="button" onClick={() => { setSelected(day); setView("day"); }} className="mb-2 font-display text-lg hover:underline">
                    {longDate(day)}
                  </button>
                  {on(day).length === 0 && <p className="text-sm text-muted-foreground">Nothing yet.</p>}
                  <ul className="grid gap-2">
                    {on(day).map((i) => (
                      <Item key={i.key} item={i} />
                    ))}
                  </ul>
                </Paper>
              ))}
            </div>
          )}

          {view !== "week" && (
            <Paper tape title={longDate(selected)}>
              {on(selected).length === 0 && <Empty>This page is still blank.</Empty>}
              <ul className="grid gap-2">
                {on(selected).map((i) => (
                  <Item key={i.key} item={i} />
                ))}
              </ul>
            </Paper>
          )}
        </div>

        <div className="grid content-start gap-6">
          <Paper title="Add to this day">
            <EventForm key={selected} date={selected} />
          </Paper>
          <Paper title="Coming up">
            {upcoming.length === 0 && <Empty>A clear month ahead.</Empty>}
            <ul className="grid gap-2">
              {upcoming.map((i) => (
                <li key={i.key} className={`rounded-xl px-3 py-2 ${AGENDA_KINDS[i.kind].tone}`}>
                  <p className="text-xs">
                    {prettyDate(i.date)} · {AGENDA_KINDS[i.kind].label}
                  </p>
                  <p className="font-medium break-words">{i.title}</p>
                </li>
              ))}
            </ul>
          </Paper>
        </div>
      </div>
    </>
  );
}
