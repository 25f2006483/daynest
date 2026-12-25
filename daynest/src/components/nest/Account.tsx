import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";

export function AccountButtons() {
  const router = useRouter();
  const [problem, setProblem] = useState("");

  async function signOut() {
    // This device only; other devices stay signed in.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setProblem(error.message);
    else await router.navigate({ to: "/" });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="outline" size="sm">
        <Link to="/reset-password">Change password</Link>
      </Button>
      <Button variant="ghost" size="sm" onClick={() => void signOut()}>
        Sign out
      </Button>
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}
