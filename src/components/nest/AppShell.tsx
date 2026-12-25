import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  GraduationCap,
  HeartPulse,
  House,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useSaveSettings, useSettings, useUser } from "@/lib/nest/data";
import { isDark } from "@/lib/nest/theme";
import { AccountButtons } from "./Account";
import { Logo } from "./Logo";
import { QuickAdd } from "./QuickAdd";

type Path =
  | "/today" | "/diary" | "/memories" | "/study" | "/wellness" | "/habits"
  | "/goals" | "/vision" | "/calendar" | "/overview" | "/settings";

const SECTIONS: { to: Path; label: string; icon: LucideIcon; tabs?: { to: Path; label: string }[] }[] = [
  { to: "/today", label: "Home", icon: House },
  { to: "/diary", label: "Diary", icon: BookOpen, tabs: [{ to: "/diary", label: "Journal" }, { to: "/memories", label: "Memories" }] },
  { to: "/study", label: "Study", icon: GraduationCap },
  { to: "/wellness", label: "Wellness", icon: HeartPulse, tabs: [{ to: "/wellness", label: "Tracker" }, { to: "/habits", label: "Habits and routines" }] },
  { to: "/goals", label: "Goals", icon: Target, tabs: [{ to: "/goals", label: "Goals" }, { to: "/vision", label: "Vision boards" }] },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/overview", label: "Overview", icon: ChartNoAxesColumn },
  { to: "/settings", label: "Settings", icon: Settings },
];

const tabClass = "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[11px]";

function ThemeToggle() {
  const { settings } = useSettings();
  const save = useSaveSettings();
  const dark = isDark(settings.theme);
  return (
    <button
      type="button"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      disabled={save.isPending}
      onClick={() => save.mutate({ theme: dark ? "light" : "dark" })}
      className="grid size-10 shrink-0 place-items-center rounded-full border bg-card hover:bg-accent"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

function Avatar({ name, image }: { name: string; image: string | null | undefined }) {
  return image ? (
    <img src={image} alt="" className="size-9 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tone-blush font-display uppercase">
      {name.charAt(0)}
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [adding, setAdding] = useState(false);
  const [menu, setMenu] = useState(false);
  const user = useUser();
  const { settings } = useSettings();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const name = settings.display_name || user?.name || user?.email || "You";
  const current = SECTIONS.find((s) => s.to === path || s.tabs?.some((t) => t.to === path));

  return (
    <div className="min-h-dvh pb-24 lg:pb-10 lg:pl-60">
      <aside className="paper fixed top-4 bottom-4 left-4 z-30 hidden w-52 flex-col overflow-y-auto rounded-3xl p-3 lg:flex">
        <Link to="/today" className="px-2 py-2">
          <Logo />
        </Link>
        <nav aria-label="Sections" className="my-3 grid gap-0.5">
          {SECTIONS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              aria-current={current?.to === to ? "page" : undefined}
              className="flex items-center gap-3 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-3 border-t pt-3">
          <div className="flex items-center justify-between gap-2">
            <Link to="/settings" className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <Avatar name={name} image={user?.image} />
              <span className="truncate">{name}</span>
            </Link>
            <ThemeToggle />
          </div>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:scale-[1.03]"
          >
            <Plus className="size-4" /> Quick add
          </button>
          <AccountButtons />
        </div>
      </aside>

      <header className="flex items-center justify-between gap-3 border-b bg-card px-4 py-2 lg:hidden">
        <Link to="/today">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/settings" aria-label="Your profile">
            <Avatar name={name} image={user?.image} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {current?.tabs && (
          <nav aria-label={`${current.label} pages`} className="mb-6 flex flex-wrap gap-2">
            {current.tabs.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to}
                className="rounded-full border bg-card px-4 py-1.5 text-sm aria-[current=page]:border-primary aria-[current=page]:bg-tone-blush"
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        )}
        {children}
      </main>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {SECTIONS.slice(0, 2).map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} aria-current={current?.to === to ? "page" : undefined} className={`${tabClass} text-muted-foreground aria-[current=page]:text-rose-ink`}>
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
        <button
          type="button"
          aria-label="Quick add"
          onClick={() => setAdding(true)}
          className="mx-auto -mt-6 grid size-14 place-items-center rounded-full border-4 border-background bg-primary text-primary-foreground"
        >
          <Plus />
        </button>
        <Link to="/study" aria-current={current?.to === "/study" ? "page" : undefined} className={`${tabClass} text-muted-foreground aria-[current=page]:text-rose-ink`}>
          <GraduationCap className="size-5" />
          Study
        </Link>
        <button type="button" className={`${tabClass} text-muted-foreground`} onClick={() => setMenu(true)}>
          <Menu className="size-5" />
          More
        </button>
      </nav>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl">
          <SheetTitle className="font-display text-2xl">All your rooms</SheetTitle>
          <SheetDescription className="sr-only">Every section of daynest</SheetDescription>
          <div className="my-4 grid grid-cols-3 gap-3">
            {SECTIONS.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenu(false)}
                className="grid justify-items-center gap-1 rounded-2xl border p-3 text-sm aria-[current=page]:bg-tone-blush"
              >
                <Icon className="size-5" />
                {label}
              </Link>
            ))}
          </div>
          <AccountButtons />
        </SheetContent>
      </Sheet>

      <QuickAdd open={adding} onOpenChange={setAdding} />
    </div>
  );
}
