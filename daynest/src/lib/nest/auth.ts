import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import { supabase } from "@/lib/supabase";

let session: Session | null = null;
const listeners = new Set<() => void>();

function set(next: Session | null) {
  session = next;
  listeners.forEach((listener) => listener());
}

/** Resolves once a remembered session (or one from an email or Google link) has been read. */
export const authReady: Promise<void> = supabase.auth.getSession().then(({ data }) => set(data.session));
supabase.auth.onAuthStateChange((_event, next) => set(next));

export const getSession = () => session;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSession = () => useSyncExternalStore(subscribe, getSession);

export interface NestUser {
  id: string;
  email: string | undefined;
  name: string | undefined;
  image: string | undefined;
}

export function useUser(): NestUser | undefined {
  const user = useSession()?.user;
  if (!user) return undefined;
  const meta = user.user_metadata as { full_name?: string; name?: string; avatar_url?: string };
  return { id: user.id, email: user.email, name: meta.full_name ?? meta.name, image: meta.avatar_url };
}

/** Only ever return to a page inside daynest. */
export const safeNext = (next: string | undefined): string =>
  next?.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/today";

export function friendlyError(error: { message: string; code?: string | undefined }): string {
  if (error.code === "invalid_credentials") return "That email and password don't match.";
  if (error.code === "email_not_confirmed") return "Please confirm your email first. Check your inbox.";
  if (error.code?.includes("rate_limit")) return "Too many tries. Please wait a little and try again.";
  return error.message;
}
