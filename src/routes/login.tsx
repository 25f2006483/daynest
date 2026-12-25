import { createFileRoute } from "@tanstack/react-router";

import { AuthScreen } from "@/components/nest/AuthScreen";
import { authSearch } from "@/lib/nest/auth-search";
import { pageHead } from "@/lib/nest/head";

export const Route = createFileRoute("/login")({
  validateSearch: authSearch,
  head: () => pageHead("Log in", "Log in to your private daynest."),
  component: Login,
});

function Login() {
  const { next, error, error_description: description } = Route.useSearch();
  return (
    <AuthScreen
      mode="login"
      next={next}
      error={error ? (description ?? "Sign-in didn't complete. Please try again.") : undefined}
    />
  );
}
