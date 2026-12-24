import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Map,
  Play,
  Pause,
  PencilLine,
  X,
  Shuffle,
} from "lucide-react";
import { usePage, type Translator } from "./model";
import { useJournalLinks } from "./DeskDetails";
import { Friend } from "./Play";
import "./workspace-tour.css";

function MenuGuide() {
  const { t } = usePage();
  const descriptions = [
    t("اختر مزاجك وابدأ بسؤال", "Check in and get a prompt"),
    t("ابدأ محادثة أو أكملها", "Start or resume a chat"),
    t("اكتب وافتح صفحاتك", "Write or reopen an entry"),
    t("تعرّف على عاداتك", "Explore writing patterns"),
    t("اعثر على يوم محدّد", "Find entries by date"),
  ];
  const links = useJournalLinks();
  return (
    <div className="tour-destinations">
      {links.map(({ href, label, icon: Icon }, i) => (
        <a
          key={href}
          href={href === "/write" ? "/write?new=1" : href}
          data-home-stop={i === 0 ? "dashboard" : undefined}
        >
          <Icon size={17} />
          <strong>{label}</strong>
          <span>{descriptions[i]}</span>
        </a>
      ))}
    </div>
  );
}

function stops(t: Translator) {
  return [
    {
      view: "navigation",
      target: "#top > header",
      friend: 4,
      title: t("أهلًا بك في يومياتك", "Welcome to your journal"),
      hint: t(
        "اختر وجهتك أو تابع الجولة. على الهاتف، افتح القائمة أعلى اليمين.",
        "Pick a destination or follow along. On mobile, open the menu at the top right.",
      ),
    },
    {
      view: "controls",
      target: "#top > header .actions",
      friend: 3,
      title: t("أدواتك", "Your controls"),
      hint: t(
        "من هنا غيّر اللغة، وشغّل أصوات الطبيعة، واختر المظهر الفاتح أو الداكن. افتح صورتك أو زر القائمة للوصول إلى الإعدادات.",
        "Switch languages, play nature sounds or change the theme here. Open your profile or the menu to find Settings.",
      ),
    },
    {
      view: "dashboard",
      target: ".mood-choice",
      action: ".cast-row button",
      friend: 4,
      title: t("الرئيسية", "Home"),
      hint: t(
        "اختر وجهًا يناسب شعورك. سيتغيّر سؤال اليوم، ويمكنك اختيار سؤال آخر أو فتحه في يومياتك.",
        "Choose a face to get a question for today. Shuffle it or open it in your journal.",
      ),
    },
    {
      view: "tools",
      target: ".journal-shortcuts",
      friend: 4,
      title: t("اختصاراتك", "Shortcuts"),
      hint: t(
        "راجع أسبوعك في التقارير، واسترجع تدوينة قديمة في الذكريات، أو اختر قالبًا حين تحتاج إلى فكرة للكتابة.",
        "Review your week in Reports, revisit an entry in Memories, or try a writing template when you need an idea.",
      ),
    },
    {
      view: "access",
      target: ".guest-access .access-main",
      friend: 3,
      title: t("رصيدك", "AI access"),
      hint: t(
        "هنا ترى ما تبقّى من رصيد الضيف اليومي. يمكنك استخدام مفتاحك الشخصي للردود. الكتابة في يومياتك لا تستهلك الرصيد.",
        "Check your daily guest balance here or add your own key for AI replies. Writing in your journal uses no credits.",
      ),
    },
    {
      view: "recent",
      target: ".recent-pages",
      friend: 2,
      title: t("آخر التدوينات", "Recent entries"),
      hint: t(
        "افتح تدوينة لقراءتها أو اعرض السجل كاملًا. ستظهر تدوينتك الأولى هنا بعد حفظها.",
        "Open a recent entry to read it, or browse the full history. Your first entry will appear here once you save it.",
      ),
    },
    {
      view: "week",
      target: ".week-view",
      action: ".metric-tabs button",
      friend: 3,
      title: t("آخر ٧ أيام", "Last 7 days"),
      hint: t(
        "بدّل بين المؤشرات لمقارنة المتوسطات اليومية لتحليلاتك المحفوظة خلال الأسبوع.",
        "Switch measures to compare daily averages from your saved reflections over the week.",
      ),
    },
    {
      view: "feelings",
      target: ".mood-week .week-heading",
      action: ".week-pager button",
      friend: 4,
      title: t("مشاعرك", "Mood log"),
      hint: t(
        "تنقّل بين الأسابيع بالسهمين. في الجدول يمكنك اختيار أكثر من شعور لكل يوم. تبقى العلامات في علامة التبويب هذه فقط.",
        "Use the arrows to explore other weeks. Mark several feelings for one day in the grid. These marks last only in this tab.",
      ),
    },
    {
      view: "new-entry",
      target: ".temp-toggle",
      action: ".temp-toggle",
      friend: 2,
      title: t("فضفضة", "Talk it through"),
      hint: t(
        "لديك فكرة تريد فهمها؟ جرّب زر الشبح. المحادثة المؤقتة لا تظهر في سجلّك.",
        "Want to talk something over? Try the ghost button. Temporary chats stay out of your history.",
      ),
    },
    {
      view: "insights",
      target: ".month-picker",
      action: ".month-picker a",
      friend: 3,
      title: t("إحصاءاتك", "Insights"),
      hint: t(
        "جرّب السهم للعودة إلى شهر سابق. هنا ترى عدد الأيام التي كتبت فيها وكيف تغيّر مزاجك.",
        "Use the arrows to explore another month. See how often you wrote and which moods you recorded.",
      ),
    },
    {
      view: "calendar",
      target: ".month-grid",
      action: ".month-day",
      friend: 4,
      title: t("تقويمك", "Calendar"),
      hint: t(
        "اختر يومًا لرؤية ما كتبته فيه. الوجوه الصغيرة تشير إلى مزاجك يومها.",
        "Pick a date to revisit that day. The little faces mark moods you chose.",
      ),
    },
    {
      view: "reports",
      target: ".tool-switch",
      action: ".tool-switch a",
      friend: 3,
      title: t("تقاريرك", "Reports"),
      hint: t(
        "بدّل بين الأسبوع والشهر لترى ما تكرّر في يومياتك. يمكنك كتابة تأمّل عن الفترة التي اخترتها.",
        "Switch between a week and a month. Look for patterns, then write a reflection on that period.",
      ),
    },
    {
      view: "memories",
      target: ".tool-switch",
      action: ".tool-switch button",
      friend: 2,
      title: t("ذكرياتك", "Memories"),
      hint: t(
        "جرّب «المثبّتة». حين تثبّت تدوينة في يومياتك، يسهل الرجوع إليها هنا في الأيام التالية.",
        "Try Pinned. Pin an entry in your journal and you can find it here again on a later day.",
      ),
    },
    {
      view: "templates",
      target: ".exercise",
      friend: 4,
      title: t("قوالب الكتابة", "Writing templates"),
      hint: t(
        "اختر تمرينًا لتفتح أسئلته في صفحة جديدة، أو تابع لنبدأ بصفحة فارغة. يمكنك تعديل كل سؤال.",
        "Choose an exercise to open its prompts in a draft, or continue to a fresh page. Every prompt is editable.",
      ),
    },
    {
      view: "write",
      target: ".journal-moods",
      action: ".journal-moods button",
      friend: 3,
      title: t("صفحتك جاهزة", "Your page is ready"),
      hint: t(
        "اختر مزاجك إن أحببت، ثم اكتب جملة عن لحظة من يومك. تُحفظ كتاباتك تلقائيًا في هذا المتصفح.",
        "Pick a mood if you like. Write one sentence about a moment today. Your work saves automatically in this browser.",
      ),
    },
  ];
}

// Only read labels on the highlighted controls. Journal text stays in the editor.
function response(view: string, el: HTMLElement, t: Translator) {
  const text = (selector: string) =>
    document.querySelector(selector)?.textContent?.trim() || "";
  switch (view) {
    case "week":
      return (
        text(".metric-tabs [aria-pressed=true]") +
        " · " +
        t(
          "يمثّل كل عمود يومًا. تعني الشرطة أنه لا يوجد تحليل في ذلك اليوم.",
          "Each bar shows one day. A dash means there was no reflection.",
        )
      );
    case "feelings":
      return (
        text(".week-pager bdi") +
        " · " +
        t(
          "يمكنك العودة للأسبوع الحالي بالسهم الآخر.",
          "The other arrow takes you forward a week.",
        )
      );
    case "dashboard":
      return (
        t(
          "جرّب هذا السؤال الآن أو اختر شعورًا آخر.",
          "Try this question or pick another mood.",
        ) +
        " “" +
        text(".write-now p") +
        "”"
      );
    case "new-entry":
      return el.getAttribute("aria-pressed") === "true"
        ? t(
            "أنت الآن في محادثة مؤقتة. اضغط على الشبح مرة أخرى للعودة.",
            "Temporary chat is on. Tap the ghost again to switch back.",
          )
        : t(
            "عدت للمحادثة العادية. يمكنك حفظها في يومياتك إذا أردت.",
            "Regular chat is back. You can choose to save it to your journal.",
          );
    case "insights": {
      const month = text(".month-picker strong"),
        days = text(".writing-stats > div:nth-child(3) strong");
      return t(
        `في ${month}، عدد أيام الكتابة هو ${days}. جرّب شهرًا آخر للمقارنة.`,
        `${month} · Writing days · ${days}. Try another month to compare.`,
      );
    }
    case "calendar": {
      const date = text(".day-summary h2");
      return (
        date +
        " · " +
        (document.querySelector(".day-item")
          ? t(
              "ستجد تدويناتك لهذا اليوم في ملخّصه.",
              "Your entries for this day are in its summary.",
            )
          : t(
              "يوم بلا تدوينات. يمكنك العودة إليه متى شئت.",
              "No entries that day. It’s fine to leave a little space.",
            ))
      );
    }
    case "reports":
      return (
        text(".tool-switch [aria-current]") +
        " · " +
        text(".report-period strong") +
        " — " +
        t(
          "استخدم الأسهم لتغيير الفترة.",
          "Use the arrows to explore another period.",
        )
      );
    case "memories":
      return document.querySelector(
        '.tool-switch button:last-child[aria-pressed="true"]',
      )
        ? t(
            "تظهر هنا التدوينات المثبّتة من الأيام الماضية. جرّب «الكل» للعودة.",
            "You’re looking at pinned entries from past days. Choose All to return.",
          )
        : t(
            "الآن يمكنك تصفّح كل ذكرياتك، بما فيها غير المثبّتة.",
            "All your memories are in view again, including unpinned ones.",
          );
    case "write":
      return t(
        "تتغيّر الأسئلة مع مزاجك. ابدأ بأول شيء يخطر ببالك.",
        "Your prompt follows your mood. Start with the first thing that comes to mind.",
      );
    default:
      return "";
  }
}

const linkFor = (view: string) =>
  view === "write" ? "/write?new=1" : "/" + view;

export function WorkspaceTour({
  close,
  home,
}: {
  home: string;
  close: (active: false) => void;
}) {
  const { t, data, lang } = usePage();
  const pages = stops(t);
  const current = data.view === "dashboard" ? home : data.view;
  const index = pages.findIndex((step) => step.view === current);
  const homeSteps = pages.slice(
    0,
    pages.findIndex((step) => step.view === "new-entry"),
  );
  function destination(view: string) {
    return homeSteps.some((page) => page.view === view)
      ? { href: "/dashboard", "data-home-stop": view }
      : { href: linkFor(view) };
  }
  const step = pages[index];
  const [feedback, mark] = useState("");
  const [playing, play] = useState(false);
  const [map, showMap] = useState(false);
  const [exercise, pick] = useState(0);
  const [mascot, setMascot] = useState<number>();
  const forward = useRef<HTMLAnchorElement>(null);
  const mapButton = useRef<HTMLButtonElement>(null);
  const stop = () => play(false);
  const panel = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const previous = pages[index - 1],
    next = pages[index + 1];
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const Back = lang === "ar" ? ArrowRight : ArrowLeft;

  useLayoutEffect(() => {
    if (!step) {
      close(false);
      return;
    }
    const card = panel.current!,
      frame = ring.current!;
    mark("");
    setMascot(undefined);
    showMap(false);
    if (!next) play(false);
    card.focus({ preventScroll: true });
    let target: HTMLElement | null = null;
    let raf = 0,
      feedbackFrame = 0;
    let centered = false;
    const clamp = (v: number, min: number, max: number) =>
      Math.max(min, Math.min(v, max));
    function position() {
      const w = document.documentElement.clientWidth,
        h = window.innerHeight;
      const cw = card.offsetWidth,
        ch = card.offsetHeight;
      let rect = target?.getBoundingClientRect();
      if (rect && step.view === "recent") {
        const row = target?.querySelector(".page-row")?.getBoundingClientRect();
        if (row)
          rect = new DOMRect(rect.x, rect.y, rect.width, row.bottom - rect.top);
      }
      if (
        !rect ||
        !rect.width ||
        (centered && (rect.top >= h || rect.bottom <= 0))
      ) {
        frame.hidden = true;
        card.style.left = (w - cw) / 2 + "px";
        card.style.top = Math.max(10, h - ch - 14) + "px";
        return;
      }
      const gap = 21;
      const side =
        data.view === "dashboard"
          ? null
          : rect.right + cw + gap + 12 <= w
            ? rect.right + gap
            : rect.left >= cw + gap + 12
              ? rect.left - cw - gap
              : null;
      if (!centered) {
        centered = true;
        if (
          rect.bottom > h - 18 ||
          rect.top < 8 ||
          (side === null &&
            rect.bottom + ch + gap > h - 12 &&
            rect.top - ch - gap < 12)
        ) {
          target?.scrollIntoView({
            block: side === null ? "start" : "center",
            behavior: "instant",
          });
          schedule();
          return;
        }
      }
      const below = rect.bottom + gap;
      const above = rect.top - gap - ch;
      const x = side ?? rect.left + (rect.width - cw) / 2;
      const y =
        side !== null
          ? rect.top + (rect.height - ch) / 2
          : below + ch <= h - 12 || rect.top < h - rect.bottom
            ? below
            : above;
      card.style.left = clamp(x, 10, w - cw - 10) + "px";
      card.style.top = clamp(y, 10, h - ch - 10) + "px";
      frame.hidden = false;
      Object.assign(frame.style, {
        top: rect.top - 5 + "px",
        left: rect.left - 5 + "px",
        width: rect.width + 10 + "px",
        height: rect.height + 10 + "px",
      });
    }
    function schedule() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(position);
    }
    const sizes = new ResizeObserver(schedule);
    sizes.observe(card);
    function locate() {
      const node =
        document.querySelectorAll<HTMLElement>(step.target)[
          step.view === "templates" ? exercise : 0
        ] ?? null;
      if (node === target) return;
      if (target) sizes.unobserve(target);
      target = node;
      if (target) sizes.observe(target);
      schedule();
    }
    const changes = new MutationObserver(locate);
    changes.observe(document.getElementById("top")!, {
      childList: true,
      subtree: true,
    });
    locate();
    position();
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        if (card.querySelector(".tour-map")) {
          showMap(false);
          mapButton.current?.focus();
        } else close(false);
      }
    }
    function interact(e: Event) {
      const el = e.target as Element;
      if (el.closest(".tour-card")) return;
      stop();
      if (
        el.closest(
          ".chat-actions,.chat-starters,.talk-space textarea,.studio-text,.page-title",
        )
      )
        close(false);
      else if (step.action) {
        const control = el.closest<HTMLElement>(step.action);
        if (!control) return;
        cancelAnimationFrame(feedbackFrame);
        feedbackFrame = requestAnimationFrame(() => {
          mark(response(step.view, control, t));
          if (step.view === "dashboard")
            setMascot(
              control.getAttribute("aria-pressed") === "true"
                ? Number(control.dataset.mood)
                : undefined,
            );
        });
      }
    }
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    document.addEventListener("animationend", schedule, true);
    document.addEventListener("keydown", key);
    document.addEventListener("click", interact, true);
    document.addEventListener("input", interact, true);
    return () => {
      cancelAnimationFrame(feedbackFrame);
      changes.disconnect();
      sizes.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("animationend", schedule, true);
      document.removeEventListener("keydown", key);
      document.removeEventListener("click", interact, true);
      document.removeEventListener("input", interact, true);
    };
  }, [current, close, lang, exercise]);
  useLayoutEffect(() => {
    if (!playing || !next || map) return;
    const timer = setTimeout(() => {
      if (document.hidden || document.querySelector("dialog[open]")) stop();
      else forward.current?.click();
    }, 9000);
    const pause = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playing, current, map]);

  if (!step) return null;
  return (
    <>
      <div
        className="tour-ring"
        ref={ring}
        data-done={!!feedback}
        aria-hidden="true"
        hidden
      />
      <aside
        className="tour-card"
        data-stop={step.view}
        data-map={map}
        data-playing={playing}
        tabIndex={-1}
        ref={panel}
        dir={lang === "ar" ? "rtl" : "ltr"}
        aria-labelledby="tour-title"
      >
        <div className="tour-head">
          <span className="tour-friend" key={step.view + feedback}>
            <Friend i={mascot ?? step.friend} />
            {feedback && <Check size={17} aria-hidden="true" />}
          </span>
          <div>
            <small>
              {t(
                `جولة · ${index + 1} من ${pages.length}`,
                `Tour · ${index + 1} of ${pages.length}`,
              )}
            </small>
            <h2 id="tour-title">{step.title}</h2>
          </div>
          <button
            className="tour-picker"
            ref={mapButton}
            aria-expanded={map}
            aria-label={t("محطات الجولة", "Tour stops")}
            title={t("محطات الجولة", "Tour stops")}
            onClick={() => {
              stop();
              showMap(!map);
            }}
          >
            <Map size={18} />
          </button>
          <button
            aria-label={t("إنهاء الجولة", "End tour")}
            onClick={() => close(false)}
          >
            <X size={18} />
          </button>
        </div>
        {map ? (
          <div className="tour-map">
            {pages.map((page, i) =>
              i === index ? (
                <button
                  key={page.view}
                  aria-current="step"
                  onClick={() => {
                    showMap(false);
                    mapButton.current?.focus();
                  }}
                >
                  <span>{i + 1}</span>
                  {page.title}
                  <Check size={16} />
                </button>
              ) : (
                <a key={page.view} {...destination(page.view)}>
                  <span>{i + 1}</span>
                  {page.title}
                </a>
              ),
            )}
          </div>
        ) : (
          <>
            <p aria-live="polite">{feedback || step.hint}</p>
            {step.view === "navigation" && <MenuGuide />}
            {step.view === "templates" && (
              <button
                className="tour-shuffle"
                onClick={() => {
                  stop();
                  const count = document.querySelectorAll(".exercise").length;
                  if (count) pick((exercise + 1) % count);
                }}
              >
                <Shuffle size={15} />
                {t("جرّب قالبًا آخر", "Show another template")}
              </button>
            )}
            <div className="tour-buttons">
              {previous ? (
                <a className="tour-back" {...destination(previous.view)}>
                  <Back size={16} />
                  {t("رجوع", "Back")}
                </a>
              ) : (
                <button onClick={() => close(false)}>{t("تخطّ", "Skip")}</button>
              )}
              {next && (
                <button
                  className="tour-play"
                  title={
                    playing
                      ? t("إيقاف مؤقت", "Pause tour")
                      : t("تشغيل الجولة", "Play tour")
                  }
                  aria-label={
                    playing
                      ? t("إيقاف مؤقت", "Pause tour")
                      : t("تشغيل الجولة", "Play tour")
                  }
                  onClick={() => play(!playing)}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}{" "}
                  {playing ? t("إيقاف", "Pause") : t("تلقائي", "Play")}
                </button>
              )}
              {next ? (
                <a
                  ref={forward}
                  className="tour-next"
                  {...destination(next.view)}
                >
                  {next.view === "write"
                    ? t("يومياتي", "My journal")
                    : next.title}
                  <Arrow size={17} />
                </a>
              ) : (
                <button
                  className="tour-next"
                  onClick={() => {
                    close(false);
                    document
                      .querySelector<HTMLElement>(".studio-text")
                      ?.focus();
                  }}
                >
                  <PencilLine size={16} />
                  {t("ابدأ الكتابة", "Start writing")}
                </button>
              )}
            </div>
            <div className="tour-track" aria-hidden="true" key={step.view}>
              {pages.map((page, i) => (
                <i
                  key={page.view}
                  data-filled={i <= index}
                  data-now={i === index}
                />
              ))}
            </div>
          </>
        )}
      </aside>
    </>
  );
}
