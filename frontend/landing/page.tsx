import { BurgerIcon, DrawerLink } from "./MobileMenu";
import { LanguagePill } from "./LanguagePill";
import "./studio/studio.css";
import { createRoot } from "react-dom/client";
import { useState, useEffect, useLayoutEffect, useRef } from "react";
import {
  ArrowRight,
  ChevronDown,
  BookOpen,
  Sprout,
  CircleHelp,
  Volume2,
  Square,
  Globe2,
  Menu,
  X,
  Feather,
  LockKeyhole,
  ChartNoAxesColumn,
  Sparkles,
  Quote,
  ArrowUp,
} from "lucide-react";
import { writingPrompts, Practice, Week, GettingStarted } from "./Guide";
import { Cover } from "./Cover";
import { ThemePicker } from "./ThemePicker";
import "@fontsource-variable/figtree";
import "@fontsource-variable/inter";
import "./tokens.css";
import "./colors.css";
import "./page.css";
import "./guide.css";
import { Insight, Privacy, Review, Moods, FaqEntry } from "./Previews";
import "./landing.css";
import { Licenses } from "./Licenses";
import { Information } from "./Information";
import { Workspace } from "./Workspace";

import susSound from "./sus.mp3";
import twig from "./false-olive.jpg";
import journalCat from "./journal-cat.webp";
import foundCat from "./found-cat.webp";
import { Play, PlayNav } from "./Play";
const playful = new URLSearchParams(location.search).get("concept") === "play";
const catRoute =
  location.pathname === "/admin" || location.pathname === "/admin/";
function usePageLanguage(fixedLayout: boolean) {
  const [english, switchLanguage] = useState(() => {
    try {
      return localStorage.getItem("psychoai.lang") === "en";
    } catch {
      return false;
    }
  });
  const t = (ar: string, en: string) => (english ? en : ar);
  const lang = english ? "en" : "ar";
  const textDir = english ? "ltr" : "rtl";
  useLayoutEffect(() => {
    const root = document.documentElement;
    const changed = root.lang !== lang;
    root.lang = lang;
    root.dir = fixedLayout ? "ltr" : textDir;
    if (
      fixedLayout &&
      changed &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      // Fade the translated copy without remounting the draft, chart or mood controls.
      document
        .querySelectorAll(
          "#top :is(h1,h2,h3,p,small,label,.friends span,.play-nav a,.play-actions a,.prompt span,blockquote,.question button)",
        )
        .forEach((el) => {
          if (!el.getClientRects().length) return;
          el.animate([{ opacity: 0.45 }, { opacity: 1 }], {
            duration: 190,
            easing: "ease-out",
          });
        });
    }
    document.title = catRoute
      ? "404 · PsychoAI"
      : english
        ? "PsychoAI — Your journal"
        : "PsychoAI — يومياتي";
    try {
      localStorage.setItem("psychoai.lang", lang);
    } catch {}
  }, [lang, english, textDir, fixedLayout]);

  return { english, switchLanguage, lang, textDir, t } as const;
}
function CatNotFound() {
  const { english, switchLanguage, lang, textDir, t } = usePageLanguage(true);
  const home = "/?concept=play";
  const sound = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  // Browsers can deny audible autoplay until the first user gesture.
  useEffect(() => {
    const audio = sound.current!;
    const retry = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest(".cat-portrait button, a")
      )
        return;
      void audio.play().catch(() => setPlaying(false));
    };
    const clearRetry = () => document.removeEventListener("click", retry);
    audio.addEventListener("play", clearRetry);
    void audio.play().catch((error) => {
      if (
        error.name === "NotAllowedError" &&
        audio.isConnected &&
        audio.paused
      ) {
        document.addEventListener("click", retry);
      }
    });
    return () => {
      clearRetry();
      audio.removeEventListener("play", clearRetry);
    };
  }, []);
  function toggleSound() {
    const audio = sound.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      audio.currentTime = 0;
    } else {
      void audio.play().catch(() => setPlaying(false));
    }
  }
  return (
    <div id="top" className="play cat-page">
      <header>
        <a className="play-brand" href={home}>
          <img src="/static/identity/symbol-ink.svg" alt="" />
          PsychoAI
        </a>
        <div className="actions">
          <LanguagePill english={english} setLanguage={switchLanguage} />
          <ThemePicker lang={lang} onOpen={() => {}} />
        </div>
      </header>
      <main dir={textDir}>
        <audio
          ref={sound}
          src={susSound}
          preload="auto"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
        <div className="cat-code" dir="ltr">
          <span aria-hidden="true">4</span>
          <div className="cat-portrait">
            <img src={foundCat} width="474" height="601" alt="" />
            <button
              type="button"
              aria-label={
                playing
                  ? t("إيقاف الصوت", "Stop sound")
                  : t("تشغيل صوت سَس", "Play sus sound")
              }
              onClick={toggleSound}
            >
              {playing ? (
                <Square size={15} fill="currentColor" />
              ) : (
                <Volume2 size={21} />
              )}
            </button>
          </div>
          <span aria-hidden="true">4</span>
        </div>
        <h1>{t("مبروك، وجدت قطًّا!", "Congratulations, you’ve found a cat!")}</h1>
        <p>{t("خطأ ٤٠٤ · الصفحة غير موجودة", "404 · Page not found")}</p>
        <a className="start" href={home}>
          {t("العودة للرئيسية", "Back home")}
        </a>
      </main>
    </div>
  );
}
const nextPaint = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

async function waitForLanding(root: HTMLElement) {
  const loaded =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          window.addEventListener("load", () => resolve(), { once: true });
        });

  // SVG photo references and CSS artwork aren't included in document.images.
  const artwork = [twig, journalCat];
  if (document.documentElement.dataset.theme === "dark") {
    artwork.push("/static/identity/logo-dark.svg");
  }
  const images = Array.from(root.querySelectorAll("img"));
  for (const src of artwork) {
    const image = new Image();
    image.src = src;
    images.push(image);
  }
  await Promise.all([
    loaded,
    ...images.map((image) => {
      image.loading = "eager";
      return image.decode();
    }),
  ]);
  await nextPaint();
  await document.fonts.ready;
  // Both load events and fonts.ready can resolve after a failed request.
  if (
    Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
    ).some((link) => !link.sheet) ||
    Array.from(document.fonts).some((face) => face.status === "error")
  ) {
    throw new Error("Landing styles or fonts failed to load");
  }
  await nextPaint();
}

function finishIntro() {
  const intro = document.getElementById("journal-intro");
  if (!intro) return;
  const root = document.getElementById("root")!;
  root.inert = true;
  let cancelled = false;
  const release = () => {
    if (cancelled || !intro.isConnected) return;
    root.inert = false;
    try {
      sessionStorage.setItem("psychoai.visited", "1");
    } catch {}
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (intro.classList.contains("returning") &&
        Number.parseFloat(getComputedStyle(intro).opacity) < 0.5)
    ) {
      intro.remove();
      return;
    }
    intro.classList.add("leaving");
    window.setTimeout(() => intro.remove(), 350);
  };
  // Run the first page turn alongside loading, never as a readiness signal.
  const turn = intro.querySelector(".page:last-child")?.getAnimations()[0];
  const remaining =
    turn && !intro.classList.contains("returning")
      ? Math.max(0, 1150 - Number(turn.currentTime))
      : 0;
  const minimum = new Promise((resolve) =>
    window.setTimeout(resolve, remaining),
  );
  Promise.all([waitForLanding(root), minimum]).then(release, (error) => {
    if (cancelled) return;
    console.error("Unable to prepare the landing page", error);
    intro.dispatchEvent(new Event("loadfailed"));
  });
  return () => {
    cancelled = true;
    root.inert = false;
  };
}

function Landing() {
  useEffect(finishIntro, []);
  const [mood, setMood] = useState<number | null>(null);
  const [prompt, setPrompt] = useState(0);
  function chooseMood(index: number) {
    const next = mood === index ? null : index;
    setMood(next);
    setPrompt(next === null ? 0 : [4, 1, 3, 2, 0][next]);
  }
  const { english, switchLanguage, lang, textDir, t } =
    usePageLanguage(playful);
  const [menu, showMenu] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu || !playful) return;
    const desktop = matchMedia("(min-width: 1151px)");
    const dismiss = () => showMenu(false);
    const outside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) dismiss();
    };
    desktop.addEventListener("change", dismiss);
    document.addEventListener("pointerdown", outside);
    return () => {
      desktop.removeEventListener("change", dismiss);
      document.removeEventListener("pointerdown", outside);
    };
  }, [menu]);
  const [page, go] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = track.current!;
    const scene = panel.current!;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      header.current?.classList.toggle("scrolled", window.scrollY > 4);
      const travel = el.offsetHeight - scene.offsetHeight;
      if (travel <= 0) return;
      const position = Math.max(
        0,
        Math.min(
          2,
          (2 *
            ((header.current?.getBoundingClientRect().bottom ?? 0) -
              el.getBoundingClientRect().top)) /
            travel,
        ),
      );
      el.style.setProperty("--progress", String(position / 2));
      for (let i = 0; i < 2; i++) {
        const phase = Math.max(0, Math.min(1, (position - i - 0.12) / 0.76));
        el.style.setProperty("--fold" + i, String(phase));
      }
      go(Math.floor(position + 0.55));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      // Never trap a tall journal in a viewport too short to read it.
      el.classList.toggle(
        "pinned",
        !media.matches &&
          scene.offsetHeight +
            (header.current?.getBoundingClientRect().bottom ?? 0) <=
            window.innerHeight + 1,
      );
      schedule();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    media.addEventListener("change", measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      media.removeEventListener("change", measure);
    };
  }, []);
  useEffect(() => {
    // The initial fragment can resolve before React mounts and the scroll track expands.
    const hash = window.location.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      await document.fonts.ready;
      if (!cancelled && window.location.hash === hash) {
        target.scrollIntoView({ behavior: "instant" });
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, []);
  const selectPage = (index: number) => {
    const el = track.current!;
    const travel = el.offsetHeight - panel.current!.offsetHeight;
    if (travel <= 0) {
      go(index);
      return;
    }
    window.scrollBy({
      top:
        el.getBoundingClientRect().top -
        (header.current?.getBoundingClientRect().bottom ?? 0) +
        (travel * index) / 2,
      behavior: "smooth",
    });
  };
  // Reserve the taller translation at the current width, including after zoom.
  // Only the active translation is readable or selectable.
  const copy = playful
    ? (ar: string, en: string) => (
        <span className="paired-copy" data-alternate={english ? ar : en}>
          <span>{t(ar, en)}</span>
        </span>
      )
    : t;
  const prompts = writingPrompts(t, playful);
  function setLanguage(next: boolean) {
    switchLanguage(next);
    showMenu(false);
  }
  const how = t("كيف يعمل؟", "How it works"),
    faq = t("أسئلة شائعة", "FAQ"),
    privacy = t("الخصوصية", "Privacy");
  const login = (
    <a href="/login" className="login" dir={textDir}>
      {t("تسجيل الدخول", "Sign in")}
    </a>
  );
  const links = [
    {
      href: "#practice",
      label: t("جرّب الكتابة", "Try writing"),
      icon: Feather,
    },
    { href: "#sample", label: how, icon: BookOpen },
    { href: "#begin", label: t("خطوات البدء", "Get started"), icon: Sprout },
    { href: "#data", label: privacy, icon: LockKeyhole },
    { href: "#faq", label: faq, icon: CircleHelp },
  ];
  const nav = links.map(({ href, label }) => (
    <a key={href} href={href} dir={textDir}>
      {label}
    </a>
  ));
  const start = (
    <a href="/register" className="start">
      <Feather size={20} strokeWidth={1.6} />
      {t("إنشاء حساب", "Create account")}
    </a>
  );
  const pages = [
    [
      copy("اكتب", "Write"),
      copy(
        "دوّن لحظة من يومك. أضف كيف نمت، ومستوى طاقتك وشهيتك، وأي أعراض لاحظتها.",
        "Write about a moment from your day. Add how you slept, your energy, appetite and any physical symptoms.",
      ),
      copy(
        "ظللت أفكّر في اجتماع الغد طوال الطريق. وحين مشيت قليلًا مع صديقي، هدأتُ ونسيت أن أنظر إلى هاتفي.",
        "I kept thinking about tomorrow’s meeting all the way home. Then I walked with a friend and felt so at ease that I forgot to check my phone.",
      ),
      copy(
        "النوم ٦ ساعات • الطاقة متوسّطة • الشهية عادية",
        "6 hours of sleep · Medium energy · Normal appetite",
      ),
    ],
    [
      copy(playful ? "تأمّل" : "ثِق", "Reflect"),
      copy(
        "يقرأ Gemini ما كتبته ويقترح خطوات صغيرة بناءً على كلماتك. اختر منها ما يلائمك.",
        "Gemini reads your entry and suggests small steps based on your words. Choose what feels useful.",
      ),
      copy(
        "يبدو أن المشي بصحبة صديق أعطاك استراحة من التفكير في الاجتماع. ما رأيك أن تخصّص عشر دقائق للمشي غدًا؟",
        "A walk with a friend seems to have given you a break from thinking about the meeting. Could you set aside ten minutes for a walk tomorrow?",
      ),
      copy("من كلماتك «اجتماع الغد»", "From your entry “tomorrow’s meeting”"),
    ],
    [
      copy("راجِع", "Review"),
      copy(
        "ارجع إلى أي يوم، وقارن المؤشرات في سجلك عبر الوقت. يمكنك تنزيل نسخة من السجل بصيغة CSV.",
        "Return to any entry and compare estimates over time. You can also download your history as a CSV.",
      ),
      copy(
        "كيف تغيّر التوتّر بعد الاجتماع؟",
        "How did stress change after the meeting?",
      ),
      copy(
        "تقديرات من ١٠ للتأمّل الشخصي",
        "Estimates out of 10 for personal reflection",
      ),
    ],
  ];
  const questions = [
    [
      copy(
        "هل يمكنني الكتابة من دون مفتاح؟",
        "Can I write without a Gemini key?",
      ),
      copy(
        "نعم. يمنحك وضع الضيف ١٠ استخدامات يوميًا على شبكتك، وتبقى يومياتك في المتصفح.",
        "Yes. Guest mode includes 10 daily AI uses shared across your network. Writing stays available after that.",
      ),
    ],
    [
      copy("ما الذي يتضمّنه التحليل؟", "What does a reflection include?"),
      copy(
        "يعرض التطبيق عبارات من تدوينتك، وتقديرات للقلق والتوتر والاكتئاب، واقتراحات قصيرة يمكنك اختيار ما يلائمك منها.",
        "You’ll see phrases from your entry, estimates for anxiety, stress and depression, and suggested actions. You can check off the ones you try.",
      ),
    ],
    [
      copy("هل يمكنني استخدام صوتي؟", "Can I dictate an entry?"),
      copy(
        "يظهر زر الإملاء في صفحة التدوين إذا كان متصفحك يدعم التعرّف على الكلام. راجع النصّ وعدّله قبل المتابعة.",
        "If your browser supports speech recognition, the journal editor shows a Dictate button. You can edit the transcript before continuing.",
      ),
    ],
    [
      copy("كيف أحصل على نسخة من يومياتي؟", "Can I take my entries with me?"),
      copy(
        "اختر تنزيل CSV من صفحة يومياتي للحصول على التواريخ والنصوص والمؤشرات والنصائح. احتفظ بالملف في مكان خاص.",
        "Choose Download CSV in History for dates, entries, estimates and advice. Keep the file somewhere private.",
      ),
    ],
    [
      copy("هل تُعدّ النتائج تشخيصًا؟", "Are the results a diagnosis?"),
      copy(
        "لا. مؤشرات القلق والتوتر والاكتئاب تقديرات يولّدها الذكاء الاصطناعي وقد يخطئ فيها. لا تغني عن استشارة مختص.",
        "No. Anxiety, stress and depression scores are AI estimates and may be inaccurate. They cannot replace professional care.",
      ),
    ],
    [
      copy("ما لغة يومياتي؟", "Which languages are supported?"),
      copy(
        "يدعم التطبيق العربية والإنجليزية ويتبع الرد لغة تدوينتك.",
        "The app supports English and Arabic. Reflections follow the language of your entry.",
      ),
    ],
  ];
  return (
    <div
      id="top"
      className={playful ? "play" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu) {
          showMenu(false);
          menuButton.current?.focus();
        }
      }}
    >
      <header
        ref={header}
        onBlur={(event) => {
          if (
            event.relatedTarget &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            showMenu(false);
        }}
      >
        {playful ? (
          <a
            href="#top"
            className="play-brand"
            dir="ltr"
            onClick={() => showMenu(false)}
          >
            <img src="/static/identity/symbol-ink.svg" alt="" />
            PsychoAI
          </a>
        ) : (
          <a href="#top">
            <img
              className="logo"
              src="/static/identity/logo-ink.svg"
              alt="PsychoAI"
            />
          </a>
        )}
        {playful ? <PlayNav>{nav}</PlayNav> : <nav>{nav}</nav>}
        <div className="actions">
          {playful ? (
            <LanguagePill english={english} setLanguage={setLanguage} />
          ) : (
            <button
              className="language"
              lang={lang}
              aria-label={t(
                "العربية، التبديل إلى الإنجليزية",
                "English, switch to Arabic",
              )}
              onClick={() => setLanguage(!english)}
            >
              <Globe2 size={17} />
              <span dir="ltr">
                <span lang="en" aria-current={english}>
                  EN
                </span>
                {" / "}
                <span lang="ar" aria-current={!english}>
                  عربي
                </span>
              </span>
            </button>
          )}
          <ThemePicker
            lang={english ? "en" : "ar"}
            onOpen={() => showMenu(false)}
          />
          {login}
          <button
            className="menu"
            ref={menuButton}
            aria-label={
              menu ? t("إغلاق القائمة", "Close menu") : t("القائمة", "Menu")
            }
            aria-controls={menu ? "mobile-nav" : undefined}
            aria-expanded={menu}
            onClick={() => showMenu(!menu)}
          >
            {playful ? <BurgerIcon /> : menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu && (
          <nav
            id="mobile-nav"
            aria-label={t("القائمة", "Menu")}
            className="drawer"
            onClick={() => showMenu(false)}
          >
            {playful
              ? links.map((link) => (
                  <DrawerLink key={link.href} {...link} dir={textDir} />
                ))
              : nav}
            {login}
          </nav>
        )}
      </header>
      <main>
        {playful ? (
          <Play
            english={english}
            prompt={prompts[prompt][0]}
            t={t}
            selected={mood}
            choose={chooseMood}
          />
        ) : (
          <section className="hero">
            <div className="opening">
              <div className="gemini-badge">
                <Sparkles size={16} />
                {t(
                  "يومياتك الذكية المدعومة بـ Gemini",
                  "Your journal, powered by Gemini",
                )}
              </div>
              <h1>
                {t("ماذا بقي في بالك", "What stayed with")}
                <br />
                <span className="inkline" key={lang}>
                  {t("من اليوم؟", "you today?")}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 300 24"
                    preserveAspectRatio="none"
                  >
                    <path
                      pathLength="1"
                      d="M4 18Q132 -2 296 12Q233 12 156 20"
                    />
                  </svg>
                </span>
              </h1>
              <p>
                {t(
                  "اكتب بحرية واحفظ يومياتك في المتصفح. للضيف ١٠ استخدامات مجانية يوميًا أو يمكنك استخدام مفتاح Gemini الخاص بك.",
                  "Write freely in your browser. Get 10 free AI uses a day as a guest, or use your own Gemini key.",
                )}
              </p>
              <div className="buttons">
                <a className="start" href="/register">
                  <Feather size={18} />
                  {t("أنشئ حساب مجاناً", "Create a free account")}
                </a>
                <a className="try" href={document.documentElement.dataset.service === "flask" ? "/guest" : "/dashboard"}>
                  {t("الدخول كضيف", "Continue as guest")}
                </a>
                <a className="try" href="#practice">
                  {t("جرّب الكتابة", "Try writing")}
                  <ChevronDown size={17} />
                </a>
              </div>
              <ul className="trust">
                <li>
                  <LockKeyhole />
                  {t("مسوّدة محلية", "Local draft")}
                </li>
                <li>
                  <ChartNoAxesColumn />
                  {t("تتبّع المشاعر", "Mood tracking")}
                </li>
                <li>
                  <Sparkles />
                  {t("تحليل عند الطلب", "On-demand insights")}
                </li>
              </ul>
            </div>
            <div className="hero-visual">
              <Cover english={english} />
              <Insight t={t} />
            </div>
          </section>
        )}
        <Practice
          inputDir={playful ? textDir : undefined}
          copy={copy}
          t={t}
          index={prompt}
          questions={prompts}
          select={(i) => {
            setMood(null);
            setPrompt(i);
          }}
        />
        <div className="journal-track" ref={track}>
          <section id="sample" ref={panel}>
            <div className="tour" dir={textDir}>
              <h2>{copy("من صفحة يومياتك", "Inside your journal")}</h2>
              <div
                className="tabs"
                role="group"
                aria-label={t("خطوات التدوين", "Journal steps")}
              >
                {pages.map(([name], i) => {
                  const Icon = [Feather, Sparkles, ChartNoAxesColumn][i];
                  return (
                    <button
                      key={i}
                      onClick={() => selectPage(i)}
                      aria-pressed={i === page}
                    >
                      {playful && <Icon size={17} aria-hidden="true" />}
                      {name}
                    </button>
                  );
                })}
              </div>
              <div className="descriptions">
                {pages.map((entry, i) => (
                  <p key={i} aria-hidden={i !== page}>
                    {entry[1]}
                  </p>
                ))}
              </div>
              {page === pages.length - 1 ? (
                <a className="next" href="#week">
                  {t("استكشف الأسبوع", "Explore the week")}
                  <ChevronDown size={20} />
                </a>
              ) : (
                <button className="next" onClick={() => selectPage(page + 1)}>
                  {pages[page + 1][0]}
                  <ArrowRight size={20} />
                </button>
              )}
            </div>
            <div className="book">
              {pages.map((entry, index) => (
                <article
                  dir={textDir}
                  className={["entry", "reflection", "review"][index]}
                  key={index}
                  aria-hidden={page !== index}
                >
                  <small>{t("مثال توضيحي", "Illustrative example")}</small>
                  {index === 1 && <Quote size={32} className="quote-mark" />}
                  <blockquote>{entry[2]}</blockquote>
                  {index === 1 && <Moods t={t} reflect />}
                  {index === 2 && <Review t={t} />}
                  <small>{entry[3]}</small>
                </article>
              ))}
            </div>
          </section>
        </div>
        <Week copy={copy} t={t} />
        <Privacy playful={playful} copy={copy} t={t} />
        <GettingStarted playful={playful} copy={copy} t={t} />
        <section id="faq">
          <h2 dir={textDir}>{faq}</h2>
          <div dir={textDir}>
            {questions.map(([q, a], i) => (
              <FaqEntry key={i} question={q} answer={a} index={i} />
            ))}
          </div>
        </section>
      </main>
      <section className="invitation" dir={textDir}>
        <img
          src="/static/identity/symbol-lavender.svg"
          alt=""
          width="62"
          height="62"
        />
        <h2>
          {copy("أيّ لحظة ستكتب عنها؟", "Which moment will you write about?")}
        </h2>
        <a href="#practice">
          {t("عُد إلى مسوّدتك", "Back to the practice page")}
          <ArrowUp size={19} />
        </a>
      </section>
      <footer>
        <img
          className="logo"
          src="/static/identity/logo-ink.svg"
          alt="PsychoAI"
        />
        <a href="/help" dir={textDir}>{t("المساعدة","Help")}</a>
        <a href="/privacy" dir={textDir}>
          {privacy}
        </a>
        <a href="/licenses" dir={textDir}>{t("التراخيص", "Licenses")}</a>
        {start}
        <a href="#top" aria-label={t("أعلى الصفحة", "Back to top")}>
          <ArrowUp />
        </a>
      </footer>
    </div>
  );
}
const payload = document.getElementById("view-data");
const data = payload && JSON.parse(payload.textContent!);
function InformationPage() {
  const { english, switchLanguage, lang, textDir, t } = usePageLanguage(true);
  const privacy = data.view === "privacy";
  const title = privacy ? t("الخصوصية","Privacy") : data.view === "help" ? t("مركز المساعدة","Help center") : t("التراخيص والمساهمون", "Licenses & credits");
  useLayoutEffect(() => { document.title = title + " · PsychoAI"; }, [title]);
  return (
    <div id="top" className="play licenses-page">
      <header>
        <a className="play-brand" href="/">
          <img src="/static/identity/symbol-ink.svg" alt="" />
          PsychoAI
        </a>
        <div className="actions">
          <LanguagePill english={english} setLanguage={switchLanguage} />
          <ThemePicker lang={lang} onOpen={() => {}} />
        </div>
      </header>
      {data.view === "licenses" ?
        <Licenses {...data.props} title={title} dir={textDir} t={t} /> :
        <Information title={title} dir={textDir} t={t} privacy={privacy} />}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  catRoute ? (
    <CatNotFound />
  ) : ["licenses","help","privacy"].includes(data?.view) ? (
    <InformationPage />
  ) : data ? (
    <Workspace data={data} />
  ) : (
    <Landing />
  ),
);
