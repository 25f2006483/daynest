import { Link, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { friendlyError, safeNext, useSession } from "@/lib/nest/auth";
import { supabase } from "@/lib/supabase";
import { AuthShell, Notice } from "./AuthShell";
import { PasswordField, passwordProblem } from "./PasswordField";

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function AuthScreen({ mode, next, error }: { mode: "login" | "register"; next: string | undefined; error: string | undefined }) {
  const router = useRouter();
  const session = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  const login = mode === "login";
  const target = safeNext(next);
  const back = () => `${window.location.origin}${target}`;

  async function run(action: () => Promise<void>) {
    setProblem("");
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      console.error(failure);
      setProblem("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const google = () =>
    run(async () => {
      const { error: failure } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: back() } });
      if (failure) setProblem(friendlyError(failure));
    });

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = login ? null : !name.trim() ? "Please add your name." : passwordProblem(password, confirm);
    if (invalid) return setProblem(invalid);
    void run(async () => {
      const credentials = { email: email.trim(), password };
      const { data, error: failure } = login
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp({ ...credentials, options: { data: { full_name: name.trim() }, emailRedirectTo: back() } });
      if (failure) setProblem(friendlyError(failure));
      else if (data.session) router.history.push(target);
      else setSent(credentials.email);
    });
  }

  const resend = () =>
    run(async () => {
      const { error: failure } = await supabase.auth.resend({ type: "signup", email: sent, options: { emailRedirectTo: back() } });
      if (failure) setProblem(friendlyError(failure));
    });

  return (
    <AuthShell title={login ? "Welcome home." : "Make yourself at home."}>
      {(problem || error) && <Notice bad>{problem || error}</Notice>}
      {session ? (
        <Button asChild size="lg" className="mt-6 w-full rounded-full">
          <Link to="/today">You're signed in — open daynest</Link>
        </Button>
      ) : sent ? (
        <>
          <Notice>Check {sent} for a link to confirm your email. If you already have an account, log in or reset your password.</Notice>
          <Button variant="outline" disabled={busy} onClick={() => void resend()} className="mt-4 rounded-full">
            Send the email again
          </Button>
        </>
      ) : (
        <>
          <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => void google()} className="mt-6 w-full rounded-full border-[#747775] bg-white text-[#1f1f1f] hover:bg-white hover:text-[#1f1f1f]">
            <GoogleMark /> Continue with Google
          </Button>
          <p className="my-4 text-center font-script text-xl text-muted-foreground">or with your email</p>
          <form onSubmit={submit} className="grid gap-3">
            {!login && (
              <div className="grid gap-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="h-11 bg-card" />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 bg-card" />
            </div>
            <PasswordField label="Password" value={password} onChange={setPassword} autoComplete={login ? "current-password" : "new-password"} meter={!login} />
            {!login && <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />}
            {login && (
              <Link to="/forgot-password" className="justify-self-end text-sm text-rose-ink underline">
                Forgot password?
              </Link>
            )}
            <Button type="submit" size="lg" disabled={busy} className="rounded-full">
              {busy ? "One moment…" : login ? "Log in" : "Create account"}
            </Button>
          </form>
        </>
      )}
      <p className="mt-6 text-sm">
        {login ? "New to daynest?" : "Already have a nest?"}{" "}
        <Link to={login ? "/register" : "/login"} className="font-medium text-rose-ink underline">
          {login ? "Create an account" : "Log in"}
        </Link>
      </p>
    </AuthShell>
  );
}
