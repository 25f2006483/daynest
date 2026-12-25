/** Export and erase everything one person has saved. Row-level security limits both to them. */
import { supabase } from "@/lib/supabase";

const TABLES = [
  "user_settings", "journal_entries", "memories", "habits", "habit_logs", "routines",
  "routine_steps", "routine_step_logs", "subjects", "topics", "study_tasks", "study_sessions",
  "wellness_logs", "activities", "goals", "goal_steps", "vision_boards", "vision_items",
  "events", "reflections",
] as const;

const BUCKET = "nest-photos";

export async function exportEverything(): Promise<Blob> {
  const result: Record<string, unknown[]> = {};
  for (const name of TABLES) {
    const rows: unknown[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from(name as "events")
        .select("*")
        .order((name === "user_settings" ? "user_id" : "id") as "id")
        .range(rows.length, rows.length + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    result[name] = rows;
  }
  return new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...result }, null, 2)], {
    type: "application/json",
  });
}

export async function eraseEverything(userId: string): Promise<void> {
  // Photos first: if this fails the records still point at them and it can be retried.
  for (;;) {
    const { data, error } = await supabase.storage.from(BUCKET).list(userId, { limit: 100 });
    if (error) throw error;
    if (data.length === 0) break;
    const removed = await supabase.storage.from(BUCKET).remove(data.map((f) => `${userId}/${f.name}`));
    if (removed.error) throw removed.error;
    if (removed.data.length === 0) throw new Error("Photos could not be removed");
  }
  for (const name of TABLES) {
    const { error } = await supabase.from(name as "events").delete().eq("user_id", userId);
    if (error) throw error;
  }
}
