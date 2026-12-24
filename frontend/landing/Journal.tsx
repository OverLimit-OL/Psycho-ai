import { FormEvent, useState, useEffect, useRef } from "react";
import {
  Mic,
  Square,
  Feather,
  Download,
  ArrowRight,
  BookOpen,
  LoaderCircle,
} from "lucide-react";
import {
  usePage,
  original,
  dateLabel,
  Entry,
  Scores,
  Reflection,
} from "./model";
import { moodPrompt, readPrompt } from "./moodPrompts";
import { Friend } from "./Play";
import { ReflectionFlow } from "./ReflectionFlow";
import { reflect, personalKey } from "./localAI";
import { saveLocal, localEntries, entryLink } from "./localHistory";
import { type Preview } from "./reflectStream";
const metrics = ["anxiety", "stress", "depression"] as const;
const colors = ["var(--metric-a)", "var(--metric-b)", "var(--metric-c)"];
function Indicators({ scores }: { scores: Scores }) {
  const { t } = usePage();
  const labels = [
    t("القلق", "Anxiety"),
    t("التوتر", "Stress"),
    t("الاكتئاب", "Depression"),
  ];
  return (
    <div className="indicators">
      {metrics.map((key, i) => (
        <div key={key}>
          <div className="line">
            {labels[i]}
            <span dir="ltr">{scores[key]}/10</span>
          </div>
          <div className="meter">
            <div
              style={{ width: scores[key] * 10 + "%", background: colors[i] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
function Risk({ level }: { level: string }) {
  const { t } = usePage();
  return (
    <span>
      {t("مستوى الخطر المقدّر", "Estimated risk")} ·{" "}
      {t(
        (
          { Low: "منخفض", Medium: "متوسط", High: "مرتفع" } as Record<
            string,
            string
          >
        )[level] ?? level,
        level,
      )}
    </span>
  );
}
function Result({
  result,
  text,
  date,
}: {
  result: Reflection;
  text: string;
  date?: string;
}) {
  const { t, lang } = usePage();
  return (
    <div className="reading" tabIndex={-1}>
      <div className="line">
        <time>{dateLabel(lang, date)}</time>
        <a className="under" href="/account/history">
          {t("السجل", "History")}
        </a>
      </div>
      <h1>{t("تأمّل في يومك", "Your reflection")}</h1>
      <div className="split">
        <div className="stack reflection-paper">
          <details open={!!date}>
            <summary>
              {t("ما كتبته", "Your entry")}
              <BookOpen size={18} />
            </summary>
            <p dir="auto" className="prose">
              {text}
            </p>
          </details>
          <p className="prose" lang="ar" dir="auto">
            {result.advice}
          </p>
          <ReflectionFlow source={result.mermaid} />
          {result.trigger_words.length > 0 && (
            <div>
              <h2>{t("كلمات من يومك", "Words from your day")}</h2>
              <p dir="auto">{result.trigger_words.join(" · ")}</p>
            </div>
          )}
          <div>
            <h2>{t("خطوات مقترحة", "Suggested steps")}</h2>
            {result.actionable_tasks.map((task, i) => (
              <label className="inline task" key={i}>
                <input type="checkbox" />
                <span lang="ar" dir="auto">
                  {task}
                </span>
              </label>
            ))}
          </div>
        </div>
        <aside className="sheet stack">
          <h2>{t("مؤشرات اليوم", "Daily estimates")}</h2>
          <Indicators scores={result} />
          <Risk level={result.risk_level} />
          <strong>
            {result.need_doctor
              ? t(
                  "اقتراح باستشارة طبيب",
                  "A medical consultation was suggested",
                )
              : t("اقتراح للعناية بنفسك", "Self-care suggestion")}
          </strong>
          <p lang="ar" dir="auto">
            {result.doctor_recommendation}
          </p>
          <small>
            {t(
              "هذه تقديرات من الذكاء الاصطناعي وليست تشخيصًا.",
              "AI estimates are for reflection, not diagnosis.",
            )}
          </small>
          <a className="start" href="/n/chat">
            <Feather size={17} />
            {t("تدوينة جديدة", "New entry")}
          </a>
        </aside>
      </div>
    </div>
  );
}
type Recognition = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
};
type SpeechConstructor = new () => Recognition;
const speech = window as Window & {
  SpeechRecognition?: SpeechConstructor;
  webkitSpeechRecognition?: SpeechConstructor;
};
const Voice = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
function Dictate({ append }: { append: (s: string) => void }) {
  const { t, lang } = usePage();
  const [active, setActive] = useState(false);
  const [failed, fail] = useState(false);
  const recorder = useRef<Recognition | null>(null);
  useEffect(() => () => recorder.current?.abort(), []);
  if (!Voice) return null;
  function toggle() {
    if (active) {
      recorder.current?.stop();
      return;
    }
    if (!Voice) return;
    try {
      const r = new Voice();
      recorder.current = r;
      r.lang = lang === "ar" ? "ar-EG" : "en-US";
      r.onresult = (e) => append(e.results[0][0].transcript);
      r.onerror = () => fail(true);
      r.onend = () => setActive(false);
      fail(false);
      r.start();
      setActive(true);
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <button type="button" onClick={toggle} aria-pressed={active}>
        {active ? <Square size={16} /> : <Mic size={18} />}
        {active ? t("توقّف", "Stop") : t("إملاء", "Dictate")}
      </button>
      {failed && (
        <small role="alert">
          {t(
            "تعذّر الإملاء. تحقّق من إذن الميكروفون.",
            "Dictation unavailable. Check microphone permission.",
          )}
        </small>
      )}
    </>
  );
}
export function Diary() {
  const { data, t, lang } = usePage();
  const [question] = useState(() => readPrompt(location.hash));
  const [text, write] = useState("");
  const [sleep, setSleep] = useState(7);
  const [result, setResult] = useState<Reflection>();
  const [busy, loading] = useState(false);
  const [problem, setProblem] = useState("");
  const [draft, showDraft] = useState<Preview>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const live = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (busy) live.current?.scrollIntoView({ block: "nearest" });
  }, [busy, !!draft?.mermaid]);
  const [check, setCheck] = useState(false);
  useEffect(() => {
    if (result) {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>(".reading")?.focus();
    }
  }, [result]);
  if (data.props.failed)
    return (
      <div className="quiet">
        <h1>{t("تعذّر فتح التدوينة", "Entry unavailable")}</h1>
        <a href="/account/history">
          {t("العودة إلى السجل", "Back to history")}
        </a>
      </div>
    );
  const saved = data.props.saved;
  if (saved)
    return (
      <Result result={saved} text={original(saved.text)} date={saved.date} />
    );
  if (result) return <Result result={result} text={text} />;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!check || busy || !text.trim()) return;
    const form = new FormData(e.currentTarget);
    setProblem("");
    loading(true);
    const controller = new AbortController();
    active.current = controller;
    try {
      const reflection = await reflect(
        {
          text,
          provider: personalKey() ? "personal" : "shared",
          locale: lang,
          sleep_hours: sleep,
          energy_level: Number(form.get("energy")),
          appetite: form.get("appetite"),
          symptoms: form.getAll("symptoms"),
        },
        controller.signal,
        showDraft,
      );
      if (controller.signal.aborted) return;
      try {
        await saveLocal(data.email, text, reflection);
      } catch {
        throw Error("save_failed");
      }
      setResult(reflection);
    } catch (error) {
      if (!controller.signal.aborted)
        setProblem(
          error instanceof Error && error.message === "save_failed"
            ? "save"
            : "error",
        );
    } finally {
      active.current = null;
      showDraft(undefined);
      loading(false);
    }
  }
  return (
    <form onSubmit={submit} className="compose">
      <div className="reflection-nav">
        <time>{dateLabel(lang)}</time>
        <a href="/account/history">
          <BookOpen size={17} />
          {t("تأملاتي", "My reflections")}
        </a>
      </div>
      <h1>
        {check
          ? t("كيف كان يومك؟", "A little context")
          : t("ماذا بقي في بالك؟", "What’s on your mind?")}
      </h1>
      <div className="sheet stack">
        <Friend i={check ? 4 : 3} account />
        {!check && (
          <>
            <textarea
              dir="auto"
              aria-label={t("يومياتي", "Journal entry")}
              value={text}
              onChange={(e) => write(e.target.value)}
              placeholder={
                question
                  ? moodPrompt(
                      t,
                      question.period,
                      question.mood,
                      question.variant,
                    )
                  : t(
                      "ابدأ بلحظة واحدة من يومك…",
                      "Start with a moment from today…",
                    )
              }
              maxLength={16000}
              autoComplete="off"
            />
            <div className="line">
              <Dictate
                append={(s) => write((old) => (old ? old + " " + s : s))}
              />
              <button
                type="button"
                className="start"
                disabled={!text.trim()}
                onClick={() => {
                  setCheck(true);
                  // Start loading before the stream occupies a worker.
                  void import("./renderFlow").catch(() => {});
                }}
              >
                {t("متابعة", "Continue")}
                <ArrowRight size={18} />
              </button>
            </div>
          </>
        )}
        <fieldset hidden={!check} disabled={busy}>
          <div className="stack">
            <label>
              {t("ساعات النوم", "Hours of sleep")} ·{" "}
              {sleep.toLocaleString(lang)}
              <input
                type="range"
                min="0"
                max="12"
                value={sleep}
                onChange={(e) => setSleep(Number(e.target.value))}
              />
            </label>
            <div className="pair">
              <label>
                {t("الطاقة", "Energy")}
                <select name="energy" defaultValue="2">
                  <option value="1">{t("منخفضة", "Low")}</option>
                  <option value="2">{t("متوسطة", "Medium")}</option>
                  <option value="3">{t("عالية", "High")}</option>
                </select>
              </label>
              <label>
                {t("الشهية", "Appetite")}
                <select name="appetite" defaultValue="Normal">
                  <option value="Low">{t("منخفضة", "Low")}</option>
                  <option value="Normal">{t("طبيعية", "Normal")}</option>
                  <option value="High">{t("مرتفعة", "High")}</option>
                </select>
              </label>
            </div>
            <fieldset>
              <legend>
                {t("أعراض جسدية، إن وُجدت", "Physical symptoms, if any")}
              </legend>
              <div className="row">
                {[
                  ["headache", t("صداع", "Headache")],
                  ["chest_pain", t("ألم في الصدر", "Chest pain")],
                  ["fatigue", t("إرهاق", "Fatigue")],
                ].map(([value, label]) => (
                  <label key={value} className="inline">
                    <input type="checkbox" name="symptoms" value={value} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <small>
              {t(
                "تُحفظ النتيجة في هذا المتصفح فقط. للمعالجة الخارجية استخدم نصًا تجريبيًا بلا تفاصيل شخصية أو حساسة.",
                "History stays in this browser. Use only non-sensitive examples for external processing.",
              )}{" "}
              <a className="under" href="/setup-api-key">
                {personalKey()
                  ? t("مفتاح شخصي", "Personal key")
                  : t("استخدم مفتاحك", "Use your key")}
              </a>
            </small>
            {problem && (
              <div role="alert">
                {problem === "save" ? (
                  t(
                    "تعذّر الحفظ. نصّك ما زال هنا.",
                    "Saving failed. Your draft is still here.",
                  )
                ) : problem === "login" ? (
                  <a className="under" target="_blank" href="/login">
                    {t("أعد تسجيل الدخول", "Sign in again")}
                  </a>
                ) : (
                  <>
                    {t(
                      "تعذّر التحليل. نصّك ما زال هنا.",
                      "Analysis unavailable. Your draft is still here.",
                    )}{" "}
                    <a className="under" href="/setup-api-key">
                      {t("راجع المفتاح", "Check key")}
                    </a>
                  </>
                )}
              </div>
            )}
            <div className="line">
              <button type="button" onClick={() => setCheck(false)}>
                {t("تعديل النص", "Edit entry")}
              </button>
              <button disabled={busy} className="start">
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    {t("جارٍ التحليل", "Reflecting")}
                  </>
                ) : (
                  t("تحليل وحفظ", "Analyze and save")
                )}
              </button>
            </div>
          </div>
        </fieldset>
        {busy && (
          <div ref={live} className="stack live-reflection" aria-busy="true">
            <div className="line">
              <strong role="status">
                {t("مسوّدة التأمّل", "Draft reflection")} ·{" "}
                {draft?.provider ?? "Gemini"}
              </strong>
              <button type="button" onClick={() => active.current?.abort()}>
                {t("إيقاف", "Stop")}
              </button>
            </div>
            <ReflectionFlow source={draft?.mermaid} />
            <p className="prose" dir="auto">
              {draft?.advice}
            </p>
          </div>
        )}
      </div>
    </form>
  );
}
function Trend({ entries }: { entries: Entry[] }) {
  const { t, lang } = usePage();
  const [metric, choose] = useState(0);
  const [at, focus] = useState(0);
  const current = entries[at];
  const samples = entries.slice().reverse();
  const x = (i: number) =>
    samples.length === 1 ? 300 : 10 + (i * 580) / (samples.length - 1);
  const y = (e: Entry) => 130 - e[metrics[metric]] * 12;
  return (
    <div className="sheet stack">
      <div className="row">
        {[
          t("القلق", "Anxiety"),
          t("التوتر", "Stress"),
          t("الاكتئاب", "Depression"),
        ].map((label, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={i === metric}
            onClick={() => choose(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <svg
        className="trend"
        viewBox="0 0 600 142"
        aria-hidden="true"
        style={{ color: colors[metric] }}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const pos = (e.clientX - box.left) / box.width;
          focus(
            entries.length -
              1 -
              Math.round(
                Math.min(1, Math.max(0, (pos * 600 - 10) / 580)) *
                  (entries.length - 1),
              ),
          );
        }}
      >
        {[10, 70, 130].map((v) => (
          <path key={v} d={"M0 " + v + "h600"} stroke="var(--rule)" />
        ))}
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          points={samples.map((e, i) => x(i) + "," + y(e)).join(" ")}
        />
        <circle
          cx={x(samples.length - at - 1)}
          cy={y(current)}
          r="6"
          fill="currentColor"
        />
      </svg>
      <div className="line">
        <button
          disabled={at === entries.length - 1}
          onClick={() => focus(at + 1)}
        >
          {t("أقدم", "Older")}
        </button>
        <span>
          {dateLabel(lang, current.date)} ·{" "}
          <bdi>{current[metrics[metric]]}/10</bdi>
        </span>
        <button disabled={!at} onClick={() => focus(at - 1)}>
          {t("أحدث", "Newer")}
        </button>
      </div>
    </div>
  );
}
export function History() {
  const { data, t, lang } = usePage();
  const [local, setLocal] = useState<Awaited<ReturnType<typeof localEntries>>>(
    [],
  );
  const [selected, select] = useState(location.hash);
  useEffect(() => {
    const change = () => select(location.hash);
    window.addEventListener("hashchange", change);
    void localEntries(data.email)
      .then(setLocal)
      .catch(() => {});
    return () => window.removeEventListener("hashchange", change);
  }, [data.email]);
  const saved = local.find((e) => "#" + e.token === selected);
  if (saved)
    return (
      <Result result={saved} text={original(saved.text)} date={saved.date} />
    );
  const entries = [...local, ...(data.props.entries ?? [])];
  return (
    <>
      <div className="line">
        <h1>{t("تأملاتي", "My reflections")}</h1>
        {!!entries.length && (
          <a
            className="under"
            href={
              local.length
                ? "data:text/csv;charset=utf-8," +
                  encodeURIComponent(
                    [
                      "Date,Anxiety,Stress,Depression,Entry",
                      ...entries.map((e) =>
                        [
                          e.date,
                          e.anxiety,
                          e.stress,
                          e.depression,
                          '"' +
                            original(e.text)
                              .replace(/^[=+@-]/, "'$&")
                              .replaceAll('"', '""') +
                            '"',
                        ].join(","),
                      ),
                    ].join("\n"),
                  )
                : "/download_history"
            }
            download="journal.csv"
          >
            <Download size={18} />
            {t("تنزيل CSV", "Download CSV")}
          </a>
        )}
      </div>
      <div className="reflection-nav">
        <a href="/history">
          <BookOpen size={17} />
          {t("سجل اليوميات", "Journal history")}
        </a>
        {!!entries.length && (
          <a href="/n/chat">
            <Feather size={17} />
            {t("تأمّل جديد", "New reflection")}
          </a>
        )}
      </div>
      {!entries.length ? (
        <div className="quiet">
          <Friend i={2} account />
          <p>
            {t(
              "ستجد تدويناتك هنا بعد أول تحليل.",
              "Your entries will appear here after your first reflection.",
            )}
          </p>
          <a className="start" href="/n/chat">
            {t("ابدأ الكتابة", "Start writing")}
          </a>
        </div>
      ) : (
        <div className="split history">
          <Trend entries={entries} />
          <div>
            {entries.map((entry) => (
              <a
                className="story stack"
                key={entry.token}
                href={entryLink(entry.token)}
              >
                <time>{dateLabel(lang, entry.date)}</time>
                <p dir="auto">{original(entry.text)}</p>
                <Indicators scores={entry} />
                <Risk level={entry.risk_level} />
              </a>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
