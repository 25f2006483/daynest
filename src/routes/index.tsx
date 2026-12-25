import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";

import { Logo } from "@/components/nest/Logo";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/nest/auth";
import flatlay from "@/assets/journal-flatlay.jpg";
import corner from "@/assets/study-corner.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "daynest — a little home for every part of you" },
      {
        name: "description",
        content: "A personal life planner for studies, routines, wellness, memories, journaling and goals.",
      },
      { property: "og:title", content: "daynest — a little home for every part of you" },
      {
        property: "og:description",
        content: "A personal life planner for studies, routines, wellness, memories, journaling and goals.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

const ROOMS = [
  { title: "Diary and memories", text: "Pages with moods and photos, and a scrapbook of days worth keeping.", tone: "bg-tone-lilac" },
  { title: "Study planner", text: "Subjects, deadlines and the focus time you put in.", tone: "bg-tone-sage" },
  { title: "Habits and wellness", text: "Gentle streaks, routines, sleep, water and mood.", tone: "bg-tone-blush" },
  { title: "Goals and vision boards", text: "Dreams broken into small steps, pinned where you can see them.", tone: "bg-tone-butter" },
  { title: "One calendar", text: "Events, due dates and diary pages together, with weekly and monthly views.", tone: "bg-tone-sky" },
];

function AuthActions() {
  const session = useSession();
  if (session) {
    return (
      <Button asChild size="lg" className="rounded-full">
        <Link to="/today">Open my daynest</Link>
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg" className="rounded-full">
        <Link to="/register">Create account</Link>
      </Button>
      <Button asChild size="lg" variant="outline" className="rounded-full bg-card">
        <Link to="/login">Log in</Link>
      </Button>
    </div>
  );
}

function Welcome() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <header className="flex items-center justify-between border-b pb-4">
        <Logo />
        <p className="hidden font-script text-2xl text-rose-ink sm:block">your life, in one cosy place</p>
      </header>

      <main>
        <section className="grid items-center gap-12 py-12 lg:grid-cols-2 lg:py-20">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <p className="font-script text-3xl text-rose-ink">daynest</p>
            <h1 className="mt-2 text-5xl leading-[1.05] font-medium sm:text-7xl">
              A little home for <em className="text-rose-ink">every part</em> of you.
            </h1>
            <p className="my-7 max-w-md text-lg text-muted-foreground">
              Plan your studies, keep your rituals, write your diary and hold on to the good days.
            </p>
            <AuthActions />
          </motion.div>

          <div className="relative mx-auto w-full max-w-md pb-16">
            <figure className="paper tape w-4/5 -rotate-3 rounded-sm p-3 pb-10">
              <img
                src={flatlay}
                alt="An open journal with pressed flowers, a fountain pen and a cup of tea"
                width={880}
                height={1100}
                fetchPriority="high"
                className="aspect-[4/5] w-full object-cover"
              />
            </figure>
            <figure className="paper tape absolute right-0 bottom-0 w-1/2 rotate-6 rounded-sm p-2 pb-8">
              <img
                src={corner}
                alt="A sunlit study corner with stacked books and flowers"
                width={880}
                height={1100}
                className="aspect-[4/5] w-full object-cover"
              />
            </figure>
          </div>
        </section>

        <section aria-labelledby="rooms" className="border-t py-12">
          <h2 id="rooms" className="mb-8 text-3xl sm:text-4xl">
            Inside your daynest
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {ROOMS.map((room, index) => (
              <motion.article
                key={room.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.07 }}
                className={`rounded-2xl p-5 ${room.tone} ${index % 2 ? "rotate-1" : "-rotate-1"}`}
              >
                <h3 className="mb-2 text-xl">{room.title}</h3>
                <p className="text-sm">{room.text}</p>
              </motion.article>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t py-6 text-center font-script text-xl text-muted-foreground">
        daynest · a little home for every part of you
      </footer>
    </div>
  );
}
