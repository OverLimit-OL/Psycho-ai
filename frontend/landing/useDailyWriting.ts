import { useEffect, useState } from "react";
import { loadPages } from "./studio/pages";

const day = (time: number) => new Date(time).toDateString();

// Only a successful save time crosses tabs. Journal text stays in IndexedDB.
export function useDailyWriting(enabled: boolean) {
  const [activity, setActivity] = useState({ wroteToday: false, streak: 0 });
  useEffect(() => {
    if (!enabled) return;
    const days = new Set<string>();
    let alive = true,
      timer = 0,
      cleared = false;
    let today = day(Date.now());
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("psychoai-writing-day")
        : null;
    function refresh() {
      const cursor = new Date();
      today = cursor.toDateString();
      const wroteToday = days.has(today);
      // Yesterday's streak remains available until today's writing window closes.
      cursor.setHours(12, 0, 0, 0);
      if (!wroteToday) cursor.setDate(cursor.getDate() - 1);
      let streak = 0;
      while (days.has(cursor.toDateString())) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      }
      setActivity({ wroteToday, streak });
    }
    function update(time: number) {
      if (!time) {
        cleared = true;
        days.clear();
      } else {
        if (days.has(day(time)) && today === day(Date.now())) return false;
        days.add(day(time));
      }
      refresh();
      return true;
    }
    function saved(event: Event) {
      const time = (event as CustomEvent<number>).detail;
      if (update(time)) channel?.postMessage(time);
    }
    async function restore() {
      try {
        const rows = await loadPages();
        if (!alive || cleared) return;
        for (const p of rows) {
          const time =
            p.writtenAt ?? (p.text.trim() || p.title.trim() ? p.created : 0);
          if (time) days.add(day(time));
          for (const prior of p.priorWritingDays ?? []) days.add(day(prior));
        }
        refresh();
      } catch {
        /* A storage failure should not block the workspace. */
      }
    }
    function schedule() {
      clearTimeout(timer);
      const now = new Date();
      if (today !== now.toDateString()) refresh();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(schedule, midnight.getTime() - now.getTime());
    }
    if (channel) channel.onmessage = (e) => update(e.data);
    window.addEventListener("journal-writing", saved);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("pageshow", schedule);
    void restore();
    schedule();
    return () => {
      alive = false;
      clearTimeout(timer);
      channel?.close();
      window.removeEventListener("journal-writing", saved);
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("pageshow", schedule);
    };
  }, [enabled]);
  return activity;
}
