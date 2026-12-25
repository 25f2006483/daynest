import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { AuthShell, Notice } from "@/components/nest/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { friendlyError } from "@/lib/nest/auth";
import { pageHead } from "@/lib/nest/head";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/forgot-password")({
  head: () => pageHead("Forgot password", "Get a link to choose a new password."),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) setProblem(friendlyError(error));
    else setMessage("If that email has an account, a reset link is on its way.");
  }

  return (
    <AuthShell title="Forgot your password?">
      {problem && <Notice bad>{problem}</Notice>}
      {message ? (
        <Notice>{message}</Notice>
      ) : (
        <form onSubmit={submit} className="mt-6 grid gap-3">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 bg-card" />
          <Button type="submit" size="lg" disabled={busy} className="rounded-full">
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
      <Link to="/login" className="mt-6 inline-block text-sm text-rose-ink underline">
        Back to log in
      </Link>
    </AuthShell>
  );
}
