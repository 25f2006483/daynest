import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSettings } from "@/lib/nest/data";
import { fromKey, longDate, monthGrid, shiftPeriod, todayKey } from "@/lib/nest/dates";

/** A small month with dots on the days that hold something. */
export function MiniCalendar({
  anchor,
  onAnchor,
  marked,
  selected,
  onSelect,
}: {
  anchor: string;
  onAnchor: (day: string) => void;
  marked: ReadonlySet<string>;
  selected?: string | null;
  onSelect: (day: string) => void;
}) {
  const { settings } = useSettings();
  const days = monthGrid(anchor, settings.week_starts_on);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => onAnchor(shiftPeriod("month", anchor, -1))}>
          <ChevronLeft />
        </Button>
        <p className="font-display">{format(fromKey(anchor), "MMMM yyyy")}</p>
        <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => onAnchor(shiftPeriod("month", anchor, 1))}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
        {days.slice(0, 7).map((d) => (
          <span key={d} className="text-muted-foreground">
            {format(fromKey(d), "EEEEE")}
          </span>
        ))}
        {days.map((day) => (
          <button
            key={day}
            type="button"
            aria-label={`${longDate(day)}${marked.has(day) ? ", has entries" : ""}`}
            aria-pressed={day === selected}
            onClick={() => onSelect(day)}
            className={`grid aspect-square max-h-10 w-full place-items-center rounded-full aria-pressed:bg-primary aria-pressed:text-primary-foreground ${day.startsWith(anchor.slice(0, 7)) ? "" : "opacity-35"} ${day === todayKey() ? "border border-ring" : ""}`}
          >
            <span className="grid justify-items-center leading-none">
              {Number(day.slice(8))}
              <span className={`mt-0.5 size-1 rounded-full ${marked.has(day) ? "bg-rose-ink" : ""}`} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
