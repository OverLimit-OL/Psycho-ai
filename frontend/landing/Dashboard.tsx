import { Binding } from "./DeskDetails";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  ChevronLeft,
  BookPlus,
  Sun,
  Moon,
  Sunset,
  Sunrise,
  RefreshCw,
} from "lucide-react";
import { Friend } from "./Play";
import {
  promptCount,
  moodPrompt,
  dayPeriod,
  type DayPeriod,
} from "./moodPrompts";
import {
  dateLabel,
  original,
  usePage,
  type Entry,
  type Translator,
} from "./model";
import "./dashboard.css";
import { useJournalRows } from "./useJournalRows";
import { entryTitle, moods } from "./studio/pages";

export function sampleEntries(t: Translator, today: string): Entry[] {
  const notes = [
    t(
      "مشيت مع صديقي بعد العمل ونسيت الوقت ونحن نتحدث.",
      "I lost track of time talking with a friend on our walk after work.",
    ),
    t(
      "أنهيت فصلًا من كتابي قبل النوم وتركت هاتفي بعيدًا.",
      "I put my phone away and finished a chapter before bed.",
    ),
    t(
      "خرجت من الاجتماع وأنا أفكر في كلامي. اتصلت بأخي في الطريق.",
      "I kept replaying the meeting. I called my brother on the way home.",
    ),
    t(
      "تدرّبت على العرض أكثر من مرة هذا الصباح.",
      "I rehearsed my talk several times this morning.",
    ),
    t(
      "قضيت فترة الظهيرة في ترتيب مكتبي.",
      "I spent the afternoon tidying my desk.",
    ),
    t(
      "كان يومًا مزدحمًا، لكنني وجدت وقتًا للقراءة.",
      "It was a busy day, but I made time to read.",
    ),
  ];
  return [0, 1, 2, 3, 5, 6].map((days, i) => ({
    date: dateKey(shiftDay(new Date(today + "T12:00:00"), -days)),
    text: notes[i],
    token: "sample-" + i,
    risk_level: "",
    stress: [2, 3, 5, 7, 4, 6][i],
    anxiety: [1, 2, 4, 6, 3, 5][i],
    depression: [1, 2, 2, 3, 3, 2][i],
  }));
}
function useEntries(today: string) {
  const { data, t } = usePage();
  const preview = data.props.staticPreview;
  const [entries, setEntries] = useState<Entry[] | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (preview) return;
    const controller = new AbortController();
    setEntries(undefined);
    async function read() {
      const response = await fetch("/history", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok || response.redirected) throw Error();
      const doc = new DOMParser().parseFromString(
        await response.text(),
        "text/html",
      );
      const payload = JSON.parse(
        doc.getElementById("view-data")?.textContent || "null",
      );
      if (payload?.view !== "history" || !Array.isArray(payload.props.entries))
        throw Error();
      if (!controller.signal.aborted) setEntries(payload.props.entries);
    }
    read().catch(() => {
      if (!controller.signal.aborted) setEntries(null);
    });
    return () => controller.abort();
  }, [attempt, preview]);
  return {
    entries: preview ? sampleEntries(t, today) : entries,
    retry: () => retry((x) => x + 1),
  };
}

function moodNames(t: Translator) {
  return [
    t("حزين", "Sad"),
    t("متوتر", "Anxious"),
    t("مرهق", "Tired"),
    t("هادئ", "Calm"),
    t("سعيد", "Happy"),
  ];
}

const moodOrder = [4, 3, 2, 1, 0];

function useMarks() {
  const { data } = usePage();
  const storageKey = "psychoai.moods." + data.email;
  const [marks, setMarks] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(sessionStorage.getItem(storageKey) || "[]"));
    } catch {
      return new Set();
    }
  });
  const [temporary, setTemporary] = useState(false);
  function toggle(key: string) {
    const next = new Set(marks);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setMarks(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...next]));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }
  return { marks, temporary, toggle };
}
function shiftDay(day: Date, delta: number) {
  const d = new Date(day);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + delta);
  return d;
}
type Week = { days: Date[]; today: string; selectEnd: (key: string) => void };
function MoodWeek({
  week,
  log,
}: {
  week: Week;
  log: ReturnType<typeof useMarks>;
}) {
  const { lang, t } = usePage();
  const dir = lang === "ar" ? "rtl" : "ltr";
  const names = moodNames(t);
  const { marks, temporary, toggle } = log;
  const { days, today, selectEnd } = week;
  const dates = new Intl.DateTimeFormat(lang, {
    month: "short",
    day: "numeric",
    year:
      days[0].getFullYear() !== Number(today.slice(0, 4))
        ? "numeric"
        : undefined,
  });
  return (
    <section className="mood-week" aria-labelledby="week-title">
      <div className="week-heading">
        <div dir={dir}>
          <h2 id="week-title">
            {t("مشاعري خلال الأسبوع", "My week in moods")}
          </h2>
          <p>
            {t(
              "حدّد كل ما شعرت به في كل يوم.",
              "Mark as many feelings as you like for each day.",
            )}{" "}
            {temporary
              ? t("ستختفي العلامات عند تحديث الصفحة.", "Marks reset on reload.")
              : t(
                  "يبقى سجلّ مشاعرك هنا حتى تُغلق علامة التبويب.",
                  "Your mood log stays here until you close this tab.",
                )}
          </p>
        </div>
        <div className="week-pager">
          <button
            aria-label={t("الأسبوع السابق", "Previous week")}
            disabled={dateKey(days[6]) < "0001-01-14"}
            onClick={() => selectEnd(dateKey(shiftDay(days[6], -7)))}
          >
            <ChevronLeft size={19} />
          </button>
          <bdi dir={dir} aria-live="polite">
            {dates.formatRange(days[0], days[6])}
          </bdi>
          <button
            disabled={dateKey(days[6]) === today}
            aria-label={t("الأسبوع التالي", "Next week")}
            onClick={() => selectEnd(dateKey(shiftDay(days[6], 7)))}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th aria-label={t("الشعور", "Mood")} />
            {days.map((d) => (
              <th
                scope="col"
                key={dateKey(d)}
                aria-current={dateKey(d) === today ? "date" : undefined}
              >
                <time
                  dateTime={dateKey(d)}
                  aria-label={d.toLocaleDateString(lang, { dateStyle: "full" })}
                >
                  <span>
                    {d.toLocaleDateString(lang, { weekday: "short" })}
                  </span>
                  <span>
                    {d.toLocaleDateString(lang, { weekday: "narrow" })}
                  </span>
                  <b>{d.toLocaleDateString(lang, { day: "numeric" })}</b>
                </time>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {moodOrder.map((i) => (
            <tr key={i} data-mood={i}>
              <th scope="row">
                <span>
                  <Friend i={i} />
                  {names[i]}
                </span>
              </th>
              {days.map((d) => {
                const key = dateKey(d) + "-" + i;
                return (
                  <td key={key}>
                    <button
                      aria-label={
                        names[i] +
                        " · " +
                        d.toLocaleDateString(lang, { dateStyle: "full" })
                      }
                      aria-pressed={marks.has(key)}
                      onClick={() => toggle(key)}
                    >
                      {marks.has(key) ? (
                        <Check size={19} strokeWidth={3} />
                      ) : (
                        <i />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function CheckIn({ period }: { period: DayPeriod }) {
  const { t, data, lang } = usePage();
  const dir = lang === "ar" ? "rtl" : "ltr";
  const [mood, select] = useState<number | null>(null);
  const Icon = {
    dawn: Sunrise,
    morning: Sun,
    midday: Sun,
    afternoon: Sun,
    evening: Sunset,
    night: Moon,
  }[period];
  const greeting = {
    dawn: t("صباح الخير، ", "Good morning, "),
    morning: t("صباح الخير، ", "Good morning, "),
    midday: t("طاب يومك، ", "Good afternoon, "),
    afternoon: t("أهلًا، ", "Good afternoon, "),
    evening: t("مساء الخير، ", "Good evening, "),
    night: t("أهلًا بك، ", "Welcome, "),
  }[period];
  const names = moodNames(t);
  const [offset, rotate] = useState(0);
  const date = new Date();
  const variant =
    (Math.floor(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
    ) +
      offset) %
    promptCount;
  const question = moodPrompt(t, period, mood, variant);
  const another = t("سؤال آخر", "Another question");
  const title = t("كيف تشعر الآن؟", "How are you feeling?");
  return (
    <section className="daybook">
      <Binding />
      <div className="hello" dir={dir}>
        <time>
          <Icon size={19} />
          {dateLabel(lang)}
        </time>
        <h1>
          {greeting}
          <bdi>
            {data.name.trim().split(/\s+/)[0]}

            <svg
              className="name-stroke"
              aria-hidden="true"
              viewBox="0 0 140 14"
              preserveAspectRatio="none"
            >
              <path
                d="M3 11Q65 -3 137 6Q58 5 3 11"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
          </bdi>
        </h1>
      </div>
      <div className="mood-choice">
        <h2 dir={dir}>{title}</h2>
        <div role="group" aria-label={title} className="cast-row">
          {names.map((name, i) => (
            <button
              key={i}
              data-mood={i}
              aria-pressed={mood === i}
              onClick={() => select(mood === i ? null : i)}
            >
              <Friend i={i} />
              <span>{name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="write-now" dir={dir}>
        <p aria-live="polite" key={lang}>
          {question}
        </p>
        <div className="prompt-actions">
          <a
            className="write-link"
            href={`/n/chat#prompt-${mood ?? 5}-${period}-${variant}`}
          >
            <BookPlus size={20} />
            {t("اكتب عن يومك", "Write about today")}
          </a>
          <button
            type="button"
            className="change-question"
            title={another}
            aria-label={another}
            onClick={() => rotate((n) => (n + 1) % promptCount)}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}

const moodIcons = ["💧", "😰", "☁️", "🌿", "✨"];

function EntryMood({ entry, marks }: { entry: Entry; marks: Set<string> }) {
  const { t } = usePage();
  const marked = moodOrder.filter((i) => marks.has(entry.date + "-" + i));
  if (marked.length) {
    const names = moodNames(t);
    const label =
      t("مشاعر اليوم", "Day's moods") +
      ": " +
      marked.map((i) => names[i]).join(t("، ", ", "));
    return (
      <span
        className="entry-mood"
        role="img"
        title={label}
        aria-label={label}
        data-mood={marked[0]}
      >
        {moodIcons[marked[0]]} {names[marked[0]]}
        {marked.length > 1 && <bdi>+{marked.length - 1}</bdi>}
      </span>
    );
  }
  const metric = metrics.reduce((best, key) =>
    entry[key] > entry[best] ? key : best,
  );
  const label = metricLabels(t)[metrics.indexOf(metric)];
  return (
    <span
      className="entry-mood"
      data-metric={metric}
      title={label + " " + entry[metric] + "/10"}
    >
      {label} <bdi>{entry[metric]}/10</bdi>
    </span>
  );
}

function Recent({ entries, marks }: { entries: Entry[]; marks: Set<string> }) {
  const { lang, t, data } = usePage();
  const local = useJournalRows();
  const samples = data.props.staticPreview && local?.length === 0;
  return (
    <section className="recent-pages">
      <div className="panel-line">
        <h2>
          {samples
            ? t("تدوينات تجريبية", "Sample entries")
            : t("آخر التدوينات", "Recent entries")}
        </h2>
        <a href={samples ? "/history?samples=1" : "/history"}>
          {samples ? t("كل الأمثلة", "All samples") : t("عرض الكل", "View all")}
          {lang === "ar" ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
        </a>
      </div>
      {local?.length ? (
        local.slice(0, 3).map((page) => (
          <a
            className="page-row"
            key={page.id}
            href={"/p/chat?chpaV1=" + encodeURIComponent(page.id)}
          >
            <time dateTime={dateKey(new Date(page.updated))}>
              {new Date(page.updated).toLocaleDateString(lang, {
                day: "numeric",
                month: "short",
              })}
            </time>
            <span dir="auto">
              {page.title.trim() || page.text.trim() || entryTitle(page, lang)}
            </span>
            {page.mood !== undefined && (
              <span className="entry-mood">{moods(t)[page.mood]}</span>
            )}
            <ChevronRight size={18} />
          </a>
        ))
      ) : data.props.staticPreview && !samples ? (
        <p role="status">
          {local === null
            ? t("تعذّر فتح اليوميات.", "Couldn’t open this journal.")
            : t("جارٍ فتح يومياتك…", "Opening your journal…")}
        </p>
      ) : !entries.length ? (
        <div className="blank-pages">
          <BookOpen size={32} />
          <strong>
            {t("صفحتك الأولى بانتظارك", "Your first page is waiting")}
          </strong>
          <span>
            {t(
              "ستجد هنا أحدث تدويناتك بعد حفظها.",
              "Your latest entries will appear here once saved.",
            )}
          </span>
        </div>
      ) : (
        entries.slice(0, 3).map((e) => (
          <a
            key={e.token}
            className="page-row"
            href={"/p/chat?chpaV1=" + encodeURIComponent(e.token)}
          >
            <time dateTime={e.date}>
              {new Date(e.date + "T12:00:00").toLocaleDateString(
                lang === "ar" ? "ar-EG" : "en",
                { day: "numeric", month: "short" },
              )}
            </time>
            <span dir="auto">{original(e.text)}</span>
            <EntryMood entry={e} marks={marks} />
            <ChevronRight size={18} />
          </a>
        ))
      )}
    </section>
  );
}

const metrics = ["stress", "anxiety", "depression"] as const;
export function dateKey(day: Date) {
  return [
    String(day.getFullYear()).padStart(4, "0"),
    String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0"),
  ].join("-");
}
function metricLabels(t: Translator) {
  return [
    t("التوتر", "Stress"),
    t("القلق", "Anxiety"),
    t("الاكتئاب", "Low mood"),
  ];
}

function RangePicker({ week }: { week: Week }) {
  const { t, lang } = usePage();
  const dialog = useRef<HTMLDialogElement>(null);
  const { days, today, selectEnd } = week;
  const title = t("اختر نطاق التاريخ", "Select date range");
  const [end, setEnd] = useState(today);
  return (
    <>
      <button
        className="range-button"
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="dialog"
        onClick={() => {
          setEnd(dateKey(days[6]));
          dialog.current?.showModal();
        }}
      >
        <CalendarDays size={18} />
      </button>
      <dialog
        className="range-dialog"
        ref={dialog}
        aria-labelledby="range-title"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            selectEnd(end);
            dialog.current?.close();
          }}
        >
          <h2 id="range-title">{title}</h2>
          <label>
            {t("آخر يوم في الفترة (٧ أيام)", "Last day of the 7-day range")}
            <input
              type="date"
              required
              max={today}
              min="0001-01-07"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          <output>
            {end &&
              end <= today &&
              end >= "0001-01-07" &&
              new Intl.DateTimeFormat(lang, {
                dateStyle: "medium",
              }).formatRange(
                shiftDay(new Date(end + "T12:00:00"), -6),
                new Date(end + "T12:00:00"),
              )}
          </output>
          <div>
            <button type="button" onClick={() => setEnd(today)}>
              {t("اليوم", "Today")}
            </button>
            <button type="button" onClick={() => dialog.current?.close()}>
              {t("إلغاء", "Cancel")}
            </button>
            <button type="submit">{t("تطبيق", "Apply")}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
function WeekView({ entries, week }: { entries: Entry[]; week: Week }) {
  const { t, lang, data } = usePage();
  const [metric, setMetric] = useState(0);
  const labels = metricLabels(t);
  const current = dateKey(week.days[6]) === week.today;
  const days = week.days.map((date) => {
    const key = dateKey(date);
    const rows = entries.filter((e) => e.date === key);
    const mean = rows.length
      ? rows.reduce((sum, e) => sum + e[metrics[metric]], 0) / rows.length
      : null;
    return {
      key,
      shortDay: date.toLocaleDateString(lang, { weekday: "narrow" }),
      label: date.toLocaleDateString(lang, {
        weekday: "short",
      }),
      mean,
    };
  });
  return (
    <section className="week-view" data-metric={metrics[metric]}>
      <div className="panel-line">
        <h2>
          {current
            ? t("آخر 7 أيام", "Last 7 days")
            : new Intl.DateTimeFormat(lang, {
                month: "short",
                day: "numeric",
              }).formatRange(week.days[0], week.days[6])}
        </h2>
        <RangePicker week={week} />
      </div>
      <div
        className="metric-tabs"
        role="group"
        aria-label={t("المؤشر", "Measure")}
      >
        {labels.map((label, i) => (
          <button
            key={i}
            aria-pressed={metric === i}
            onClick={() => setMetric(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="day-bars" dir="ltr" aria-live="polite">
        {days.map(({ key, label, shortDay, mean }) => (
          <div key={key} title={key}>
            <b>{mean === null ? "–" : Number(mean.toFixed(1))}</b>
            <div
              className="bar-well"
              data-elevated={mean !== null && mean >= 6}
            >
              {mean !== null && (
                <i
                  style={{
                    transform: "scaleY(" + mean / 10 + ")",
                  }}
                />
              )}
            </div>
            <span className="chart-day">{label}</span>
            <span className="chart-initial" aria-label={label}>
              {shortDay}
            </span>
          </div>
        ))}
      </div>
      <small>
        {data.props.staticPreview && t("بيانات تجريبية. ", "Sample data. ")}
        {days.some((day) => day.mean !== null)
          ? t(
              "متوسط التحليل اليومي من 10. الشرطة تعني عدم وجود تدوينة.",
              "Daily analysis averages out of 10. A dash means no entry.",
            )
          : t("لا توجد تدوينات في هذه الفترة.", "No entries in this period.")}
      </small>
    </section>
  );
}

export function Dashboard() {
  const { t, lang } = usePage();

  const [now, setNow] = useState(() => new Date());

  const log = useMarks();
  const today = dateKey(now);
  const { entries, retry } = useEntries(today);
  const period = dayPeriod(now.getHours());
  const [end, setEnd] = useState("");
  const last = end && end < today ? new Date(end + "T12:00:00") : now;
  const week: Week = {
    today,
    days: Array.from({ length: 7 }, (_, i) => shiftDay(last, i - 6)),
    selectEnd: (key) => setEnd(key >= today ? "" : key),
  };
  const visible = entries
    ?.filter((e) => e.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));
  useEffect(() => {
    let timer: number;
    function sync() {
      clearTimeout(timer);
      const date = new Date();
      setNow(date);
      timer = window.setTimeout(sync, 60000 - (date.getTime() % 60000));
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  const dir = lang === "ar" ? "rtl" : "ltr";
  return (
    <main className="dashboard" dir="ltr">
      <CheckIn period={period} />
      <div className="journal-panels">
        {entries === undefined ? (
          <div className="reading-status" role="status">
            {t("جارٍ فتح يومياتك…", "Opening your journal…")}
          </div>
        ) : entries === null ? (
          <div className="reading-status" role="alert">
            {t("تعذّر فتح السجل.", "Couldn’t load your journal.")}{" "}
            <button onClick={retry}>{t("إعادة المحاولة", "Try again")}</button>
          </div>
        ) : (
          <>
            <div dir={dir}>
              <Recent entries={visible ?? []} marks={log.marks} />
            </div>
            <div dir={dir}>
              <WeekView entries={visible ?? []} week={week} />
            </div>
          </>
        )}
      </div>
      <MoodWeek week={week} log={log} />
    </main>
  );
}
