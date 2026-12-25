export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/favicon.svg" alt="" className="size-9 -rotate-3" />
      <span className="font-display text-2xl font-semibold italic tracking-tight">daynest</span>
    </span>
  );
}
