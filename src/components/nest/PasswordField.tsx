import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const MIN_PASSWORD = 8;

/** Why a new password isn't acceptable yet, or null when it is. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return "Use at least one letter and one number.";
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}

function strength(password: string): [number, string] {
  let score = 0;
  if (password.length >= MIN_PASSWORD) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^a-z0-9]/i.test(password)) score++;
  return [score, ["Too short", "Fair", "Good", "Strong", "Very strong"][score] ?? ""];
}

export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  meter = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  meter?: boolean;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [score, word] = strength(value);
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} type={shown ? "text" : "password"} required autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 bg-card pr-11" />
        <button type="button" onClick={() => setShown(!shown)} aria-label={`${shown ? "Hide" : "Show"} ${label.toLowerCase()}`} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground">
          {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {meter && value && (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          <span aria-hidden="true">{"●".repeat(score)}{"○".repeat(4 - score)} </span>
          Strength: {word}. At least {MIN_PASSWORD} characters with a letter and a number.
        </p>
      )}
    </div>
  );
}
