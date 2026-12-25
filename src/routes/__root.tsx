import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Link, Outlet } from "@tanstack/react-router";
import { MotionConfig } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="text-3xl">{title}</h1>
        <p className="mt-2 text-muted-foreground">{text}</p>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [{ title: "daynest" }] }),
  component: Root,
  notFoundComponent: () => <Message title="Page not found" text="That page doesn't exist." />,
  errorComponent: () => <Message title="This page didn't load" text="Please refresh and try again." />,
});

function Root() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <HeadContent />
      <MotionConfig reducedMotion="user">
        <Outlet />
      </MotionConfig>
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
