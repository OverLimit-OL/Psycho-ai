import { scoped } from "./accountScope";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  PencilLine,
  RefreshCw,
  X,
} from "lucide-react";
import { usePage } from "./model";
import { usePreferences } from "./preferences";
import { Friend } from "./Play";
import { moodPrompt, promptCount, type DayPeriod } from "./moodPrompts";
import "./onboarding.css";

const flag = scoped("psychoai.welcome.v1");
function dismissed() {
  try {
    return localStorage.getItem(flag) === "done";
  } catch {
    return false;
  }
}

export function Onboarding({
  empty,
  period,
}: {
  empty: boolean;
  period: DayPeriod;
}) {
  const { t, lang, data, startTour } = usePage();
  const [prefs, change] = usePreferences();
  const [hidden, hide] = useState(dismissed);
  const [writing, next] = useState(false);
  const [name, rename] = useState(prefs.name);
  const [color, choose] = useState(prefs.color);
  const [variant, shuffle] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const guest = data.props.staticPreview;
  const invite = empty && !hidden;
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const colors = [
    ["periwinkle", t("بنفسجي", "Periwinkle"), "#c2beff"],
    ["ocean", t("محيطي", "Ocean"), "#97d3ff"],
    ["sage", t("مريمي", "Sage"), "#99debe"],
    ["rose", t("وردي", "Rose"), "#ffb8cd"],
    ["apricot", t("مشمشي", "Apricot"), "#ffca97"],
  ] as const;
  function finish() {
    try {
      localStorage.setItem(flag, "done");
    } catch {
      /* Keep this visit usable. */
    }
    hide(true);
    dialog.current?.close();
  }
  function open() {
    rename(prefs.name);
    choose(prefs.color);
    shuffle(0);
    next(false);
    dialog.current?.showModal();
    heading.current?.focus();
  }
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("onboarding") !== "1") return;
    url.searchParams.delete("onboarding");
    history.replaceState(history.state, "", url);
    dialog.current?.showModal();
    heading.current?.focus();
  }, []);
  function start() {
    change(guest && !data.props.account ? { name: name.trim(), color } : { color });
    finish();
  }
  const dir = lang === "ar" ? "rtl" : "ltr";
  return (
    <div className="first-steps" dir={dir}>
      {invite ? (
        <section className="welcome-strip">
          <Friend i={4} />
          <div>
            <strong>
              {t("أهلًا بك في يومياتك", "Welcome to your journal")}
            </strong>
            <p>
              {t(
                "اختر لونك، ثم خذ جولة قصيرة حتى تصل إلى صفحتك الأولى.",
                "Pick your color, then take a short tour that ends on your first page.",
              )}
            </p>
          </div>
          <button
            className="welcome-action"
            onClick={open}
            aria-haspopup="dialog"
          >
            {t("لنبدأ", "Get started")}
            <Arrow size={17} />
          </button>
          <button
            className="welcome-close"
            onClick={finish}
            aria-label={t("تخطّي الترحيب", "Dismiss welcome")}
          >
            <X size={18} />
          </button>
        </section>
      ) : null}
      <dialog ref={dialog} aria-labelledby="welcome-title" onCancel={finish}>
        <div className="welcome-top">
          <span>
            {writing
              ? t("تدوينتك الأولى", "Your first entry")
              : t("أهلًا بك", "Welcome")}
          </span>
          <button
            className="welcome-close"
            onClick={finish}
            aria-label={t("إغلاق", "Close")}
          >
            <X size={19} />
          </button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <Friend i={writing ? 3 : 4} />
          <Friend i={writing ? 4 : 3} />
        </div>
        <h2 id="welcome-title" ref={heading} tabIndex={-1}>
          {writing
            ? t("ابدأ بجملة واحدة", "Start with one sentence")
            : t("اجعل يومياتك تشبهك", "Make this journal yours")}
        </h2>
        {writing ? (
          <>
            <p>
              {t(
                "اكتب عن لحظة واحدة من يومك. ماذا حدث؟ وكيف شعرت؟",
                "Pick one moment from today. What happened, and how did it feel?",
              )}
            </p>
            <div className="welcome-question">
              <span aria-live="polite">
                {moodPrompt(t, period, null, variant)}
              </span>
              <button onClick={() => shuffle((variant + 1) % promptCount)}>
                <RefreshCw size={15} />
                {t("غيّر السؤال", "Try another")}
              </button>
            </div>
            <p className="welcome-hint">
              {guest
                ? t(
                    "تُحفظ كتاباتك تلقائيًا في هذا المتصفح. تجدها لاحقًا في «يومياتي».",
                    "Your writing saves automatically in this browser. Find it later in My Journal.",
                  )
                : t(
                    "يمكنك الكتابة أولًا، ثم اختيار ما إذا كنت تريد طلب ردّ من الذكاء الاصطناعي.",
                    "Write first, then decide whether to request an AI reflection.",
                  )}
            </p>
            <a
              className="welcome-action"
              onClick={start}
              href={`${guest ? "/write" : "/n/chat"}#prompt-5-${period}-${variant}`}
            >
              <PencilLine size={18} />
              {t("اكتب عن هذا السؤال", "Write with this question")}
            </a>
            <div className="welcome-footer">
              <button
                onClick={() => {
                  next(false);
                  heading.current?.focus();
                }}
              >
                {t("رجوع", "Back")}
              </button>
              <a onClick={start} href={guest ? "/write?new=1" : "/n/chat"}>
                {t("ابدأ بصفحة فارغة", "Start with a blank page")}
              </a>
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              next(true);
              heading.current?.focus();
            }}
          >
            <p>
              {guest
                ? t(
                    "اختر ما يناسبك، ثم جرّب أدوات يومياتك خطوة بخطوة.",
                    "Pick what feels right, then try the journal tools one at a time.",
                  )
                : t(
                    "اختر لونًا ليومياتك في هذا المتصفح.",
                    "Choose a journal color for this browser.",
                  )}
            </p>
            {guest && !data.props.account && (
              <label>
                {t(
                  "بأي اسم نناديك؟ (اختياري)",
                  "What should we call you? (optional)",
                )}
                <input
                  dir="auto"
                  autoComplete="off"
                  maxLength={60}
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                  placeholder={t("اسمك أو لقبك", "Name or nickname")}
                />
              </label>
            )}
            <fieldset>
              <legend>{t("لون التطبيق", "App color")}</legend>
              <div>
                {colors.map(([id, label, swatch]) => (
                  <button
                    type="button"
                    key={id}
                    aria-pressed={color === id}
                    aria-label={label}
                    title={label}
                    style={{ background: swatch }}
                    onClick={() => choose(id)}
                  >
                    {color === id && <Check size={20} />}
                  </button>
                ))}
              </div>
            </fieldset>
            <button
              className="welcome-action tour-start"
              type="button"
              onClick={() => {
                start();
                startTour();
              }}
            >
              {guest
                ? t("خذ جولة", "Show me around")
                : t("جولة في اليوميات المحلية", "Tour the local journal")}
              <Arrow size={18} />
            </button>
            <div className="welcome-footer">
              <button className="welcome-skip" type="button" onClick={finish}>
                {t("تخطّ الآن", "Skip for now")}
              </button>
              <button className="direct-write" type="submit">
                {t("انتقل للكتابة", "Go straight to writing")}
              </button>
            </div>
          </form>
        )}
      </dialog>
      {!invite && (
        <button
          className="welcome-replay"
          aria-haspopup="dialog"
          onClick={open}
        >
          <BookOpen size={16} />
          {t("دليل البداية", "Getting started")}
        </button>
      )}
    </div>
  );
}
