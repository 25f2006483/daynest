import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

import corner from "@/assets/study-corner.jpg";
import { Logo } from "./Logo";

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="hidden p-8 lg:block">
        <figure className="paper tape h-full -rotate-1 rounded-sm p-3 pb-16">
          <img src={corner} alt="A sunlit study corner with books and flowers" className="h-[calc(100dvh-10rem)] w-full object-cover" />
          <figcaption className="mt-3 text-center font-script text-3xl">a little home for every part of you</figcaption>
        </figure>
      </div>
      <main className="flex items-center justify-center px-5 py-10">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <Link to="/">
            <Logo />
          </Link>
          <p className="mt-1 font-script text-xl text-muted-foreground">a little home for every part of you</p>
          <h1 className="mt-8 text-4xl font-medium">{title}</h1>
          {children}
        </motion.div>
      </main>
    </div>
  );
}

export function Notice({ children, bad = false }: { children: ReactNode; bad?: boolean }) {
  return (
    <p role={bad ? "alert" : "status"} className={`mt-4 rounded-xl bg-secondary p-3 text-sm ${bad ? "text-destructive" : ""}`}>
      {children}
    </p>
  );
}
