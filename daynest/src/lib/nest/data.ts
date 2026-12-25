/**
 * Every read and write goes to the cloud database as the signed-in user; row-level
 * security limits each request to that user's own rows.
 */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import type { Database } from "@/lib/supabase-types";
import { useUser } from "./auth";
import type { WeekStart } from "./dates";
import type { Theme } from "./theme";

type Tables = Database["public"]["Tables"];
export type TableName = Exclude<keyof Tables, "user_settings">;
export type Row<T extends keyof Tables> = Tables[T]["Row"];
export type NewRow<T extends keyof Tables> = Tables[T]["Insert"];
export type RowPatch<T extends keyof Tables> = Tables[T]["Update"];

export interface RowsOptions {
  order?: string;
  ascending?: boolean;
  dateColumn?: string;
  from?: string;
  to?: string;
}

// The generated client cannot type a table name held in a variable, so the helpers
// borrow one table's builder and restore the real row type on the way out.
const table = (name: TableName) => supabase.from(name as "events");

// These hold one row per day and have no created_at column.
const DAY_LOGS: ReadonlySet<TableName> = new Set(["habit_logs", "routine_step_logs", "wellness_logs"]);

async function fetchAll<T extends TableName>(name: T, options: RowsOptions): Promise<Row<T>[]> {
  const rows: unknown[] = [];
  const ascending = options.ascending ?? true;
  const order = options.order ?? (DAY_LOGS.has(name) ? "log_date" : "created_at");
  // Keep reading until a page comes back empty: the API caps each response.
  for (;;) {
    let query = table(name)
      .select("*")
      .order(order as "created_at", { ascending })
      .order("id", { ascending });
    const column = options.dateColumn as "event_date" | undefined;
    if (column && options.from) query = query.gte(column, options.from);
    if (column && options.to) query = query.lte(column, options.to);
    const { data, error } = await query.range(rows.length, rows.length + 999);
    if (error) throw error;
    if (data.length === 0) break;
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows as Row<T>[];
}

export { useUser };

export function useRows<T extends TableName>(name: T, options: RowsOptions = {}) {
  const userId = useUser()?.id;
  return useQuery({
    queryKey: ["nest", userId, name, options],
    queryFn: () => fetchAll(name, options),
    enabled: !!userId,
  });
}

const PAGE = 12;

export interface PageFilters {
  search: string;
  date?: string | null;
  favorite?: boolean;
  tag?: string | null;
  category?: string | null;
}

/** Newest-first pages for the lists that keep growing, with search and filters. */
export function usePagedRows<T extends "journal_entries" | "memories">(
  name: T,
  dateColumn: "entry_date" | "memory_date",
  textColumns: readonly string[],
  filters: PageFilters,
) {
  const userId = useUser()?.id;
  const term = filters.search.replace(/[%,()\\*_"]/g, " ").trim();
  return useInfiniteQuery({
    queryKey: ["nest", userId, name, "paged", term, filters],
    enabled: !!userId,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      let query = supabase
        .from(name as "journal_entries")
        .select("*")
        .order(dateColumn as "entry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id");
      if (term) query = query.or(textColumns.map((c) => `${c}.ilike.%${term}%`).join(","));
      if (filters.date) query = query.eq(dateColumn as "entry_date", filters.date);
      if (filters.favorite) query = query.eq("is_favorite", true);
      if (filters.category) query = query.eq("category", filters.category);
      if (filters.tag) query = query.contains("tags", [filters.tag]);
      const { data, error } = await query.range(pageParam, pageParam + PAGE - 1);
      if (error) throw error;
      return data as unknown as Row<T>[];
    },
    getNextPageParam: (last, pages) =>
      last.length < PAGE ? undefined : pages.reduce((sum, page) => sum + page.length, 0),
  });
}

function useNestMutation<V>(run: (input: V) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    // Sections share data (calendar, overview, today), so refresh all of it.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["nest"] }),
    onError: (error) => {
      console.error(error);
      toast.error("That didn't save. Please try again.");
    },
  });
}

export function useAdd<T extends TableName>(name: T) {
  return useNestMutation(async (row: NewRow<T>) => {
    const { error } = await table(name).insert(row as NewRow<"events">);
    if (error) throw error;
  });
}

export function useEdit<T extends TableName>(name: T) {
  return useNestMutation(async ({ id, patch }: { id: string; patch: RowPatch<T> }) => {
    const { error } = await table(name)
      .update(patch as RowPatch<"events">)
      .eq("id", id);
    if (error) throw error;
  });
}

export function useRemove(name: TableName) {
  return useNestMutation(async (id: string) => {
    const { error } = await table(name).delete().eq("id", id);
    if (error) throw error;
  });
}

export type DashboardWidget = { id: string; size: "small" | "medium" | "large" | "full"; hidden: boolean };

export type Settings = Pick<
  Row<"user_settings">,
  | "display_name"
  | "sleep_goal"
  | "study_goal_minutes"
  | "study_week_goal_minutes"
  | "water_goal_ml"
  | "timezone"
  | "date_format"
  | "cover_path"
  | "notify_browser"
  | "home_reminders"
> & { week_starts_on: WeekStart; theme: Theme; dashboard: DashboardWidget[] | null };

const DEFAULT_SETTINGS: Settings = {
  display_name: null,
  week_starts_on: 1,
  sleep_goal: 8,
  study_goal_minutes: 60,
  study_week_goal_minutes: 420,
  water_goal_ml: 2000,
  theme: "system",
  timezone: "",
  date_format: "d MMM yyyy",
  dashboard: null,
  cover_path: null,
  notify_browser: false,
  home_reminders: true,
};

export function useSettings() {
  const userId = useUser()?.id;
  const query = useQuery({
    queryKey: ["nest", userId, "user_settings"],
    enabled: !!userId,
    queryFn: async (): Promise<Settings> => {
      const { data, error } = await supabase.from("user_settings").select("*").maybeSingle();
      if (error) throw error;
      if (!data) return DEFAULT_SETTINGS;
      return {
        ...data,
        week_starts_on: data.week_starts_on === 0 ? 0 : 1,
        theme: data.theme as Theme,
        dashboard: Array.isArray(data.dashboard) ? (data.dashboard as DashboardWidget[]) : null,
      };
    },
  });
  return { ...query, settings: query.data ?? DEFAULT_SETTINGS };
}

/** Saves only the settings passed, leaving the rest as they were. */
export function useSaveSettings() {
  return useNestMutation(async (values: Partial<Settings>) => {
    const { error } = await supabase
      .from("user_settings")
      .upsert(values, { onConflict: "user_id" });
    if (error) throw error;
  });
}

export function useSaveReflection() {
  return useNestMutation(async (input: { month: string; body: string }) => {
    const { error } = await supabase
      .from("reflections")
      .upsert(input, { onConflict: "user_id,month" });
    if (error) throw error;
  });
}

export type WellnessPatch = Omit<NewRow<"wellness_logs">, "log_date" | "user_id" | "id">;

/** One check-in per day: only the fields passed are changed. */
export function useSaveWellness() {
  return useNestMutation(async ({ date, patch }: { date: string; patch: WellnessPatch }) => {
    const { error } = await supabase
      .from("wellness_logs")
      .upsert({ ...patch, log_date: date }, { onConflict: "user_id,log_date" });
    if (error) throw error;
  });
}

/** Ticks or unticks one habit or routine step for one day. */
export function useToggleTick() {
  return useNestMutation(
    async (input: {
      kind: "habit" | "step";
      itemId: string;
      date: string;
      logId: string | undefined;
    }) => {
      const name = input.kind === "habit" ? "habit_logs" : "routine_step_logs";
      if (input.logId) {
        const { error } = await table(name).delete().eq("id", input.logId);
        if (error) throw error;
        return;
      }
      const { error } =
        input.kind === "habit"
          ? await supabase
              .from("habit_logs")
              .insert({ habit_id: input.itemId, log_date: input.date })
          : await supabase
              .from("routine_step_logs")
              .insert({ step_id: input.itemId, log_date: input.date });
      if (error) throw error;
    },
  );
}
