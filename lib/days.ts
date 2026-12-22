// Calendar-day helpers in the user's own time zone.
// toISOString() gives the UTC date, which flips in the early evening in the US
// and used to break streaks for anyone practising after dinner.

export function localDay(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Whole calendar days from one YYYY-MM-DD to another. Immune to daylight saving. */
export function daysBetween(from: string, to: string): number {
  const utc = (day: string) => {
    const [y, m, d] = day.slice(0, 10).split("-").map(Number);
    return Date.UTC(y!, m! - 1, d!);
  };
  return Math.round((utc(to) - utc(from)) / 86400000);
}

/** The streak to show today: it survives until a full day is missed. */
export function currentStreak(streak: number, lastActive: string, today = localDay()): number {
  if (!lastActive) return 0;
  return daysBetween(lastActive, today) <= 1 ? streak : 0;
}

/** The streak after practising today. */
export function nextStreak(streak: number, lastActive: string, today = localDay()): number {
  if (!lastActive) return 1;
  const gap = daysBetween(lastActive, today);
  if (gap <= 0) return Math.max(1, streak);
  return gap === 1 ? streak + 1 : 1;
}
