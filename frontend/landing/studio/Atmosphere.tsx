import { useEffect, useState } from "react";
import { JournalSky } from "../DeskDetails";
import { dayPeriod } from "../moodPrompts";

const now = () => dayPeriod(new Date().getHours());
export function Atmosphere() {
  const [period, setPeriod] = useState<ReturnType<typeof dayPeriod>>(now);
  const [previous, setPrevious] = useState<typeof period>();
  useEffect(() => {
    let timer: number;
    const tick = () => {
      clearTimeout(timer);
      const date = new Date();
      const next = dayPeriod(date.getHours());
      timer = window.setTimeout(tick, 60000 - (date.getTime() % 60000));
      if (next !== period) {
        setPrevious(period);
        setPeriod(next);
      }
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [period]);
  return (
    <div className="journal-air" aria-hidden="true">
      <JournalSky period={period} />
      {previous && (
        <div
          className="old-sky"
          key={previous}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setPrevious(undefined);
          }}
        >
          <JournalSky period={previous} />
        </div>
      )}
    </div>
  );
}
