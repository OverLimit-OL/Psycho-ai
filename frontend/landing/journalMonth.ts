import { dateKey } from "./Dashboard";
import type { Page } from "./studio/pages";

export function readDay(value: string | null) {
  if (value && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) {
    const day = new Date(value + "T12:00:00");
    if (dateKey(day) === value) return day;
  }
  return new Date();
}

export function countWords(text: string) {
  return text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu)?.length ?? 0;
}

export function journalMonth(rows: Page[], selected: Date) {
  const year = selected.getFullYear(),
    month = selected.getMonth();
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  const days = Array.from(
    { length: new Date(year, month + 1, 0).getDate() },
    (_, i) => ({
      date: new Date(year, month, i + 1, 12),
      entries: [] as Page[],
      words: 0,
      moods: new Set<number>(),
    }),
  );
  const counts = [0, 0, 0, 0, 0];
  const periods = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0]);
  let entries = 0,
    words = 0,
    tagged = 0,
    active = 0,
    run = 0,
    longest = 0;
  for (const page of rows) {
    if (!(page.created >= start.getTime() && page.created < end.getTime()))
      continue;
    const time = new Date(page.created);
    const day = days[time.getDate() - 1];
    day.entries.push(page);
    entries++;
    const count = countWords(page.text);
    day.words += count;
    words += count;
    const mood = page.mood;
    if (
      mood === undefined ||
      !Number.isInteger(mood) ||
      mood < 0 ||
      mood >= counts.length
    )
      continue;
    tagged++;
    day.moods.add(mood);
    counts[mood]++;
    const hour = time.getHours();
    const slot = hour < 5 || hour >= 22 ? 3 : hour < 12 ? 0 : hour < 17 ? 1 : 2;
    periods[slot][mood]++;
  }
  for (const day of days) {
    if (!day.entries.length) {
      run = 0;
      continue;
    }
    day.entries.sort((a, b) => a.created - b.created);
    active++;
    longest = Math.max(longest, ++run);
  }
  return { days, entries, words, active, longest, counts, periods, tagged };
}
export type Month = ReturnType<typeof journalMonth>;
