import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function Paper({
  children,
  className = "",
  tape = false,
  title,
  action,
}: {
  children: ReactNode;
  className?: string;
  tape?: boolean;
  title?: string;
  action?: ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`paper min-w-0 rounded-2xl p-5 sm:p-6 ${tape ? "tape" : ""} ${className}`}
    >
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title && <h2 className="text-xl font-medium">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </motion.section>
  );
}

export function PageHeader({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="font-script text-2xl text-rose-ink">{kicker}</p>
        <h1 className="text-4xl font-medium sm:text-5xl">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed p-5 text-center font-script text-xl text-muted-foreground">
      {children}
    </p>
  );
}

/** Says when a section is still loading or could not be read, so blank never means "nothing". */
export function LoadState({
  queries,
}: {
  queries: { isLoading: boolean; isError: boolean; refetch: () => unknown }[];
}) {
  if (queries.some((q) => q.isError)) {
    return (
      <div role="alert" className="mb-6 flex items-center gap-3 rounded-xl bg-secondary p-4 text-sm">
        Some of your pages couldn't be loaded.
        <Button size="sm" variant="outline" onClick={() => queries.forEach((q) => q.refetch())}>
          Try again
        </Button>
      </div>
    );
  }
  if (queries.some((q) => q.isLoading)) {
    return <p className="mb-4 font-script text-xl text-muted-foreground">Turning the pages…</p>;
  }
  return null;
}

export function DeleteButton({ what, onConfirm }: { what: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Delete ${what}`} className="shrink-0">
          <Trash2 className="text-muted-foreground" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {what}?</AlertDialogTitle>
          <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
