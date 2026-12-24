import { useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  MessageCircle,
  PenLine,
  Pin,
  Search,
  X,
} from "lucide-react";
import { usePage, dateLabel } from "./model";
import { dateKey, sampleEntries } from "./Dashboard";
import { Friend } from "./Play";
import { CoverArt } from "./studio/CoverArt";
import { writingExtensions } from "./studio/writingExtensions";
import { categories, entryTitle, moods, type Page } from "./studio/pages";
import { useJournalRows } from "./useJournalRows";
import "./archive.css";

function Reading({ page }: { page: Page }) {
  const { t } = usePage();
  const editor = useEditor({
    extensions: writingExtensions(),
    content: page.content,
    editable: false,
    textDirection: "auto",
    editorProps: { attributes: { dir: "auto" } },
  });
  return (
    <>
      <EditorContent className="reading-copy" editor={editor} />
      {!!page.conversation?.length && (
        <details className="saved-talk">
          <summary>
            <MessageCircle size={18} />
            {t("المحادثة المحفوظة", "Saved conversation")} (
            {page.conversation.length})
          </summary>
          {page.conversation.map(({ assistant, user }, i) => (
            <div key={i}>
              <p dir="auto">{user}</p>
              <p dir="auto">{assistant}</p>
            </div>
          ))}
        </details>
      )}
    </>
  );
}

export default function Archive({
  reader,
  search,
}: {
  reader: boolean;
  search: string;
}) {
  const { t, lang } = usePage();
  const rtl = lang === "ar";
  const Back = rtl ? ArrowRight : ArrowLeft;
  const rows = useJournalRows();
  const params = new URLSearchParams(search);
  const id = params.get("chpaV1");
  const sample = reader ? !!id?.startsWith("sample-") : params.has("samples");
  const [query, filter] = useState("");
  const [pinned, pin] = useState(false);
  const samples = sampleEntries(t, dateKey(new Date()));
  const titles = [
    t("نزهة بعد العمل", "A walk after work"),
    t("فصل قبل النوم", "One more chapter"),
    t("بعد الاجتماع", "After the meeting"),
    t("الاستعداد للعرض", "Practicing my talk"),
    t("ترتيب مكتبي", "A tidy desk"),
    t("وقت للقراءة", "Time to read"),
  ];
  const records = sample
    ? samples.map((e, i) => ({
        id: e.token,
        day: e.date,
        title: titles[i],
        text: e.text,
        page: undefined,
      }))
    : (rows ?? []).map((page) => ({
        id: page.id,
        day: dateKey(new Date(page.updated)),
        title: entryTitle(page, lang),
        text: page.text,
        page,
      }));
  const heading = t("سجل التدوينات", "Journal history");
  const item = records.find((r) => r.id === id);
  const matching = records.filter(
    (r) =>
      (sample || !pinned || r.page?.pinned) &&
      [r.title, r.text, r.day, dateLabel(lang, r.day)].some((text) =>
        text?.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
      ),
  );
  const back = reader
    ? "/history" + (sample ? "?samples=1" : "")
    : "/dashboard";
  return (
    <main className="archive" dir={rtl ? "rtl" : "ltr"}>
      <div className="archive-links">
        <a href={back}>
          <Back size={18} />
          {reader ? heading : t("الرئيسية", "Home")}
        </a>
        {reader && item?.page ? (
          <a
            className="archive-action"
            href={"/write?entry=" + encodeURIComponent(item.id)}
          >
            <PenLine size={17} />
            {t("تعديل التدوينة", "Edit entry")}
          </a>
        ) : (
          <a className="archive-action" href="/write?new=1">
            <PenLine size={17} />
            {t("تدوينة جديدة", "New entry")}
          </a>
        )}
      </div>
      {!reader && (
        <>
          <div className="archive-title">
            <div>
              <h1>{heading}</h1>
              <div className="archive-tabs">
                <a aria-current={!sample ? "page" : undefined} href="/history">
                  {t("تدويناتي", "My entries")}
                </a>
                <a
                  aria-current={sample ? "page" : undefined}
                  href="/history?samples=1"
                >
                  {t("أمثلة", "Samples")}
                </a>
              </div>
            </div>
            <CoverArt />
          </div>
          <div className="archive-tools">
            <label>
              <Search size={19} />
              <input
                type="search"
                dir="auto"
                placeholder={t("ابحث في التدوينات…", "Search entries…")}
                aria-label={t("بحث", "Search entries")}
                value={query}
                onChange={(e) => filter(e.target.value)}
              />
            </label>
            {!sample && (
              <button aria-pressed={pinned} onClick={() => pin(!pinned)}>
                <Pin size={16} />
                {t("المثبّتة", "Pinned")}
              </button>
            )}
          </div>
        </>
      )}
      {!sample && !rows ? (
        <p role="status">
          {rows === null
            ? t(
                "تعذّر فتح اليوميات في هذا المتصفح.",
                "Couldn’t open this browser’s journal.",
              )
            : t("جارٍ فتح يومياتك…", "Opening your journal…")}
        </p>
      ) : reader ? (
        item ? (
          <div className="entry-reader" key={item.id}>
            <div className="reading-date">
              <time dateTime={item.day}>{dateLabel(lang, item.day)}</time> ·{" "}
              {item.page
                ? categories(t)[item.page.kind ?? 0]
                : t("مثال", "Sample")}
              {item.page?.mood !== undefined && (
                <span>
                  <Friend i={item.page.mood} />
                  {moods(t)[item.page.mood]}
                </span>
              )}
            </div>
            <h1 dir="auto">{item.title}</h1>
            {item.page ? <Reading page={item.page} /> : <p>{item.text}</p>}
          </div>
        ) : (
          <p role="status">
            {t(
              "لم نجد هذه التدوينة في هذا المتصفح. يمكنك العودة إلى السجل.",
              "This entry is unavailable in this browser. Return to journal history to find another entry.",
            )}
          </p>
        )
      ) : matching.length ? (
        matching.map(({ id, day, title, text, page }, i) => (
          <div key={id}>
            {day.slice(0, 7) !== matching[i - 1]?.day.slice(0, 7) && (
              <h2>
                {new Date(day + "T12:00:00").toLocaleDateString(lang, {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
            )}
            <a
              className="archive-row"
              href={"/p/chat?chpaV1=" + encodeURIComponent(id)}
            >
              <time dateTime={day}>
                {new Date(day + "T12:00:00").toLocaleDateString(lang, {
                  day: "numeric",
                  weekday: "short",
                })}
              </time>
              <div>
                <strong dir="auto">{title}</strong>
                <span dir="auto">
                  {text || t("فتح التدوينة", "Open entry")}
                </span>
              </div>
              {page?.pinned && <Pin size={16} />}
              {page?.mood !== undefined && (
                <span title={moods(t)[page.mood]}>
                  <Friend i={page.mood} />
                </span>
              )}
              <ChevronRight size={18} />
            </a>
          </div>
        ))
      ) : (
        <div className="archive-empty">
          <BookOpen />
          {query || pinned ? (
            <>
              <p>{t("لا توجد تدوينات مطابقة.", "No matching entries.")}</p>
              <button
                onClick={() => {
                  filter("");
                  pin(false);
                }}
              >
                <X size={16} />
                {t("مسح عوامل التصفية", "Clear filters")}
              </button>
            </>
          ) : (
            <p>
              {t(
                "ستظهر تدويناتك هنا بعد حفظها في هذا المتصفح.",
                "Entries you save in this browser will appear here.",
              )}
            </p>
          )}
        </div>
      )}
    </main>
  );
}
