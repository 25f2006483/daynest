/** Shared Recharts styling so tooltips and axes follow both themes. */
export const axis = {
  tickLine: false,
  axisLine: false,
  fontSize: 11,
  tick: { fill: "var(--muted-foreground)" },
} as const;

export const tooltip = {
  contentStyle: {
    background: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    color: "var(--foreground)",
  },
  cursor: { fill: "var(--muted)", opacity: 0.6 },
} as const;
