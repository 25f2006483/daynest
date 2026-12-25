import { createFileRoute } from "@tanstack/react-router";

import { AuthScreen } from "@/components/nest/AuthScreen";
import { authSearch } from "@/lib/nest/auth-search";
import { pageHead } from "@/lib/nest/head";

export const Route = createFileRoute("/register")({
  validateSearch: authSearch,
  head: () => pageHead("Create account", "Make your own private daynest."),
  component: Register,
});

function Register() {
  const { next, error, error_description: description } = Route.useSearch();
  return (
    <AuthScreen
      mode="register"
      next={next}
      error={error ? (description ?? "Sign-up didn't complete. Please try again.") : undefined}
    />
  );
}
