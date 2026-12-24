import penIllustration from "./journal-pen-generated.svg";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  RefreshCw,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import type { Translator } from "./model";
import pen from "./open-book.webp";
import { type Copy, Example, stress } from "./Previews";

export function writingPrompts(t: Translator, playful: boolean) {
  const questions = [
    [
      t(
        "ما اللحظة التي تمنّيت لو طالت قليلًا؟",
        "Which moment did you wish had lasted a little longer?",
      ),
      t(
        "أين كنت؟ ما التفصيل الذي تودّ الاحتفاظ به؟",
        "Where were you? Pick one detail you want to remember.",
      ),
    ],
    [
      t(
        "ما الذي شغل بالك وأنت في طريقك إلى البيت؟",
        "What followed you home today?",
      ),
      t(
        "اكتب الفكرة كما خطرت لك، حتى لو بقيت من دون جواب.",
        "Write the thought as it came to you. You can leave it unanswered.",
      ),
    ],
    [
      t("متى تغيّر مزاجك اليوم؟", "When did your mood shift today?"),
      t(
        "صف ما كان يحدث قبلها وما شعرت به بعدها.",
        "Describe what happened just before and how you felt afterwards.",
      ),
    ],
    [
      t(
        "ما الذي تودّ أن تقوله لنفسك غدًا؟",
        "What would you like to tell yourself tomorrow?",
      ),
      t(
        "ابدأ برسالة قصيرة، كما لو كنت تكتب إلى صديق.",
        "Try a short note, the kind you might send to a friend.",
      ),
    ],
  ];
  if (playful) {
    questions[1][0] = t(
      "ما الفكرة التي تكرّر نفسها اليوم؟",
      "Which thought keeps coming back today?",
    );
    questions[2] = [
      t("متى شعرت بالسكينة اليوم؟", "When did you feel at ease today?"),
      t(
        "ما الذي كان حولك في تلك اللحظة؟",
        "What could you see or hear around you?",
      ),
    ];
    questions[3][0] = t(
      "ما الذي يمكنه الانتظار إلى الغد؟",
      "What can wait until tomorrow?",
    );
    questions.push([
      t("ما الذي أثقل قلبك اليوم؟", "What felt heavy today?"),
      t(
        "اكتب ما تمنّيت أن يسمعه أحد منك.",
        "Write what you wish someone had heard.",
      ),
    ]);
  }
  return questions;
}

export function Practice({
  t,
  copy = t,
  questions,
  inputDir,
  index,
  select,
}: Copy & {
  inputDir?: "rtl" | "ltr";
  questions: string[][];
  index: number;
  select: (n: number) => void;
}) {
  const [preview, showPreview] = useState(false);

  const [draft, write] = useState("");
  const [cleared, remember] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  function download() {
    const link = document.createElement("a");
    link.download = "PsychoAI.txt";
    link.href = URL.createObjectURL(
      new Blob([draft], { type: "text/plain;charset=utf-8" }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <section id="practice" className="guide">
      <div className="prompt" dir={t("rtl", "ltr")}>
        <h2>{t("ابدأ بسطر واحد", "Start with one line")}</h2>
        <div aria-live="polite">
          <p key={index}>{questions[index][0]}</p>
          <span>{questions[index][1]}</span>
        </div>
        <button onClick={() => select((index + 1) % questions.length)}>
          <RefreshCw size={17} />
          {t("سؤال آخر", "Another prompt")}
        </button>
      </div>
      <div className="scratch" dir={t("rtl", "ltr")}>
        <label htmlFor="scratchpad">
          {t("مسوّدة للتجربة", "Practice page")}
        </label>
        <textarea
          ref={editor}
          id="scratchpad"
          dir={inputDir ?? (draft.trim() ? "auto" : t("rtl", "ltr"))}
          rows={4}
          autoComplete="off"
          spellCheck={false}
          value={draft}
          placeholder={t("أذكر أنّني…", "I remember…")}
          onChange={(e) => {
            write(e.target.value);
            remember("");
          }}
        />
        <div className="tools">
          <button disabled={!draft.trim()} onClick={download}>
            <Download size={18} />
            {t("تنزيل النص", "Download text")}
          </button>
          <button
            className="preview-toggle"
            aria-expanded={preview}
            aria-controls="practice-example"
            onClick={() => showPreview(!preview)}
          >
            <Sparkles size={17} />
            {preview
              ? t("إخفاء المثال", "Hide example")
              : t("معاينة مثال لتحليل Gemini", "Preview sample reflection")}
          </button>
          {cleared ? (
            <button
              onClick={() => {
                write(cleared);
                remember("");
                editor.current?.focus();
              }}
            >
              <Undo2 size={18} />
              {t("تراجع", "Undo")}
            </button>
          ) : (
            <button
              disabled={!draft}
              onClick={() => {
                remember(draft);
                write("");
              }}
            >
              <Trash2 size={16} />
              {t("مسح", "Clear")}
            </button>
          )}
        </div>
        <div id="practice-example" aria-live="polite">
          {preview && <Example copy={copy} index={index} t={t} />}
        </div>
        <small>
          {copy(
            "لا نرسل هذه المسوّدة للتحليل ولا نحفظها في حسابك. نزّل نسخة قبل مغادرة الصفحة.",
            "This draft stays on this page. It isn’t analyzed or saved to an account. Download it before leaving.",
          )}
        </small>
      </div>
    </section>
  );
}

export function Week({ t, copy = t }: Copy) {
  const [day, setDay] = useState(2);
  const [metric, setMetric] = useState(0);
  const locale = t("ar", "en");
  const days = [
    t("سبت", "Sat"),
    t("أحد", "Sun"),
    t("إثنين", "Mon"),
    t("ثلاثاء", "Tue"),
    t("أربعاء", "Wed"),
    t("خميس", "Thu"),
    t("جمعة", "Fri"),
  ];
  const labels = [
    t("التوتر", "Stress"),
    t("القلق", "Anxiety"),
    t("الاكتئاب", "Depression"),
  ];
  const values = [stress, [4, 3, 7, 3, 2, 2, 1], [2, 2, 3, 2, 1, 2, 1]][metric];
  const notes = [
    copy(
      "بدأت الأسبوع بقائمة طويلة. ظللت أتنقّل بين المهام من دون أن أنهي أيًّا منها.",
      "I started the week with a long list. I kept switching tasks without finishing any of them.",
    ),
    copy(
      "أنهيت المسوّدة الأولى وأغلقت الحاسوب قبل العشاء.",
      "I finished the first draft and shut my laptop before dinner.",
    ),
    copy(
      "ظللت أفكّر في اجتماع الغد طوال الطريق. ثم مشيت مع صديقي وهدأت قليلًا.",
      "I kept thinking about tomorrow’s meeting on the way home. Walking with a friend helped me unwind.",
    ),
    copy(
      "انتهى الاجتماع. كان أول سؤال أسهل ممّا توقّعت، لكنني ما زلت أفكّر في إجابتي.",
      "The meeting is over. The first question was easier than I expected, but I’m still replaying my answer.",
    ),
    copy(
      "تركت الهاتف في البيت ومشيت حتى المخبز. انتبهت لرائحة الخبز من آخر الشارع.",
      "I left my phone at home and walked to the bakery. I could smell the bread a block away.",
    ),
    copy(
      "عاد ضغط العمل بعد الظهر. هذه المرّة طلبت من زميلي أن يراجع معي الأولويات.",
      "Work got busy again this afternoon. This time I asked a colleague to help me sort out priorities.",
    ),
    copy(
      "قرأت ما كتبته يوم الإثنين. كنت أتوقّع أن يطول الاجتماع أكثر بكثير.",
      "I read Monday’s entry again. I’d expected the meeting to last so much longer.",
    ),
  ];
  return (
    <section id="week" className="guide">
      <div dir={t("rtl", "ltr")}>
        <h2>{copy("ما وراء الأرقام", "Behind the numbers")}</h2>
        <p>
          {copy(
            "اختر يومًا من هذا الأسبوع التخيّلي واقرأ ما كُتب فيه. قارن مثلًا بين مساء الإثنين، قبل الاجتماع، ومساء الثلاثاء بعده.",
            "Pick a day from this fictional week to read the entry behind the estimate. Compare Monday evening before the meeting with Tuesday evening after it.",
          )}
        </p>
        <small>
          {copy(
            "المؤشرات تقديرات من ١٠ مبنية على نصّ كل يوم. لا تحدّد سبب التغيّر ولا تمثّل تشخيصًا.",
            "Each estimate is based on one entry. It can’t explain what caused a change or provide a diagnosis.",
          )}
        </small>
      </div>
      <div className="week-view">
        <div
          className="measures"
          role="group"
          aria-label={t("المؤشر الأسبوعي", "Weekly measure")}
        >
          {labels.map((name, i) => (
            <button
              key={i}
              aria-pressed={metric === i}
              onClick={() => setMetric(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="week-bars">
          {days.map((name, i) => (
            <button
              key={i}
              aria-pressed={i === day}
              style={{ "--score": values[i] / 10 } as CSSProperties}
              onClick={() => setDay(i)}
              aria-label={
                name + " · " + labels[metric] + " " + values[i] + "/10"
              }
            >
              <span>{values[i].toLocaleString(locale)}</span>
              <i />
              {name}
            </button>
          ))}
        </div>
        <div dir={t("rtl", "ltr")} className="excerpt" aria-live="polite">
          <small>
            {days[day]} · {labels[metric]}{" "}
            <bdi dir="ltr">{values[day].toLocaleString(locale)}/10</bdi>
          </small>
          <p key={day}>{notes[day]}</p>
        </div>
      </div>
    </section>
  );
}

function JournalIllustration() {
  const notebook = useRef<HTMLImageElement>(null);
  const [selected, setSelected] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const hold = useRef<{ x: number; y: number; timer: number } | null>(null);
  const retreat = useRef<number | undefined>(undefined);

  function cancelHold() {
    window.clearTimeout(hold.current?.timer);
    window.clearTimeout(retreat.current);
    hold.current = null;
    setPeeking(false);
  }

  useEffect(() => {
    function checkSelection() {
      const selection = document.getSelection();
      setSelected(
        Boolean(
          !matchMedia("(pointer: coarse)").matches &&
          notebook.current &&
          selection &&
          !selection.isCollapsed &&
          selection.containsNode(notebook.current, true),
        ),
      );
    }
    checkSelection();
    document.addEventListener("selectionchange", checkSelection);
    window.addEventListener("blur", cancelHold);
    return () => {
      document.removeEventListener("selectionchange", checkSelection);
      window.removeEventListener("blur", cancelHold);
      window.clearTimeout(hold.current?.timer);
      window.clearTimeout(retreat.current);
    };
  }, []);
  return (
    <div
      className="notebook-art"
      data-selected={selected || peeking}
      onTouchStart={({ touches }) => {
        cancelHold();
        if (touches.length !== 1) return;
        const { clientX: x, clientY: y } = touches[0];
        hold.current = {
          x,
          y,
          timer: window.setTimeout(() => setPeeking(true), 500),
        };
      }}
      onTouchMove={({ touches }) => {
        const start = hold.current;
        if (!start) return;
        if (
          touches.length !== 1 ||
          Math.hypot(
            touches[0].clientX - start.x,
            touches[0].clientY - start.y,
          ) > 10
        )
          cancelHold();
      }}
      onTouchCancel={cancelHold}
      onTouchEnd={() => {
        if (!hold.current) return;
        window.clearTimeout(hold.current.timer);
        hold.current = null;
        // Give the peek time to finish even if the finger lifts at the threshold.
        retreat.current = window.setTimeout(() => setPeeking(false), 1000);
      }}
      onContextMenu={(event) => {
        if (hold.current) event.preventDefault();
      }}
    >
      <span className="cat-peek" aria-hidden="true" />
      <img
        ref={notebook}
        src={penIllustration}
        draggable={false}
        width="1080"
        height="1080"
        loading="lazy"
        alt=""
      />
    </div>
  );
}

export function GettingStarted({
  t,
  copy = t,
  playful,
}: Copy & { playful: boolean }) {
  const steps = [
    [
      copy("أنشئ حسابك", "Create an account"),
      copy(
        "سجّل ببريدك الإلكتروني وكلمة مرور. استخدم حروفًا إنجليزية عند كتابة اسمك.",
        "Register with an email and password. Enter your name using English letters.",
      ),
    ],
    [
      copy("اربط مفتاح Gemini", "Connect your Gemini key"),
      copy(
        "قبل أول تحليل، ستحتاج إلى مفتاح API خاص بك. ألصقه في صفحة الإعداد داخل حسابك. يمكنك استبداله لاحقًا من الإعدادات.",
        "Before your first analysis, you’ll need a personal API key. Paste it into the key setup page after signing in. You can replace it later in Settings.",
      ),
    ],
    [
      copy("اكتب وراجع قبل الإرسال", "Review before sending"),
      copy(
        "اكتب تدوينتك وأضف تفاصيل النوم والطاقة والشهية. اختر «تحليل وحفظ» لتصلك قراءة بالعربية وتعود إليها في سجلّك.",
        "Write an entry and add sleep, energy and appetite details. Choose “Analyze and save” for an Arabic reflection you can revisit in History.",
      ),
    ],
  ];
  return (
    <section id="begin" className="guide">
      {playful ? (
        <JournalIllustration />
      ) : (
        <img src={pen} width="1080" height="1080" loading="lazy" alt="" />
      )}
      <div dir={t("rtl", "ltr")}>
        <h2>{copy("قبل أول تدوينة", "Before your first entry")}</h2>
        <ol>
          {steps.map(([label, copy], i) => (
            <li key={i}>
              <h3>{label}</h3>
              <p>{copy}</p>
              {i === 1 && (
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                >
                  Google AI Studio <ArrowUpRight size={16} />
                </a>
              )}
            </li>
          ))}
        </ol>
        <a className="start" href="/register">
          {t("إنشاء حساب", "Create account")}
          <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}
