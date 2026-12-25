import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { getSession, subscribe } from "@/lib/nest/auth";
import { configured } from "@/lib/supabase";
import { getRouter } from "./router";
import "./styles.css";

const router = getRouter();

// When the signed-in person changes, drop their cached data and re-check protected pages.
let userId = getSession()?.user.id;
subscribe(() => {
  const next = getSession()?.user.id;
  if (next === userId) return;
  if (userId) router.options.context.queryClient.clear();
  userId = next;
  void router.invalidate();
});

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    {configured ? (
      <RouterProvider router={router} />
    ) : (
      <p style={{ padding: 32 }}>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then rebuild. See README.md.</p>
    )}
  </StrictMode>,
);
