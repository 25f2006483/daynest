import { describe, expect, it } from "vitest";

import { dayOf } from "@/lib/nest/dates";
import { completionRate, goalPercent, habitStreak, sleepHours } from "@/lib/nest/progress";

const daily = { frequency: "daily", days: [0, 1, 2, 3, 4, 5, 6], weekly_target: 3 };

describe("habit streaks", () => {
  it("counts daily days in a row and leaves an unticked today open", () => {
    expect(habitStreak(daily, ["2026-12-22", "2026-12-23"], "2026-12-24")).toBe(2);
    expect(habitStreak(daily, ["2026-12-21", "2026-12-23"], "2026-12-24")).toBe(1);
  });

  it("skips days a custom habit isn't scheduled on", () => {
    // Monday, Wednesday, Friday: 18th is a Friday, 21st a Monday, 23rd a Wednesday.
    const habit = { ...daily, frequency: "custom", days: [1, 3, 5] };
    expect(habitStreak(habit, ["2026-12-18", "2026-12-21", "2026-12-23"], "2026-12-24")).toBe(3);
  });

  it("counts weeks that met a times-a-week target", () => {
    const habit = { ...daily, frequency: "weekly", weekly_target: 2 };
    const logs = ["2026-12-08", "2026-12-10", "2026-12-15", "2026-12-17", "2026-12-22"];
    expect(habitStreak(habit, logs, "2026-12-24")).toBe(2);
  });
});

describe("completion rate", () => {
  it("measures against what each habit asked for", () => {
    const week = ["21", "22", "23", "24"].map((d) => `2026-12-${d}`);
    const habits = [{ ...daily, id: "a", since: "2026-12-01" }];
    const logs = [
      { habit_id: "a", log_date: "2026-12-21" },
      { habit_id: "a", log_date: "2026-12-22" },
    ];
    expect(completionRate(habits, logs, week)).toBe(50);
    expect(completionRate([], [], week)).toBeNull();
  });
});

describe("sleep, goals and time zones", () => {
  it("measures sleep across midnight", () => {
    expect(sleepHours("23:00", "06:30")).toBe(7.5);
    expect(sleepHours("", "06:30")).toBeNull();
  });

  it("follows milestones, and a finished goal is complete", () => {
    const steps = [{ completed_on: "2026-12-01" }, { completed_on: null }];
    expect(goalPercent({ completed_on: null }, steps)).toBe(50);
    expect(goalPercent({ completed_on: "2026-12-24" }, steps)).toBe(100);
  });

  it("uses the person's own calendar day", () => {
    expect(dayOf("2026-12-24T20:00:00Z", "Asia/Kolkata")).toBe("2026-12-25");
    expect(dayOf("2026-12-24T20:00:00Z", "America/New_York")).toBe("2026-12-24");
  });
});
