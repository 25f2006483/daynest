import { createClient } from "@supabase/supabase-js";

import type { Database } from "./supabase-types";

const url = import.meta.env["VITE_SUPABASE_URL"];
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

export const configured = Boolean(url && key);

// The publishable key is meant for the browser; row-level security protects the data.
export const supabase = createClient<Database>(url || "http://localhost", key || "missing");
