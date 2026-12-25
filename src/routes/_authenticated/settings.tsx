import { createFileRoute, useRouter } from "@tanstack/react-router";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AccountButtons } from "@/components/nest/Account";
import { Field, selectClass } from "@/components/nest/fields";
import { LoadState, PageHeader, Paper } from "@/components/nest/Paper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { eraseEverything, exportEverything } from "@/lib/nest/account";
import { useSaveSettings, useSettings, useUser, type Settings } from "@/lib/nest/data";
import { DATE_FORMATS, fromKey, todayKey } from "@/lib/nest/dates";
import { pageHead } from "@/lib/nest/head";
import type { Theme } from "@/lib/nest/theme";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Settings", "Profile, theme, targets, notifications and your data."),
  component: SettingsPage,
});

function SettingsForm({ settings, fallbackName }: { settings: Settings; fallbackName: string }) {
  const save = useSaveSettings();
  const [name, setName] = useState(settings.display_name ?? fallbackName);
  const [theme, setTheme] = useState<Theme>(settings.theme);
  const [zone, setZone] = useState(settings.timezone);
  const [dateFormat, setDateFormat] = useState(settings.date_format);
  const [weekStart, setWeekStart] = useState(String(settings.week_starts_on));
  const [water, setWater] = useState(String(settings.water_goal_ml));
  const [sleep, setSleep] = useState(String(settings.sleep_goal));
  const [daily, setDaily] = useState(String(settings.study_goal_minutes));
  const [weekly, setWeekly] = useState(String(settings.study_week_goal_minutes));
  const zones = Intl.supportedValuesOf("timeZone");

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate(
      {
        display_name: name.trim() || null,
        theme,
        timezone: zone,
        date_format: dateFormat,
        week_starts_on: weekStart === "0" ? 0 : 1,
        water_goal_ml: Math.round(Number(water)),
        sleep_goal: Number(sleep),
        study_goal_minutes: Math.round(Number(daily)),
        study_week_goal_minutes: Math.round(Number(weekly)),
      },
      { onSuccess: () => toast.success("Settings saved.") },
    );
  }

  const number = (label: string, value: string, set: (v: string) => void, min: number, max: number, step: number) => (
    <Field label={label}>
      {(id) => <Input id={id} type="number" required min={min} max={max} step={step} value={value} onChange={(e) => set(e.target.value)} />}
    </Field>
  );
  const select = (label: string, value: string, set: (v: string) => void, options: [string, string][]) => (
    <Field label={label}>
      {(id) => (
        <select id={id} className={selectClass.replace("capitalize", "")} value={value} onChange={(e) => set(e.target.value)}>
          {options.map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
      )}
    </Field>
  );

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <Paper tape title="Profile and preferences">
        <div className="grid gap-4">
          <Field label="What should daynest call you?">
            {(id) => <Input id={id} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          {select("Theme", theme, (v) => setTheme(v as Theme), [["light", "Light"], ["dark", "Dark"], ["system", "System default"]])}
          {select("Timezone", zone, setZone, [["", "Same as this device"], ...zones.map((z): [string, string] => [z, z.replaceAll("_", " ")])])}
          {select("Date format", dateFormat, setDateFormat, DATE_FORMATS.map((f): [string, string] => [f, `${f} (${format(fromKey(todayKey()), f)})`]))}
          {select("Weeks start on", weekStart, setWeekStart, [["1", "Monday"], ["0", "Sunday"]])}
        </div>
      </Paper>
      <Paper title="Targets">
        <div className="grid gap-4 sm:grid-cols-2">
          {number("Daily study (min)", daily, setDaily, 0, 1440, 5)}
          {number("Weekly study (min)", weekly, setWeekly, 0, 10080, 5)}
          {number("Daily water (ml)", water, setWater, 250, 10000, 50)}
          {number("Nightly sleep (hours)", sleep, setSleep, 1, 16, 0.5)}
        </div>
        <Button type="submit" disabled={save.isPending} className="mt-6 w-full">
          Save settings
        </Button>
      </Paper>
    </form>
  );
}

function Preferences({ settings }: { settings: Settings }) {
  const save = useSaveSettings();

  async function setBrowser(on: boolean) {
    if (on) {
      const allowed = "Notification" in window && (await Notification.requestPermission()) === "granted";
      if (!allowed) {
        toast.error("This browser didn't allow notifications.");
        return;
      }
    }
    save.mutate({ notify_browser: on });
  }

  return (
    <>
      <Paper title="Notifications">
        <div className="grid gap-4">
          <Label className="flex items-center justify-between gap-3">
            Show due reminders on Home
            <Switch checked={settings.home_reminders} onCheckedChange={(on) => save.mutate({ home_reminders: on })} />
          </Label>
          <Label className="flex items-center justify-between gap-3">
            Browser pop-ups for reminders
            <Switch checked={settings.notify_browser} onCheckedChange={(on) => void setBrowser(on)} />
          </Label>
          <p className="text-sm text-muted-foreground">Pop-ups appear only while daynest is open in your browser.</p>
        </div>
      </Paper>
      <Paper title="Home page layout">
        <p className="mb-3 text-sm">Arrange widgets with “Customise my page” on Home.</p>
        <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate({ dashboard: null }, { onSuccess: () => toast.success("Default layout restored.") })}>
          Restore default layout
        </Button>
      </Paper>
    </>
  );
}

/** Build the file first, then download it straight from a tap, which phones require. */
function Export() {
  const [file, setFile] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  async function prepare() {
    setBusy(true);
    try {
      setFile(await exportEverything());
    } catch (error) {
      console.error(error);
      toast.error("The export failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function download(blob: Blob) {
    const name = `daynest-${todayKey()}.json`;
    const share = new File([blob], name, { type: blob.type });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [share] })) {
      try {
        await navigator.share({ files: [share], title: name });
        return;
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  return (
    <Paper title="Your data">
      <p className="mb-3 text-sm">A copy of everything you've written and logged, as a JSON file. Photos aren't included.</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={() => void prepare()}>
          {busy ? "Gathering…" : "Prepare my export"}
        </Button>
        {file && (
          <Button onClick={() => void download(file)}>
            <Download /> Download
          </Button>
        )}
      </div>
    </Paper>
  );
}

function DeleteAccount() {
  const user = useUser();
  const router = useRouter();
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);

  async function erase(event: FormEvent) {
    event.preventDefault();
    if (!user || word !== "DELETE") return;
    setBusy(true);
    try {
      await eraseEverything(user.id);
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;
      await supabase.auth.signOut({ scope: "local" });
      toast.success("Your account is deleted.");
      await router.navigate({ to: "/" });
    } catch (error) {
      console.error(error);
      toast.error("Not everything was deleted. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Paper title="Delete account">
      <form onSubmit={erase} className="grid gap-3">
        <p className="text-sm">This erases every record, every photo and your sign-in, for good.</p>
        <Field label="Type DELETE to confirm">
          {(id) => <Input id={id} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />}
        </Field>
        <Button type="submit" variant="destructive" disabled={busy || word !== "DELETE"}>
          {busy ? "Deleting…" : "Delete my account"}
        </Button>
      </form>
    </Paper>
  );
}

function SettingsPage() {
  const user = useUser();
  const query = useSettings();
  return (
    <>
      <PageHeader kicker="make it yours" title="Settings" />
      <LoadState queries={[query]} />
      {query.isSuccess && (
        <SettingsForm
          // Re-read the form when the theme is flipped from the navigation.
          key={query.settings.theme}
          settings={query.settings}
          fallbackName={user?.name ?? ""}
        />
      )}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Paper title="Account and password">
          <p className="mb-1 break-words">
            Signed in as <strong>{user?.email ?? user?.name}</strong>
          </p>
          <p className="mb-4 text-sm text-muted-foreground">Change your password or sign out here.</p>
          <AccountButtons />
        </Paper>
        {query.isSuccess && <Preferences settings={query.settings} />}
        <Export />
        <DeleteAccount />
      </div>
    </>
  );
}
