import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  Globe2,
  Feather,
  Orbit,
  MoonStar,
  Menu,
  X,
  PenLine,
  History,
  BookOpen,
  ChevronDown,
} from "lucide-react";
import { Landscape, Wave } from "./Art";
import "@fontsource-variable/figtree";
import "@fontsource-variable/readex-pro";
import "@fontsource-variable/noto-sans-arabic";
import "@fontsource/amiri/700.css";
import "@fontsource/averia-serif-libre/400.css";
import "./style.css";
const root = document.getElementById("root")!;
const concept = root.dataset.concept!,
  night = concept === "night",
  journal = concept === "journal",
  precision = concept === "precision";
const Logo = night ? MoonStar : journal ? Feather : Orbit;
function App() {
  const [en, setEn] = useState(() => {
    try {
      return localStorage.getItem("psychoai.lang") === "en";
    } catch {
      return false;
    }
  });
  const [open, toggle] = useState(false),
    [step, select] = useState(0);
  const t = (ar: string, eng: string) => (en ? eng : ar);
  const lang = t("ar", "en");
  document.documentElement.lang = lang;
  document.documentElement.dir = t("rtl", "ltr");
  const titles = journal
    ? [t("يومياتك،", "Your journal,"), t("بكلماتك أنت.", "in your words.")]
    : night
      ? [t("كيف كان يومك؟", "How was your day?")]
      : [
          t("افهم مشاعرك", "Understand your"),
          t("بوضوح أكبر.", "emotions better."),
        ];
  const how = t("كيف يعمل؟", "How it works"),
    faq = t("أسئلة شائعة", "FAQ"),
    start = t("ابدأ الكتابة", "Start writing");
  const brand = (
    <a href="#top" className="brand" dir="ltr">
      <Logo size={32} strokeWidth={1.6} />
      PsychoAI
    </a>
  );
  const nav = (
    <>
      <a href="#how">{how}</a>
      <a href="#privacy">{t("خصوصية بياناتك", "Your data")}</a>
      <a href="#faq">{faq}</a>
    </>
  );
  const login = (
    <a className="login" href="/login">
      {t("تسجيل الدخول", "Sign in")}
    </a>
  );
  const cta = (
    <a className="cta" href="/register">
      {start}
      <ArrowRight size={21} />
    </a>
  );
  const steps = [
    [
      PenLine,
      t("اكتب ما يشغلك", "Put it into words"),
      t(
        "دوّن ما حدث اليوم كتابةً أو بالإملاء الصوتي إن كان متاحًا. أضف كيف نمت، ومستوى طاقتك وشهيتك وما شعرت به جسديًا.",
        "Write about your day or dictate in supported browsers. Add how you slept, your energy, appetite and physical symptoms.",
      ),
    ],
    [
      BookOpen,
      t("اقرأ تأملاتك", "Read your reflection"),
      t(
        "راجع الكلمات التي لفتت الانتباه في يومياتك، واقرأ اقتراحات عملية باللغة العربية. اختر ما يناسب يومك.",
        "Review highlighted phrases and practical suggestions in Arabic. Choose what fits your day.",
      ),
    ],
    [
      History,
      t("عُد إلى أيامك", "Look back over time"),
      t(
        "افتح تدوينة سابقة، وتتبّع تغيّر مؤشراتك على الرسم البياني، أو نزّل نسخة من سجلك بصيغة CSV.",
        "Revisit an entry, follow changes in your chart or download a CSV copy of your history.",
      ),
    ],
  ] as const;
  const questions = [
    [
      t("أين تذهب يومياتي؟", "Where do my entries go?"),
      t(
        "عند طلب التحليل تُرسل التدوينة ومعلوماتك اليومية إلى Google Gemini. يحفظ التطبيق نص التدوينة والنتائج في سجل حسابك. يمكنك حذف الحساب وسجله من الإعدادات.",
        "When you request analysis, your entry and check-in details go to Google Gemini. The app stores your entry and results in your account history. You can delete your account and its history in settings.",
      ),
    ],
    [
      t("ماذا أحتاج للبدء؟", "What do I need to start?"),
      t(
        "أنشئ حسابًا وأضف مفتاح Gemini API الخاص بك قبل أول تحليل. يمكنك الحصول عليه من Google AI Studio. يخزّن التطبيق المفتاح مشفّرًا.",
        "Create an account and add your own Gemini API key from Google AI Studio before your first analysis. The app stores the key in encrypted form.",
      ),
    ],
    [
      t("هل هذه النتائج تشخيص طبي؟", "Is this a medical diagnosis?"),
      t(
        "لا. المؤشرات تقديرات يولّدها الذكاء الاصطناعي للتأمل الشخصي، وقد تخطئ. لا تحلّ محل استشارة مختص.",
        "No. These AI estimates are for personal reflection and can be wrong. They do not replace professional care.",
      ),
    ],
    [
      t("ما لغة النتائج؟", "What language are the results in?"),
      t(
        "يمكنك تصفّح هذه الصفحة بالعربية والإنجليزية. واجهة اليوميات ونتائج التحليل حاليًا بالعربية.",
        "This page is available in English and Arabic. The journal interface and analysis are currently in Arabic.",
      ),
    ],
  ];
  const metrics = [
    t("القلق", "Anxiety"),
    t("التوتر", "Stress"),
    t("الاكتئاب", "Depression"),
  ];
  return (
    <div
      id="top"
      className={concept}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      <div className="scene">
        {night && <Landscape night />}
        <header>
          {brand}
          <nav>{nav}</nav>
          <div className="actions">
            <button
              className="lang"
              onClick={() => {
                setEn(!en);
                try {
                  localStorage.setItem("psychoai.lang", t("en", "ar"));
                } catch {}
              }}
              lang={t("en", "ar")}
            >
              <Globe2 size={17} />
              {t("English", "العربية")}
            </button>
            {login}
            <button
              className="menu"
              aria-label={t("القائمة", "Menu")}
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
          {open && (
            <div className="drawer" onClick={() => toggle(false)}>
              {nav}
              {login}
            </div>
          )}
        </header>
        <main>
          <div className="intro">
            <h1>
              {titles.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </h1>
            <p>
              {journal
                ? t(
                    "اكتب عن يومك على مهل. يساعدك PsychoAI على ملاحظة ما يتكرّر في مشاعرك، والعودة إلى ما كتبته وقتما تشاء.",
                    "Take your time writing about today. PsychoAI helps you spot patterns in your feelings and revisit your words whenever you like.",
                  )
                : night
                  ? t(
                      "اترك هنا ما يشغلك قبل أن ينتهي اليوم. اكتب، وتأمّل مشاعرك، واختر خطوة صغيرة للغد.",
                      "Set down what’s on your mind before the day ends. Write, reflect, and choose one small step for tomorrow.",
                    )
                  : t(
                      "حوّل تدويناتك اليومية إلى مؤشرات تساعدك على تتبّع مشاعرك، مع اقتراحات عملية من الذكاء الاصطناعي.",
                      "Turn daily journal entries into insights you can track over time, with practical suggestions from AI.",
                    )}
            </p>
            <div className="buttons">
              {cta}
              {!night && (
                <a href="#how">
                  {how}
                  <ArrowDown size={17} />
                </a>
              )}
            </div>
          </div>
          {journal && <Landscape night={false} />}
          {precision && (
            <div className="instrument">
              <Wave step={step} />
              <div className="score" aria-live="polite">
                <small>{t("مثال توضيحي", "Example")}</small>
                <strong dir="ltr">
                  {[3, 6, 2][step]}
                  <small>/10</small>
                </strong>
              </div>
              <div className="tabs">
                {metrics.map((m, i) => (
                  <button
                    key={m}
                    aria-pressed={step === i}
                    onClick={() => select(i)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>
        {night && (
          <a className="down" href="#how">
            {how}
            <ChevronDown />
          </a>
        )}
      </div>
      <section id="how">
        <h2>
          {t("من أول سطر إلى نظرة أوسع", "From a first line to a wider view")}
        </h2>
        <div className="steps">
          {steps.map(([Icon, title, body]) => (
            <article key={title}>
              <Icon size={32} strokeWidth={1.4} />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="privacy">
        <h2 id="faq">{faq}</h2>
        <div>
          {questions.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        {brand}
        {cta}
      </footer>
    </div>
  );
}
createRoot(root).render(<App />);
