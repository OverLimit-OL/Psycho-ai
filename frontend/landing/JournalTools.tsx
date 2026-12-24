import { useState } from "react";
import {
  ArrowUpRight,
  BookHeart,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChartColumn,
  NotebookPen,
  Pin,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { dateKey } from "./Dashboard";
import { readDay, countWords } from "./journalMonth";
import { usePage } from "./model";
import { Friend } from "./Play";
import { entryTitle, moods, templates, type Page } from "./studio/pages";
import "./journal-tools.css";

const write = (index: number) => "/write?new=1&template=" + index;
const reader = (entry: Page) =>
  "/p/chat?chpaV1=" + encodeURIComponent(entry.id);

export function ToolLinks({ view, search }: { view: string; search: string }) {
  const { t } = usePage();
  const date = new URLSearchParams(search).get("date");
  const links = [
    ["reports", ChartColumn, t("التقارير", "Reports")],
    ["memories", BookHeart, t("الذكريات", "Memories")],
    ["templates", NotebookPen, t("قوالب الكتابة", "Writing templates")],
  ] as const;
  return (
    <div className="tool-links">
      {links.map(([id, Icon, label]) => (
        <a
          key={id}
          aria-current={view === id ? "page" : undefined}
          href={
            "/" +
            id +
            (view === id
              ? search
              : date && id === "reports"
                ? (view === "insights" ? "?period=month&date=" : "?date=") +
                  dateKey(readDay(date))
                : "")
          }
        >
          <Icon size={18} />
          {label}
        </a>
      ))}
    </div>
  );
}

export function JournalTools({
  view,
  search,
  rows,
}: {
  view: string;
  search: string;
  rows: Page[] | null | undefined;
}) {
  const { t } = usePage();
  if (view === "templates") return <Exercises />;
  if (rows === null)
    return (
      <p role="alert">
        {t("تعذّر فتح اليوميات.", "Couldn’t open this journal.")}
      </p>
    );
  if (!rows)
    return (
      <p role="status">{t("جارٍ فتح يومياتك…", "Opening your journal…")}</p>
    );
  return view === "memories" ? (
    <Memories rows={rows} />
  ) : (
    <Reports rows={rows} search={search} />
  );
}

function Exercises() {
  const { t } = usePage();
  return (
    <>
      <div className="month-heading">
        <h1>{t("قوالب الكتابة", "Writing templates")}</h1>
      </div>
      <p>
        {t(
          "اختر تمرينًا وافتحه في تدوينة جديدة. يمكنك تعديل أي سؤال.",
          "Choose an exercise to open a fresh draft. You can edit any prompt.",
        )}
      </p>
      <div className="exercise-grid">
        {templates(t).map(
          ({ name, blocks }, i) =>
            blocks.length > 0 && (
              <section className="exercise" key={i}>
                <h2>
                  <Friend i={[0, 3, 4, 2, 0, 1, 3, 0][i]} />
                  {name}
                </h2>
                <ol>
                  {blocks.map((block) => (
                    <li key={block}>{block}</li>
                  ))}
                </ol>
                <a
                  href={write(i)}
                  aria-label={t("استخدم قالب ", "Use template · ") + name}
                >
                  {t("استخدم القالب", "Use template")}
                  <ArrowUpRight size={17} />
                </a>
              </section>
            ),
        )}
      </div>
    </>
  );
}

function Memories({ rows }: { rows: Page[] }) {
  const { t, lang } = usePage();
  const [pins, onlyPins] = useState(false);
  const [chosen, choose] = useState("");
  const now = new Date();
  const anniversary = (p: Page) => {
    const d = new Date(p.created);
    return d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };
  const past = rows
    .filter((p) => dateKey(new Date(p.created)) < dateKey(now))
    .sort(
      (a, b) =>
        Number(anniversary(b)) - Number(anniversary(a)) ||
        Number(b.pinned) - Number(a.pinned) ||
        b.created - a.created,
    );
  const pool = pins ? past.filter((p) => p.pinned) : past;
  const pick = pool.find((p) => p.id === chosen) ?? pool[0];
  const locale = lang === "ar" ? "ar-EG" : "en";
  return (
    <>
      <div className="month-heading">
        <h1>{t("الذكريات", "Memories")}</h1>
        <div className="tool-switch">
          {[t("الكل", "All"), t("المثبّتة", "Pinned")].map((name, i) => (
            <button
              key={i}
              aria-pressed={pins === !!i}
              onClick={() => {
                onlyPins(!!i);
                choose("");
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {!pick ? (
        <div className="tool-spot">
          <Friend i={3} />
          <div>
            <h2>
              {pins
                ? t("لا توجد ذكريات مثبّتة", "No pinned memories yet")
                : t("هنا ستجد ذكرياتك", "Your memories start here")}
            </h2>
            <p>
              {pins
                ? t(
                    "ثبّت تدوينة سابقة من يومياتك لتظهر هنا.",
                    "Pin an earlier entry in your journal to find it here.",
                  )
                : t(
                    "ستظهر تدوينات اليوم هنا بدءًا من الغد.",
                    "Today’s entries will appear here tomorrow.",
                  )}
            </p>
            <a href="/write">{t("افتح يومياتي", "Open my journal")}</a>
          </div>
        </div>
      ) : (
        <>
          <section className="tool-spot" aria-live="polite">
            <Friend i={moods(t)[pick.mood ?? -1] ? pick.mood! : 3} />
            <div>
              <span className="tool-date">
                {anniversary(pick)
                  ? t("في مثل هذا اليوم", "On this day")
                  : pick.pinned
                    ? t("ذكرى مثبّتة", "Pinned memory")
                    : t("من يومياتك", "From your journal")}{" "}
                ·{" "}
                {new Date(pick.created).toLocaleDateString(locale, {
                  dateStyle: "long",
                })}
              </span>
              <h2>
                <bdi>{entryTitle(pick, lang)}</bdi>
              </h2>
              <p dir="auto" className="memory-excerpt">
                {pick.text.slice(0, 450)}
              </p>
              <div className="tool-actions">
                <a href={reader(pick)}>
                  {t("اقرأ التدوينة", "Read entry")}
                  <ArrowUpRight size={17} />
                </a>
                <a href={write(7) + "&memory=" + encodeURIComponent(pick.id)}>
                  {t("ماذا تغيّر؟", "Reflect on this memory")}
                </a>
                {pool.length > 1 && (
                  <button
                    onClick={() => {
                      const others = pool.filter((p) => p.id !== pick.id);
                      choose(
                        others[Math.floor(Math.random() * others.length)].id,
                      );
                    }}
                  >
                    <Shuffle size={16} />
                    {t("ذكرى أخرى", "Surprise me")}
                  </button>
                )}
              </div>
            </div>
          </section>
          <div className="memory-list">
            {pool
              .filter((p) => p.id !== pick.id)
              .slice(0, 5)
              .map((p) => (
                <a key={p.id} href={reader(p)}>
                  <CalendarDays size={18} />
                  <span>
                    {new Date(p.created).toLocaleDateString(locale, {
                      dateStyle: "medium",
                    })}
                  </span>
                  {p.pinned && <Pin size={16} />}
                  <bdi>{entryTitle(p, lang)}</bdi>
                </a>
              ))}
          </div>
          <a className="overview-history" href="/history">
            {t("كل التدوينات", "All entries")}
            <ArrowUpRight size={16} />
          </a>
        </>
      )}
    </>
  );
}

function shift(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
function summarize(rows: Page[], start: Date, end: Date) {
  const entries = rows.filter((p) => p.created >= +start && p.created < +end);
  const days = new Set(entries.map((p) => dateKey(new Date(p.created))));
  const counts = [0, 0, 0, 0, 0];
  let words = 0;
  for (const page of entries) {
    words += countWords(page.text);
    if (page.mood !== undefined && counts[page.mood] !== undefined)
      counts[page.mood]++;
  }
  return { entries, days: days.size, words, counts };
}
function Reports({ rows, search }: { rows: Page[]; search: string }) {
  const { lang, t } = usePage(),
    rtl = lang === "ar";
  const locale = rtl ? "ar-EG" : "en",
    num = new Intl.NumberFormat(locale).format;
  const params = new URLSearchParams(search),
    month = params.get("period") === "month";
  const today = shift(new Date(), 0);
  const requested = readDay(params.get("date"));
  const day = requested > today ? today : requested;
  const boundary = (offset: number) =>
    month
      ? new Date(day.getFullYear(), day.getMonth() + offset, 1)
      : shift(day, 7 * offset - ((day.getDay() + 6) % 7));
  const start = boundary(0),
    next = boundary(1),
    prev = boundary(-1);
  const current = next > today;
  const end = current ? shift(today, 1) : next;
  // Compare an unfinished period with the same number of calendar days, even across DST.
  const priorEnd = current
    ? new Date(
        Math.min(
          +start,
          +shift(
            prev,
            month ? today.getDate() : ((today.getDay() + 6) % 7) + 1,
          ),
        ),
      )
    : start;
  const now = summarize(rows, start, end),
    before = summarize(rows, prev, priorEnd);
  const href = (date: Date, monthly = month) =>
    "/reports?period=" +
    (monthly ? "month" : "week") +
    "&date=" +
    dateKey(date);
  const range = (a: Date, b: Date) =>
    new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).formatRange(a, shift(b, -1));
  const Back = rtl ? ChevronRight : ChevronLeft,
    Next = rtl ? ChevronLeft : ChevronRight;
  const metrics = [
    [t("التدوينات", "Entries"), now.entries.length, before.entries.length],
    [t("أيام الكتابة", "Writing days"), now.days, before.days],
    [t("الكلمات", "Words"), now.words, before.words],
  ] as const;
  const names = moods(t),
    popular = Math.max(...now.counts);
  const top = names.filter((_, i) => now.counts[i] === popular);
  const reflection = month ? 6 : 5;
  return (
    <>
      <div className="month-heading">
        <h1>{t("تقارير اليوميات", "Journal reports")}</h1>
        <div className="tool-switch">
          {[t("أسبوعي", "Weekly"), t("شهري", "Monthly")].map((label, i) => (
            <a
              key={i}
              aria-current={!!i === month ? "page" : undefined}
              href={href(day, !!i)}
            >
              {label}
            </a>
          ))}
        </div>
      </div>
      <div className="report-period">
        <div className="month-picker">
          <a
            href={href(prev)}
            aria-label={t("الفترة السابقة", "Previous period")}
          >
            <Back size={18} />
          </a>
          <strong aria-live="polite">{range(start, end)}</strong>
          {current ? (
            <span aria-hidden="true" />
          ) : (
            <a
              href={href(next)}
              aria-label={t("الفترة التالية", "Next period")}
            >
              <Next size={18} />
            </a>
          )}
        </div>
        {!current && (
          <a href={href(today)}>{t("العودة للحاضر", "Back to today")}</a>
        )}
      </div>
      <section className="tool-spot">
        <Friend
          i={popular && top.length === 1 ? now.counts.indexOf(popular) : 3}
        />
        <div>
          <h2>
            {now.entries.length
              ? month
                ? t("نظرة على شهرك", "Your month in review")
                : t("نظرة على أسبوعك", "Your week in review")
              : t("لا توجد تدوينات في هذه الفترة", "No entries in this period")}
          </h2>
          {now.entries.length > 0 && (
            <p>
              {t(
                `دوّنت في ${num(now.days)} من أيام هذه الفترة.`,
                `You wrote on ${num(now.days)} ${now.days === 1 ? "day" : "days"} during this period.`,
              )}{" "}
              {popular
                ? t(
                    "أكثر المشاعر التي سجّلتها تكرارًا",
                    "Most frequent mood tags",
                  ) +
                  " · " +
                  top.join(rtl ? "، " : ", ")
                : t("لم تسجّل أي مشاعر.", "You didn’t add any mood tags.")}
            </p>
          )}
          <a
            href={
              write(reflection) +
              "&from=" +
              dateKey(start) +
              "&to=" +
              dateKey(shift(end, -1))
            }
          >
            <Sparkles size={17} />
            {templates(t)[reflection].name}
          </a>
        </div>
      </section>
      <div className="report-columns">
        <section>
          <h2>{t("اتجاهات الكتابة", "Writing trends")}</h2>
          <p>
            {t("مقارنة مع", "Compared with")} {range(prev, priorEnd)}
          </p>
          <table>
            <thead>
              <tr>
                <th>{t("النشاط", "Activity")}</th>
                <th>{t("السابق", "Prior")}</th>
                <th>{t("المحدّد", "Selected")}</th>
                <th>{t("التغيّر", "Change")}</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map(([label, value, old]) => (
                <tr key={label}>
                  <th>{label}</th>
                  <td>{num(old)}</td>
                  <td>{num(value)}</td>
                  <td dir="ltr">
                    {value > old ? "+" : ""}
                    {num(value - old)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h2>{t("المشاعر المسجّلة", "Mood tags")}</h2>
          {popular ? (
            names.map(
              (name, i) =>
                now.counts[i] > 0 && (
                  <div className="report-mood" key={i}>
                    <Friend i={i} />
                    {name}
                    <meter
                      min="0"
                      max={now.entries.length}
                      value={now.counts[i]}
                      aria-label={name}
                    />
                    <b>{num(now.counts[i])}</b>
                  </div>
                ),
            )
          ) : (
            <p>
              {t(
                "اختر شعورًا في تدوينة لعرضه هنا.",
                "Select a mood in an entry to see it here.",
              )}
            </p>
          )}
        </section>
      </div>
      {now.entries.length > 0 && (
        <>
          <h2>{t("تدوينات من هذه الفترة", "Entries to revisit")}</h2>
          <div className="memory-list">
            {now.entries.slice(0, 3).map((p) => (
              <a key={p.id} href={reader(p)}>
                <CalendarDays size={18} />
                <span>
                  {new Date(p.created).toLocaleDateString(locale, {
                    dateStyle: "medium",
                  })}
                </span>
                <bdi>{entryTitle(p, lang)}</bdi>
              </a>
            ))}
          </div>
        </>
      )}
    </>
  );
}
