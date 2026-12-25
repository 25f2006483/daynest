import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/nest/AppShell";
import { authReady, getSession } from "@/lib/nest/auth";
import { useRows, useSettings } from "@/lib/nest/data";
import { setDatePreferences, todayKey } from "@/lib/nest/dates";
import { applyTheme } from "@/lib/nest/theme";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ location }) => {
    await authReady;
    if (!getSession()) {
      throw redirect({ to: "/login", search: { next: location.pathname } });
    }
  },
  component: Home,
});

const opening = <p className="p-10 text-center font-script text-2xl">Opening your daynest…</p>;

/** Shows today's reminders as a browser notification while daynest is open, if asked to. */
function ReminderNotifier({ enabled }: { enabled: boolean }) {
  const today = todayKey();
  const events = useRows("events", { dateColumn: "event_date", from: today, to: today });
  useEffect(() => {
    if (!enabled || !("Notification" in window)) return;
    const check = () => {
      if (Notification.permission !== "granted") return;
      const now = new Date().toTimeString().slice(0, 5);
      for (const event of events.data ?? []) {
        const key = `daynest-notified-${event.id}-${today}`;
        if (event.kind !== "reminder" || event.done_on || sessionStorage.getItem(key)) continue;
        if (event.start_time && event.start_time.slice(0, 5) > now) continue;
        sessionStorage.setItem(key, "1");
        try {
          new Notification("daynest reminder", { body: event.title });
        } catch {
          // Some phone browsers only allow notifications from installed apps.
          toast(`Reminder: ${event.title}`);
        }
      }
    };
    check();
    const timer = window.setInterval(check, 30_000);
    return () => window.clearInterval(timer);
  }, [enabled, events.data, today]);
  return null;
}

function Home() {
  const { settings, isLoading } = useSettings();
  setDatePreferences(settings.timezone, settings.date_format);

  useEffect(() => {
    if (!isLoading) return applyTheme(settings.theme);
    return undefined;
  }, [settings.theme, isLoading]);

  if (isLoading) return opening;
  return (
    <AppShell>
      <ReminderNotifier enabled={settings.notify_browser} />
      {/* Remount when the clock or date style changes so every page recalculates. */}
      <Outlet key={`${settings.timezone}|${settings.date_format}`} />
    </AppShell>
  );
}
