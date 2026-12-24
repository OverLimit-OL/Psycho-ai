import { useMemo, useState } from "react";
import {
  CalendarDays,
  History,
  ChevronLeft,
  ChevronRight,
  PenLine,
  BookOpen,
  ArrowUpRight,
  ChartNoAxesColumn,
  Flame,
  MessageCircle,
  Sunrise,
  Sun,
  Sunset,
  Moon,
} from "lucide-react";
import { usePage } from "./model";
import { Friend } from "./Play";
import { entryTitle, moods } from "./studio/pages";
import { dateKey } from "./Dashboard";
import { useJournalRows } from "./useJournalRows";
import { journalMonth, readDay, type Month } from "./journalMonth";
import "./journal-overview.css";
import { JournalTools, ToolLinks } from "./JournalTools";

function useLabels() {
  const { lang, t } = usePage(),
    rtl = lang === "ar";
  const locale = rtl ? "ar-EG" : "en";
  const number = new Intl.NumberFormat(locale);
  return { lang, rtl, t, locale, num: number.format, names: moods(t) };
}
const byDate = (date: Date) => "?date=" + dateKey(date);
const calendarLink = (date: Date) => "/calendar" + byDate(date);

export default function JournalOverview({
  calendar,
  search,
}: {
  calendar: boolean;
  search: string;
}) {
  const { rtl, t, locale } = useLabels();
  const {
    data: { view },
  } = usePage();
  const rows = useJournalRows();
  const today = new Date();
  const selected = readDay(new URLSearchParams(search).get("date"));
  const year = selected.getFullYear(),
    month = selected.getMonth();
  const data = useMemo(
    () =>
      (view === "calendar" || view === "insights") &&
      rows &&
      journalMonth(rows, new Date(year, month, 1)),
    [view, rows, year, month],
  );
  const path = calendar ? "/calendar" : "/insights";
  const adjacent = (delta: number) =>
    path + byDate(new Date(year, month + delta, 1, 12));
  const Prev = rtl ? ChevronRight : ChevronLeft,
    Next = rtl ? ChevronLeft : ChevronRight;
  const current = month === today.getMonth() && year === today.getFullYear();
  return (
    <main className="journal-overview" dir={rtl ? "rtl" : "ltr"}>
      <div className="overview-head">
        <a className="overview-history" href="/history">
          <History size={18} />
          {t("سجل التدوينات", "Journal history")}
        </a>
        <a className="overview-new" href="/write?new=1">
          <PenLine size={17} />
          {t("تدوينة جديدة", "New entry")}
        </a>
      </div>
      <ToolLinks view={view} search={search} />
      {view !== "calendar" && view !== "insights" ? (
        <JournalTools view={view} search={search} rows={rows} />
      ) : (
        <>
          <div className="month-heading">
            <h1>
              {calendar
                ? t("تقويم اليوميات", "Journal calendar")
                : t("إحصاءات اليوميات", "Insights")}
            </h1>
            <div className="month-controls">
              {(!current ||
                (calendar && dateKey(today) !== dateKey(selected))) && (
                <a href={path + byDate(today)}>
                  {calendar
                    ? t("اليوم", "Today")
                    : t("هذا الشهر", "This month")}
                </a>
              )}
              <div className="month-picker">
                <a
                  href={adjacent(-1)}
                  aria-label={t("الشهر السابق", "Previous month")}
                >
                  <Prev size={19} />
                </a>
                <strong aria-live="polite">
                  {selected.toLocaleDateString(locale, {
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
                <a
                  href={adjacent(1)}
                  aria-label={t("الشهر التالي", "Next month")}
                >
                  <Next size={19} />
                </a>
              </div>
            </div>
          </div>
          {data === null ? (
            <p role="alert">
              {t(
                "تعذّر فتح اليوميات في هذا المتصفح.",
                "Couldn’t open this browser’s journal.",
              )}
            </p>
          ) : !data ? (
            <p role="status">
              {t("جارٍ فتح يومياتك…", "Opening your journal…")}
            </p>
          ) : calendar ? (
            <Calendar data={data} selected={selected} />
          ) : (
            <Insights data={data} />
          )}
        </>
      )}
    </main>
  );
}

function Calendar({ data, selected }: { data: Month; selected: Date }) {
  const { lang, locale, rtl, t, num, names } = useLabels();
  const first = rtl ? 6 : 0;
  const offset = (data.days[0].date.getDay() + 7 - first) % 7;
  const current = dateKey(new Date());
  const chosen = data.days[selected.getDate() - 1];
  const dateText = (date: Date) =>
    date.toLocaleDateString(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  return (
    <div className="calendar-layout">
      <section className="calendar-sheet">
        <div className="month-grid">
          {Array.from({ length: 7 }, (_, i) => {
            // September 1, 2024 was a Sunday.
            const weekday = new Date(2024, 8, 1 + first + i);
            const full = weekday.toLocaleDateString(locale, {
              weekday: "long",
            });
            return (
              <b key={i} title={full} aria-label={full}>
                <span>
                  {weekday.toLocaleDateString(locale, { weekday: "short" })}
                </span>
                <span>
                  {weekday.toLocaleDateString(locale, { weekday: "narrow" })}
                </span>
              </b>
            );
          })}
          {Array.from({ length: offset }, (_, i) => (
            <span key={"space" + i} />
          ))}
          {data.days.map((day) => {
            const key = dateKey(day.date),
              count = day.entries.length,
              marks = [...day.moods];
            const label = [
              dateText(day.date),
              t("التدوينات", "Entries") + " " + num(count),
              ...marks.map((i) => names[i]),
            ].join(" · ");
            return (
              <a
                key={key}
                className="month-day"
                href={calendarLink(day.date)}
                aria-label={label}
                title={label}
                aria-current={day === chosen ? "date" : undefined}
                data-today={key === current}
                data-filled={!!count}
              >
                <span>{num(day.date.getDate())}</span>
                {count > 0 && <small>{num(count)}</small>}
                {!!marks.length && (
                  <div className="day-moods">
                    {marks.slice(0, 2).map((i) => (
                      <Friend key={i} i={i} />
                    ))}
                    {marks.length > 2 && (
                      <bdi dir="ltr">+{num(marks.length - 2)}</bdi>
                    )}
                    {marks.length > 1 && (
                      <span dir="ltr">+{num(marks.length - 1)}</span>
                    )}
                  </div>
                )}
              </a>
            );
          })}
        </div>
        <div className="calendar-key">
          <span>
            <i />
            {t("اليوم", "Today")}
          </span>
          <span>
            <b>{num(2)}</b>
            {t("عدد التدوينات", "Entry count")}
          </span>
          <span>
            <Friend i={3} />
            {t("المزاج المسجّل", "Logged mood")}
          </span>
        </div>
      </section>
      <section className="day-summary" aria-live="polite">
        <CalendarDays size={21} />
        <h2>{dateText(chosen.date)}</h2>
        {chosen.entries.length ? (
          <>
            <p>
              {t("التدوينات", "Entries")} {num(chosen.entries.length)} ·{" "}
              {t("الكلمات", "Words")} {num(chosen.words)}
            </p>
            {chosen.entries.map((page) => (
              <a
                key={page.id}
                className="day-item"
                href={"/p/chat?chpaV1=" + encodeURIComponent(page.id)}
              >
                <div>
                  <time>
                    {new Date(page.created).toLocaleTimeString(locale, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                  {page.mood !== undefined && (
                    <span>
                      <Friend i={page.mood} />
                      {names[page.mood]}
                    </span>
                  )}
                </div>
                <strong>
                  <bdi>{page.title.trim() || entryTitle(page, lang)}</bdi>
                </strong>
                <p dir="auto">{page.text}</p>
                <span>
                  {t("قراءة التدوينة", "Read entry")}
                  <ArrowUpRight size={16} />
                </span>
              </a>
            ))}
          </>
        ) : (
          <div className="overview-empty">
            <Friend i={3} />
            <p>
              {t("لا توجد تدوينات في هذا اليوم.", "No entries for this day.")}
            </p>
            {current === dateKey(chosen.date) && (
              <a href="/write?new=1">
                {t("اكتب عن يومك", "Write about today")}
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function Insights({ data }: { data: Month }) {
  const { num, t, locale, names } = useLabels();
  const [words, showWords] = useState(false);
  const totals = data.days.map((day) =>
    words ? day.words : day.entries.length,
  );
  const max = Math.max(1, ...totals);
  const periods = [
    t("الصباح", "Morning"),
    t("بعد الظهر", "Afternoon"),
    t("المساء", "Evening"),
    t("الليل", "Night"),
  ];
  const icons = [Sunrise, Sun, Sunset, Moon];
  const times = ["05–12", "12–17", "17–22", "22–05"];
  const labels = [t("التدوينات", "Entries"), t("الكلمات", "Words")];
  const stats = [
    [BookOpen, data.entries, labels[0]],
    [PenLine, data.words, labels[1]],
    [CalendarDays, data.active, t("أيام الكتابة", "Writing days")],
    [Flame, data.longest, t("أطول تتابع بالأيام", "Longest streak in days")],
  ] as const;
  return (
    <div className="insight-layout">
      <div className="writing-stats">
        {stats.map(([Icon, count, label]) => (
          <div key={label}>
            <Icon size={19} />
            <strong>{num(count)}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <section className="writing-chart">
        <div className="chart-head">
          <h2>
            <ChartNoAxesColumn size={20} />
            {t("نشاط الكتابة", "Writing activity")}
          </h2>
          <div>
            {labels.map((label, i) => (
              <button
                key={label}
                aria-pressed={words === !!i}
                onClick={() => showWords(!!i)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="writing-bars">
          {data.days.map(({ date }, i) => {
            const value = totals[i],
              day = i + 1;
            const label =
              date.toLocaleDateString(locale, {
                day: "numeric",
                month: "long",
              }) +
              " · " +
              labels[+words] +
              " " +
              num(value);
            return (
              <a
                href={calendarLink(date)}
                key={dateKey(date)}
                title={label}
                aria-label={label}
                data-count={num(value)}
              >
                <i
                  style={{
                    height: value
                      ? Math.max(5, (value / max) * 100) + "%"
                      : "3px",
                  }}
                  data-empty={!value}
                />
                <bdi>{day === 1 || day % 5 === 0 ? num(day) : ""}</bdi>
              </a>
            );
          })}
        </div>
        <p>
          {data.entries
            ? t("متوسط الكلمات لكل تدوينة", "Average words per entry") +
              " · " +
              num(Math.round(data.words / data.entries))
            : t(
                "لا توجد تدوينات هذا الشهر. تُحسب الإحصاءات من يومياتك المحفوظة فقط.",
                "No entries this month. Only your saved journal entries count.",
              )}
        </p>
      </section>
      <section className="mood-share">
        <h2>
          <MessageCircle size={19} />
          {t("توزيع المشاعر", "Mood breakdown")}
        </h2>
        <p>
          {t("تدوينات بمزاج مسجّل", "Entries with a mood")} · {num(data.tagged)}{" "}
          / {num(data.entries)}
        </p>
        {[4, 3, 2, 1, 0].map((i) => (
          <div className="mood-line" key={i} data-mood={i}>
            <Friend i={i} />
            <span>{names[i]}</span>
            <div>
              <i
                style={{
                  width:
                    (data.tagged ? (data.counts[i] * 100) / data.tagged : 0) +
                    "%",
                }}
              />
            </div>
            <b>{num(data.counts[i])}</b>
            <small>
              {data.tagged
                ? new Intl.NumberFormat(locale, {
                    style: "percent",
                    maximumFractionDigits: 0,
                  }).format(data.counts[i] / data.tagged)
                : "—"}
            </small>
          </div>
        ))}
      </section>
      <section className="mood-periods">
        <h2>
          <Sun size={19} />
          {t("المشاعر على مدار اليوم", "Moods by time of day")}
        </h2>
        <p>
          {t(
            "عدد التدوينات حسب وقت إنشائها ومزاجها.",
            "Entry counts by creation time and selected mood.",
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">{t("الوقت", "Time")}</th>
              {[4, 3, 2, 1, 0].map((i) => (
                <th key={i} scope="col" aria-label={names[i]} title={names[i]}>
                  <Friend i={i} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.periods.map((row, index) => {
              const Icon = icons[index];
              return (
                <tr key={index}>
                  <th scope="row">
                    <span>
                      <Icon size={15} />
                      {periods[index]}
                    </span>
                    <bdi dir="ltr">{times[index]}</bdi>
                  </th>
                  {[4, 3, 2, 1, 0].map((i) => (
                    <td
                      key={i}
                      data-mood={i}
                      title={
                        periods[index] + " · " + names[i] + " · " + num(row[i])
                      }
                    >
                      <span data-filled={!!row[i]}>
                        {row[i] ? num(row[i]) : "–"}
                      </span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {!data.tagged && (
        <p className="insight-tip">
          {t(
            "اختر شعورك عند كتابة تدوينة ليظهر هنا. لا نستنتج مزاجك من النص.",
            "Choose a mood in My journal to see it here. Moods are never inferred from your writing.",
          )}
        </p>
      )}
    </div>
  );
}
