import { forgetTabAccess, workspace } from "./accountScope";
import { WorkspaceTour } from "./WorkspaceTour";
import { connected, personalKey, savePersonalKey } from "./localAI";
import { useDailyWriting } from "./useDailyWriting";
import { SoundButton, SoundProvider } from "./NatureSounds";

import { JournalLinks, AccountMenu } from "./DeskDetails";
import { lazy, Suspense, useState, useEffect, useRef } from "react";
import {
  Globe2,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  Users,
  Trash2,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";
import { ThemePicker, useThemeChoice } from "./ThemePicker";
import { Context, Data, usePage, Token } from "./model";
import { Diary, History } from "./Journal";
import cover from "./journal.webp";
import "./workspace.css";
import "./section-reveal.css";
import { LanguagePill } from "./LanguagePill";
import { Friend } from "./Play";
import { DeskArt, PasswordHelp } from "./Account";
import "./auth.css";
import { Atmosphere } from "./studio/Atmosphere";
import { Dashboard } from "./Dashboard";

import type { StudioHandle } from "./studio/Studio";
import { usePreferences } from "./preferences";
const JournalOverview = lazy(() => import("./JournalOverview"));
const Archive = lazy(() => import("./Archive"));
const Preferences = lazy(() => import("./Preferences"));
const NewEntry = lazy(() => import("./NewEntry"));
const Studio = lazy(() => import("./studio/Studio"));

function workspaceTarget(path: string) {
  switch (path) {
    case "/n/chat":
    case "/write":
      return "write";
    case "/insights":
    case "/reports":
    case "/memories":
    case "/templates":
    case "/calendar":
      return path.slice(1);
    case "/history":
      return "archive";
    case "/p/chat":
      return "reader";
    case "/settings":
      return "settings";
    case "/new-entry":
      return "new-entry";
    case "/guest":
    case "/dashboard":
      return "dashboard";
  }
}

export function Workspace({ data: initial }: { data: Data }) {
  const studio = useRef<StudioHandle>(null);
  const [{ view, from }, navigate] = useState({ view: initial.view, from: "" });
  function setView(next: string) {
    navigate((current) =>
      current.view === next ? current : { view: next, from: current.view },
    );
  }
  const settings = view === "settings" && !!initial.props.staticPreview;
  const [homeStop, setHomeStop] = useState("navigation");
  const [tour, setTour] = useState(
    () =>
      !!initial.props.staticPreview &&
      initial.view === "dashboard" &&
      new URLSearchParams(location.search).get("tour") === "1",
  );
  useEffect(() => {
    if (!tour) return;
    const url = new URL(location.href);
    if (url.searchParams.has("tour")) {
      url.searchParams.delete("tour");
      history.replaceState(history.state, "", url);
    }
  }, [tour]);
  const theme = useThemeChoice();
  const [prefs, change] = usePreferences();
  const [section, setSection] = useState(location.search);
  const data = {
    ...initial,
    view,
    name:
      (initial.props.staticPreview && !initial.props.account && prefs.name) ||
      initial.name,
  };
  const chatting = view === "new-entry";
  const overview = [
    "insights",
    "calendar",
    "reports",
    "memories",
    "templates",
  ].includes(view);
  const archive = view === "archive" || view === "reader";
  const journal =
    overview ||
    archive ||
    chatting ||
    settings ||
    view === "dashboard" ||
    view === "write";
  const preview = journal && initial.props.staticPreview;
  const { wroteToday, streak } = useDailyWriting(!!preview);

  useEffect(() => {
    if (!preview) return;
    function restore() {
      if (studio.current?.hasPending()) {
        history.pushState(null, "", "/write");
        return;
      }
      setSection(location.search);
      const path = location.pathname.replace(/(?:\.html)?\/?$/, "");
      setView(workspaceTarget(path) ?? "dashboard");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [preview]);
  const [en, setEn] = useState(() => {
    try {
      return localStorage.getItem("psychoai.lang") === "en";
    } catch {
      return false;
    }
  });
  const lang = en ? "en" : "ar";
  const t = (ar: string, english: string) => (en ? english : ar);
  const [open, setOpen] = useState(false);

  const logout = useRef<HTMLFormElement>(null);
  function signOut(event: React.MouseEvent) {
    event.preventDefault();
    if (!connected) {
      location.assign("/login");
      return;
    }
    forgetTabAccess();
    logout.current?.submit();
  }
  useEffect(() => {
    if (!connected || !workspace) return;
    async function check() {
      try {
        const res = await fetch("/account/session", { cache: "no-store" });
        if (res.ok && (await res.json()).workspace !== workspace) {
          forgetTabAccess();
          location.replace("/login");
        }
      } catch {
        /* An offline tab can still use its local journal. */
      }
    }
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  const demoDialog = useRef<HTMLDialogElement>(null);

  const admin = view.startsWith("admin_");
  const auth = ["register", "login", "admin_login", "test"].includes(view);
  const playfulAuth = view === "register" || view === "login";
  const playful = playfulAuth || journal;
  const publicPage = auth || view === "404";
  const links = admin
    ? [
        ["/admin-dashboard", t("نظرة عامة", "Overview")],
        ["/admin-users", t("المستخدمون", "Users")],
      ]
    : [
        ["/dashboard", t("الرئيسية", "Home")],
        ["/n/chat", t("فضفضة", "Talk it through")],
        ["/history", t("يومياتي", "History")],
        ["/settings", t("الإعدادات", "Settings")],
      ];
  const items = (
    <>
      {links.map(([url, label]) => (
        <a
          key={url}
          href={url}
          aria-current={location.pathname === url ? "page" : undefined}
        >
          {label}
        </a>
      ))}
      <a href={admin ? "/admin-logout" : "/logout"}>
        <LogOut size={17} />
        {t("خروج", "Sign out")}
      </a>
    </>
  );
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = en ? "ltr" : "rtl";
    document.title = overview
      ? (view === "reports"
          ? t("التقارير", "Reports")
          : view === "memories"
            ? t("الذكريات", "Memories")
            : view === "templates"
              ? t("قوالب الكتابة", "Writing templates")
              : view === "calendar"
                ? t("تقويم اليوميات", "Journal calendar")
                : t("إحصاءات اليوميات", "Insights")) + " · PsychoAI"
      : archive
        ? (view === "reader"
            ? t("قراءة التدوينة", "Read entry")
            : t("سجل التدوينات", "Journal history")) + " · PsychoAI"
        : chatting
          ? t("فضفضة", "Talk it through") + " · PsychoAI"
          : settings
            ? t("الإعدادات", "Settings") + " · PsychoAI"
            : view === "write"
              ? t("يومياتي", "My journal") + " · PsychoAI"
              : (document
                  .querySelector(".workspace h1")
                  ?.textContent?.split(/[،,]/)[0] || "") + " · PsychoAI";
    try {
      localStorage.setItem("psychoai.lang", lang);
    } catch {}
  }, [lang, view]);
  return (
    <Context.Provider
      value={{
        data,
        startTour: () => {
          if (preview) {
            setHomeStop("navigation");
            setTour(true);
          } else location.assign("/guest?tour=1");
        },
        t,
        lang,
        streak,
        showFlame: wroteToday && prefs.flameFrame,
      }}
    >
      <div
        id={playful ? "top" : undefined}
        data-arrival={
          preview &&
          ["dashboard", "new-entry", "write"].includes(from) &&
          !settings
            ? from + "-to-" + view
            : undefined
        }
        onClickCapture={
          preview
            ? (event) => {
                const link = (event.target as Element).closest("a");
                if (
                  !link ||
                  link.target === "_blank" ||
                  link.closest(".first-steps") ||
                  (link.closest(".studio") &&
                    !link.matches(".journal-history, .browse-templates")) ||
                  link.pathname === "/" ||
                  link.origin !== location.origin
                )
                  return;
                const target = workspaceTarget(link.pathname);
                if (target) {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  // Let the guide scroll between Home sections without resetting the viewport.
                  if (studio.current?.hasPending()) return;
                  if (tour && target === "dashboard") {
                    setHomeStop(link.dataset.homeStop || "dashboard");
                    if (link.dataset.homeStop && view === "dashboard") return;
                  }
                  const writing = target === "write";
                  // Keep the selected month when switching between the two views.
                  const nextSearch =
                    (view === "calendar" || view === "insights") &&
                    (target === "insights" || target === "calendar") &&
                    link.closest("header")
                      ? section
                      : link.search;
                  const url =
                    link.pathname === "/n/chat"
                      ? "/write" + (link.hash || "?new=1")
                      : link.pathname + nextSearch + link.hash;
                  if (view === target && writing) {
                    if (link.search) studio.current?.newEntry();
                    else studio.current?.showTimeline();
                  }
                  if (view !== target || (!writing && nextSearch !== section)) {
                    setSection(nextSearch);
                    history.pushState(null, "", url);
                    setView(target);
                  }
                  if (view !== target || !overview) window.scrollTo(0, 0);
                  return;
                }
                if (link.pathname === "/logout") return signOut(event);
                if (
                  [
                    "/login",
                    "/register",
                    "/account/history",
                    "/download_history",
                  ].includes(link.pathname)
                )
                  return;
                demoDialog.current?.showModal();
              }
            : (event) => {
                if ((event.target as Element).closest('a[href="/logout"]'))
                  signOut(event);
              }
        }
        className={
          playfulAuth
            ? "workspace play account"
            : journal
              ? settings
                ? "play journal-home settings-home"
                : chatting || view === "write"
                  ? "play journal-home"
                  : "workspace play journal-home"
              : "workspace"
        }
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        {workspace && (
          <form hidden ref={logout} action="/logout" method="post">
            <Token />
          </form>
        )}
        <SoundProvider enabled={!!preview}>
          {journal && !settings && <Atmosphere />}
          <header dir={playful ? "ltr" : undefined}>
            {playful ? (
              <a className="play-brand" href="/?concept=play" dir="ltr">
                <img src="/static/identity/symbol-ink.svg" alt="" />
                PsychoAI
              </a>
            ) : (
              <a href="/">
                <img
                  src="/static/identity/logo-ink.svg"
                  className="logo"
                  alt="PsychoAI"
                />
              </a>
            )}
            {!publicPage && <nav>{journal ? <JournalLinks /> : items}</nav>}
            <div className="actions">
              {playful ? (
                <LanguagePill english={en} setLanguage={setEn} />
              ) : (
                <button
                  lang={en ? "ar" : "en"}
                  onClick={() => {
                    setOpen(false);
                    setEn(!en);
                  }}
                >
                  <Globe2 size={17} />
                  {t("English", "العربية")}
                </button>
              )}
              {preview && <SoundButton />}
              <ThemePicker
                control={theme}
                lang={lang}
                onOpen={() => setOpen(false)}
              />
              {journal ? (
                <AccountMenu picture={preview ? prefs.picture : null} />
              ) : (
                !publicPage && (
                  <button
                    className="menu"
                    aria-label={t("القائمة", "Menu")}
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                  >
                    {open ? <X /> : <Menu />}
                  </button>
                )
              )}
            </div>
            {open && <nav className="drawer">{items}</nav>}
          </header>
          {preview && (
            <dialog
              ref={demoDialog}
              className="range-dialog"
              dir={en ? "ltr" : "rtl"}
              aria-label={t("معاينة", "Preview")}
            >
              <p>
                {t(
                  "هذه الميزة متاحة في التطبيق الكامل فقط.",
                  "This action is only available in the full app.",
                )}
              </p>
              <button type="submit" onClick={() => demoDialog.current?.close()}>
                {t("العودة", "Back")}
              </button>
            </dialog>
          )}
          {!playfulAuth && <Messages />}
          {tour && <WorkspaceTour home={homeStop} close={setTour} />}
          {auth ? (
            <Auth playful={playfulAuth} />
          ) : overview ? (
            <Suspense fallback={null}>
              <JournalOverview
                calendar={view === "calendar"}
                search={section}
              />
            </Suspense>
          ) : archive ? (
            <Suspense fallback={null}>
              <Archive reader={view === "reader"} search={section} />
            </Suspense>
          ) : chatting ? (
            <Suspense fallback={null}>
              <NewEntry
                onSaved={() => {
                  history.pushState(null, "", "/write");
                  setView("write");
                }}
              />
            </Suspense>
          ) : settings ? (
            <Suspense fallback={null}>
              <Preferences
                section={section}
                navigate={(search) => {
                  history.replaceState(null, "", "/settings" + search);
                  setSection(search);
                }}
                prefs={prefs}
                change={change}
                theme={theme}
                setEnglish={setEn}
              />
            </Suspense>
          ) : view === "write" ? (
            <Suspense fallback={null}>
              <Studio ref={studio} />
            </Suspense>
          ) : view === "dashboard" ? (
            <Dashboard />
          ) : (
            <main className="desk">
              {view === "404" ? (
                <div className="quiet">
                  <h1>404</h1>
                  <p>
                    {t(
                      "هذه الصفحة غير موجودة.",
                      "This page could not be found.",
                    )}
                  </p>
                  <a className="start" href="/">
                    {t("الرئيسية", "Back home")}
                  </a>
                </div>
              ) : admin ? (
                <Admin />
              ) : view === "history" ? (
                <History />
              ) : view === "chat" ? (
                <Diary />
              ) : view === "api_setup" ? (
                <Setup />
              ) : (
                <Settings />
              )}
            </main>
          )}
        </SoundProvider>
      </div>
    </Context.Provider>
  );
}

function Messages() {
  const { data, t } = usePage();
  const messages: Record<string, [string, string]> = {
    "Expired form": [
      "انتهت صلاحية النموذج. راجع الحساب ثم حاول مرة أخرى.",
      "This form expired. Check the current account and try again.",
    ],
    "Incorrect password": [
      "كلمة المرور الحالية غير صحيحة.",
      "Check your current password.",
    ],
    "Password changed": ["تم تغيير كلمة المرور.", "Password changed."],
    "Accept terms": [
      "راجع توضيح استخدام البيانات.",
      "Please confirm you read the data notice.",
    ],
    "Recovery requested": [
      "إذا كان البريد مرتبطًا بحساب بكلمة مرور، فتحقق من بريدك خلال دقائق.",
      "If this email has a password account, check your inbox for a reset link.",
    ],
    "Expired reset": [
      "الرابط غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.",
      "Invalid or expired link. Request a new one.",
    ],
    "Account Created Successfully": ["تم إنشاء الحساب.", "Account created."],
    "Account Log-in Successfully": ["تم تسجيل الدخول.", "Signed in."],
    "Profile updated successfully": ["حُفظت التغييرات.", "Profile saved."],
    "This email already exists": [
      "البريد مستخدم بالفعل.",
      "Email already in use.",
    ],
    "This name already exists": [
      "الاسم مستخدم بالفعل.",
      "Name already in use.",
    ],
    "Name must contain letters only": [
      "اكتب اسمًا بحروف ومسافات، بحد أقصى ٦٠ حرفًا.",
      "Use letters and spaces, up to 60 characters.",
    ],
    "Name must be at least 3 characters": [
      "اكتب ثلاثة أحرف على الأقل.",
      "Enter at least three letters.",
    ],
    "Invalid email format": [
      "تأكّد من عنوان البريد.",
      "Check your email address.",
    ],
    "Can't Find This Email": [
      "تأكّد من البريد وكلمة المرور.",
      "Check your email and password.",
    ],
    "Invalid credentials": [
      "تأكّد من البريد وكلمة المرور.",
      "Check your email and password.",
    ],
    "Please Log-in With Google Instead": [
      "استخدم حساب Google للدخول.",
      "Please sign in with Google.",
    ],
    "تم حفظ مفتاح API بنجاح!": ["تم حفظ مفتاح API.", "API key saved."],
    "بيانات تسجيل الدخول غير صحيحة": [
      "بيانات تسجيل الدخول غير صحيحة.",
      "Check your sign-in details.",
    ],
    "User deleted successfully": ["حُذف المستخدم.", "User deleted."],
  };
  return (
    <>
      {data.messages.map(([kind, msg], i) => (
        <div key={i} role="status" className={"notice " + kind}>
          {messages[msg]
            ? t(...messages[msg])
            : msg.startsWith("Password must")
              ? t(
                  "راجع متطلبات كلمة المرور.",
                  "Check the password requirements.",
                )
              : kind === "success" || kind === "info"
                ? t("تمت العملية.", "Done.")
                : t(
                    "تعذّر إتمام الطلب. راجع البيانات وحاول مجددًا.",
                    "Could not complete the request. Check your details and try again.",
                  )}
        </div>
      ))}
    </>
  );
}

type GoogleID = {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (node: HTMLElement, config: Record<string, string>) => void;
};
function Google({ client, register }: { client: string; register: boolean }) {
  const { t, lang, data } = usePage();
  const host = useRef<HTMLDivElement>(null);
  const [failed, fail] = useState(false);
  const [conflict, setConflict] = useState(false);
  useEffect(() => {
    const node = host.current!;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onerror = () => fail(true);
    script.onload = () => {
      const id = (
        window as Window & { google?: { accounts: { id: GoogleID } } }
      ).google?.accounts.id;
      if (!id) {
        fail(true);
        return;
      }
      id.initialize({
        client_id: client,
        callback: async ({ credential }) => {
          try {
            const res = await fetch(
              register ? "/google-register" : "/google-login",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-CSRFToken": data.csrf,
                },
                body: JSON.stringify({ credential }),
              },
            );
            setConflict(res.status === 409);
            if (!(await res.json()).success) throw Error();
            location.assign("/dashboard");
          } catch {
            fail(true);
          }
        },
      });
      id.renderButton(node, {
        theme: "outline",
        size: "large",
        shape: "pill",
        locale: lang,
        text: register ? "signup_with" : "signin_with",
      });
    };
    document.head.append(script);
    return () => {
      script.remove();
      script.onload = null;
      node.replaceChildren();
    };
  }, [client, register, lang]);
  return (
    <>
      <div className="google" ref={host} />
      {failed && (
        <small role="alert">
          {conflict
            ? t(
                "استخدم طريقة تسجيل الدخول الأصلية لهذا الحساب.",
                "Use this account’s original sign-in method.",
              )
            : t("تعذّر الاتصال بخدمة Google.", "Google sign-in unavailable.")}
        </small>
      )}
    </>
  );
}
function Secret({
  api = false,
  register = false,
}: {
  api?: boolean;
  register?: boolean;
}) {
  const { t, data, lang } = usePage();
  const account = data.view === "login" || data.view === "register";
  const [show, set] = useState(false);
  return (
    <label>
      {api
        ? t("مفتاح Gemini API", "Gemini API key")
        : t("كلمة المرور", "Password")}
      <span className="secret">
        <input
          required
          dir={account && lang === "ar" ? "rtl" : "ltr"}
          placeholder={account ? "••••••••" : undefined}
          aria-describedby={register ? "password-guide" : undefined}
          type={show ? "text" : "password"}
          name={api ? "api_key" : "password"}
          autoComplete={
            api ? "off" : register ? "new-password" : "current-password"
          }
          minLength={api ? 10 : register ? 8 : undefined}
        />
        <button
          type="button"
          aria-label={show ? t("إخفاء", "Hide") : t("إظهار", "Show")}
          onClick={() => set(!show)}
        >
          {show ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </span>
    </label>
  );
}
function Name() {
  const { data, t, lang } = usePage();
  return (
    <label>
      {t("الاسم الكامل", "Full name")}
      <input
        name="name"
        required
        autoComplete="name"
        dir={
          data.view === "register" ? (lang === "ar" ? "rtl" : "ltr") : undefined
        }
        placeholder={data.view === "register" ? "Alex Morgan" : undefined}
        defaultValue={data.name}
        minLength={3}
        maxLength={60}
      />
    </label>
  );
}
function Email() {
  const { data, t, lang } = usePage();
  const account = data.view === "login" || data.view === "register";
  return (
    <label>
      {t("البريد الإلكتروني", "Email")}
      <input
        name="email"
        required
        autoComplete="email"
        dir={account && lang === "ar" ? "rtl" : "ltr"}
        placeholder={account ? "name@example.com" : undefined}
        type="email"
        defaultValue={data.email}
      />
    </label>
  );
}
function WelcomeFriends() {
  return (
    <div className="welcome-friends" dir="ltr" aria-hidden="true">
      <Friend account i={2} />
      <Friend account i={4} />
      <Friend account i={3} />
    </div>
  );
}
function Auth({ playful }: { playful: boolean }) {
  const { data, t, lang } = usePage();
  const register = data.view === "register",
    admin = data.view === "admin_login";
  const [previewSubmitted, setPreviewSubmitted] = useState(false);
  const reset = data.props.reset;
  const title = reset
    ? t("كلمة مرور جديدة", "Reset password")
    : register
      ? t("أنشئ حسابك", "Create an account")
      : admin
        ? t("دخول الإدارة", "Admin sign in")
        : t("أهلًا بعودتك", "Welcome back");
  return (
    <main className="auth">
      <div
        className="authBody"
        dir={playful ? (lang === "ar" ? "rtl" : "ltr") : undefined}
      >
        {playful && <DeskArt />}
        {playful && <WelcomeFriends />}
        <h1>{title}</h1>
        {playful && <Messages />}
        {data.props.staticPreview && (
          <div className="notice" role="status">
            {previewSubmitted
              ? t(
                  "لم تُرسل أي بيانات. تسجيل الدخول وإنشاء الحساب غير متاحين في المعاينة.",
                  "Nothing was sent. Sign-in and registration are unavailable in this preview.",
                )
              : t(
                  "معاينة فقط. استخدم بيانات تجريبية.",
                  "Preview only. Use sample details.",
                )}{" "}
            <a href="/dashboard" className="under">
              {t("جرّب لوحة اليوميات", "Explore demo dashboard")}
            </a>
          </div>
        )}
        {reset ? (
          <form className="stack" action="/reset-password" method="post">
            <Token />
            <input type="hidden" name="token" value={location.hash.slice(1)} />
            <small>
              {t(
                "٨ أحرف على الأقل، تشمل حرفًا إنجليزيًا كبيرًا ورقمًا ورمزًا.",
                "Use 8+ characters with a capital letter, digit and symbol.",
              )}
            </small>
            <label>
              {t("كلمة المرور الجديدة", "New password")}
              <input
                required
                type="password"
                minLength={8}
                name="new_password"
                autoComplete="new-password"
              />
            </label>
            <label>
              {t("تأكيد كلمة المرور", "Confirm password")}
              <input
                required
                type="password"
                minLength={8}
                name="confirmation"
                autoComplete="new-password"
              />
            </label>
            <button className="start">{title}</button>
          </form>
        ) : (
          <form
            onSubmit={
              data.props.staticPreview
                ? (event) => {
                    event.preventDefault();
                    setPreviewSubmitted(true);
                  }
                : undefined
            }
            className="stack"
            action={admin ? "/admin-login" : register ? "/register" : "/login"}
            method="post"
          >
            <Token />
            {register && <Name />}
            <Email />
            <Secret register={register} />
            {register ? (
              <>
                <small id="password-guide">
                  {t(
                    "8 أحرف على الأقل، تشمل حرفًا إنجليزيًا كبيرًا ورقمًا ورمزًا مثل",
                    "8+ characters with a capital letter, digit and symbol like",
                  )}{" "}
                  <bdi dir="ltr">@ # $ !</bdi>
                </small>
                <label className="inline">
                  <input required name="terms" type="checkbox" />
                  <span>
                    {t("قرأتُ", "I’ve read the")}{" "}
                    <a
                      className="under"
                      target="_blank"
                      rel="noreferrer"
                      href={
                        data.props.staticPreview
                          ? "/privacy"
                          : playful
                            ? "/?concept=play#data"
                            : "/#data"
                      }
                    >
                      {t(
                        "توضيح استخدام البيانات وحدود التحليل",
                        "data use and analysis limitations",
                      )}
                    </a>
                  </span>
                </label>
              </>
            ) : playful ? (
              <PasswordHelp />
            ) : (
              !admin && (
                <label className="inline">
                  <input name="remember" type="checkbox" />
                  {t("تذكّرني على هذا الجهاز", "Remember me on this device")}
                </label>
              )
            )}
            <button className="start">
              {register
                ? t("إنشاء الحساب", "Create account")
                : t("تسجيل الدخول", "Sign in")}
            </button>
          </form>
        )}
        {!admin && data.props.client && (
          <Google client={data.props.client} register={register} />
        )}
        {!admin && (
          <a
            className="under"
            href={register || reset ? "/login" : "/register"}
          >
            {register || reset
              ? t("لديك حساب؟ سجّل الدخول", "Already registered? Sign in")
              : t("جديد هنا؟ أنشئ حسابًا", "New here? Create an account")}
          </a>
        )}
        {connected && !admin && (
          <div className="auth-guest">
            <a className="under" href="/guest">
              {t("الدخول كضيف", "Continue as guest")}
            </a>
          </div>
        )}
      </div>
      {!playful && (
        <div className="binding">
          <img src={cover} alt="" />
        </div>
      )}
    </main>
  );
}
function Setup() {
  const { t } = usePage();
  return (
    <div className="split">
      <div>
        <KeyRound />
        <h1>{t("اربط يومياتك بـ Gemini", "Connect to Gemini")}</h1>
        <p>
          {t(
            "يُحفظ المفتاح في علامة التبويب هذه فقط. يمكنك أيضًا استخدام الرصيد المجاني.",
            "Your key stays in this tab between requests. You can also use the guest allowance.",
          )}
        </p>
        <a
          className="under"
          target="_blank"
          rel="noreferrer"
          href="https://aistudio.google.com/apikey"
        >
          {t(
            "احصل على مفتاح من Google AI Studio",
            "Get a key from Google AI Studio",
          )}
          <ArrowUpRight size={17} />
        </a>
      </div>
      <form
        method="post"
        className="sheet stack"
        onSubmit={(e) => {
          e.preventDefault();
          savePersonalKey(
            String(new FormData(e.currentTarget).get("api_key")).trim(),
          );
          location.assign("/n/chat" + location.hash);
        }}
      >
        <Token />
        <Secret api />
        <button className="start">
          {t("حفظ وبدء الكتابة", "Save and start writing")}
        </button>
        {personalKey() && (
          <button
            type="button"
            onClick={() => {
              savePersonalKey("");
              location.assign("/n/chat" + location.hash);
            }}
          >
            {t(
              "إزالة المفتاح واستخدام رصيد الضيف",
              "Remove key and use guest allowance",
            )}
          </button>
        )}
        <a href="/dashboard">{t("العودة", "Back to dashboard")}</a>
      </form>
    </div>
  );
}
function Delete({ action, name }: { action: string; name: string }) {
  const { t } = usePage();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="danger"
        aria-label={t("حذف حساب ", "Delete account ") + name}
        onClick={() => dialog.current?.showModal()}
      >
        <Trash2 size={18} />
        {t("حذف", "Delete")}
      </button>
      <dialog ref={dialog} aria-label={t("تأكيد الحذف", "Confirm deletion")}>
        <h2>{t("حذف الحساب؟", "Delete account?")}</h2>
        <p>
          <bdi>{name}</bdi> —{" "}
          {t(
            "سيُحذف الحساب وجميع التدوينات نهائيًا.",
            "The account and all its entries will be permanently deleted.",
          )}
        </p>
        <form method="post" action={action} className="row">
          <Token />
          <button type="button" onClick={() => dialog.current?.close()}>
            {t("إلغاء", "Cancel")}
          </button>
          <button className="danger">
            {t("تأكيد الحذف", "Delete permanently")}
          </button>
        </form>
      </dialog>
    </>
  );
}
function Settings() {
  const { data, t } = usePage();
  return (
    <div className="split">
      <div>
        <h1>{t("إعدادات الحساب", "Account settings")}</h1>
        <a className="under" href="/setup-api-key">
          <KeyRound size={18} />
          {t("تغيير مفتاح Gemini", "Replace Gemini key")}
        </a>
      </div>
      <div className="stack">
        <form action="/edit" method="post" className="sheet stack">
          <Token />
          <Name />
          <Email />
          <button className="start">
            {t("حفظ التغييرات", "Save changes")}
          </button>
        </form>
        <div className="line">
          <span>
            {t("حذف الحساب وسجلّ اليوميات", "Delete account and journal")}
          </span>
          <Delete action="/delete-ac" name={data.name} />
        </div>
      </div>
    </div>
  );
}
function Admin() {
  const {
    data: { view, props },
    t,
  } = usePage();
  const list = view === "admin_users";
  return (
    <>
      <h1>{list ? t("المستخدمون", "Users") : t("نظرة عامة", "Overview")}</h1>
      {list ? (
        <form action="/admin-users" className="line">
          <input
            aria-label={t("بحث", "Search")}
            name="q"
            defaultValue={props.query}
            placeholder={t("الاسم أو البريد", "Name or email")}
          />
          <button className="start">{t("بحث", "Search")}</button>
          {props.query && <a href="/admin-users">{t("مسح", "Clear")}</a>}
        </form>
      ) : (
        <div className="shortcuts">
          <span>
            {props.count} {t("مستخدم", "users")}
          </span>
          <span>
            {props.total} {t("تدوينة", "entries")}
          </span>
          <a href="/admin-users">
            <Users />
            {t("إدارة المستخدمين", "Manage users")}
          </a>
        </div>
      )}
      {props.people?.length ? (
        props.people.map(({ name, email, id, method }) => (
          <div className="line" key={email}>
            <div>
              <bdi>{name}</bdi>
              <small dir="ltr">{email}</small>
            </div>
            {id && (
              <>
                <span>
                  {method === "google" ? "Google" : t("كلمة مرور", "Password")}
                </span>
                <Delete action={"/admin-delete-user/" + id} name={name} />
              </>
            )}
          </div>
        ))
      ) : (
        <p>{t("لا توجد نتائج.", "No users found.")}</p>
      )}
    </>
  );
}
