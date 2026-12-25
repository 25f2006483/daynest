import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { AuthShell, Notice } from "@/components/nest/AuthShell";
import { PasswordField, passwordProblem } from "@/components/nest/PasswordField";
import { Button } from "@/components/ui/button";
import { authReady, friendlyError, useSession } from "@/lib/nest/auth";
import { pageHead } from "@/lib/nest/head";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  beforeLoad: () => authReady,
  head: () => pageHead("New password", "Choose a new password."),
  component: ResetPassword,
});

function ResetPassword() {
  const session = useSession();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = passwordProblem(password, confirm);
    if (invalid) return setProblem(invalid);
    setBusy(true);
    setProblem("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setProblem(friendlyError(error));
    else setSaved(true);
  }

  return (
    <AuthShell title="Choose a new password">
      {problem && <Notice bad>{problem}</Notice>}
      {!session ? (
        <>
          <Notice bad>This link has expired or was already used.</Notice>
          <Link to="/forgot-password" className="mt-4 inline-block text-rose-ink underline">
            Send me a new one
          </Link>
        </>
      ) : saved ? (
        <>
          <Notice>Your password is changed.</Notice>
          <Button asChild className="mt-4 rounded-full">
            <Link to="/today">Open my daynest</Link>
          </Button>
        </>
      ) : (
        <form onSubmit={submit} className="mt-6 grid gap-3">
          <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" meter />
          <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          <Button type="submit" size="lg" disabled={busy} className="rounded-full">
            {busy ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
