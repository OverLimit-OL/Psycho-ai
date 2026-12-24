import { useLayoutEffect, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Zap,
  BookPlus,
  Settings2,
  Ghost,
  Mic,
  Square,
  X,
  Trash2,
} from "lucide-react";
import { usePage } from "./model";
import { Friend } from "./Play";
import { Providers, Chat } from "./ChatPreferences";
import { Gemini } from "./Gemini";
import { useVoiceNote } from "./useVoiceNote";
import { newPage, savePage } from "./studio/pages";
import { reply } from "./studio/conversation";
import { engine, spend, usePreferences, type Exchange } from "./preferences";
import "./studio/studio.css";
import "./new-entry.css";

export default function NewEntry({ onSaved }: { onSaved: () => void }) {
  const [session, reset] = useState(0);
  useEffect(() => {
    const clear = () => reset((id) => id + 1);
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);
  return (
    <Conversation
      key={session}
      onSaved={onSaved}
      end={() => reset(session + 1)}
    />
  );
}
function Conversation({
  onSaved,
  end,
}: {
  onSaved: () => void;
  end: () => void;
}) {
  const { t, lang } = usePage();
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has("design")) {
      url.searchParams.delete("design");
      history.replaceState(history.state, "", url);
    }
    const timer = setInterval(() => setHour(new Date().getHours()), 60000);
    return () => clearInterval(timer);
  }, []);
  const veil = useRef<HTMLDivElement>(null);
  const [temporary, setTemporary] = useState(false);
  const voice = useVoiceNote();
  const confirm = useRef<HTMLDialogElement>(null);
  const [prefs, change] = usePreferences();
  const options = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  async function closeOptions() {
    const dialog = options.current;
    if (!dialog?.open || dialog.hasAttribute("data-closing")) return;
    // Keep the modal and its contents mounted until the exit transition settles.
    dialog.setAttribute("data-closing", "");
    const transitions = dialog.getAnimations().filter(
      (animation) => animation instanceof CSSTransition,
    );
    await Promise.allSettled(transitions.map((item) => item.finished));
    dialog.close();
    dialog.removeAttribute("data-closing");
  }
  const settingsLabel = t("إعدادات المحادثة", "Chat settings");
  const [page] = useState(() => newPage(t));
  const [turns, setTurns] = useState<
    (Exchange & { audio?: string; backup: boolean })[]
  >([]);
  const [draft, edit] = useState("");
  const [starter, choose] = useState<{ mood: number; original: string } | null>(
    null,
  );
  const [pending, setPending] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, fail] = useState(false);
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const space = useRef<HTMLElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const section = space.current;
    if (!viewport || !section) return;
    const resize = () => {
      if (viewport.scale === 1)
        section.style.setProperty("--talk-height", viewport.height + "px");
    };
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  const started = !!(turns.length || pending);
  const provider = engine(prefs);
  const EngineIcon = provider === "backup" ? Zap : Gemini;
  const limited = provider !== "personal";
  const exhausted = limited && !prefs.left;
  const done = !!turns.length && !prefs.continuous;
  useEffect(() => () => request.current?.abort(), []);
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    function fit() {
      if (!el) return;
      el.style.height = "0px";
      el.style.height = Math.min(el.scrollHeight, 180) + "px";
    }
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [draft, lang, done]);
  useLayoutEffect(() => {
    const stream = log.current;
    if (stream) stream.scrollTop = stream.scrollHeight;
  }, [turns, pending]);
  async function send() {
    const audio = voice.clip;
    const message = draft.trim();
    if (
      (!message && !audio) ||
      voice.busy ||
      request.current ||
      saving ||
      exhausted ||
      done
    )
      return;
    const ctrl = new AbortController();
    request.current = ctrl;
    fail(false);
    choose(null);
    setPending(message || t("رسالة صوتية", "Voice note"));
    edit("");
    if (!audio) input.current?.focus();
    try {
      const assistant = await reply(
        {
          entryId: page.id,
          text: "",
          message,
          history: turns,
          provider: engine(prefs),
          tone: prefs.tone,
          locale: lang,
        },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      if (spend(provider)) {
        setTurns([
          ...turns,
          { user: message, assistant, audio, backup: provider === "backup" },
        ]);
        voice.clearDraft();
      } else edit(message);
    } catch {
      if (!ctrl.signal.aborted) {
        edit(message);
        fail(true);
      }
    } finally {
      request.current = null;
      setPending("");
    }
  }
  async function save() {
    const text = [...turns.map((x) => x.user), draft.trim()]
      .filter(Boolean)
      .join("\n\n");
    if (temporary || voice.busy || !text || saving || pending) return;
    setSaving(true);
    fail(false);
    try {
      await savePage({
        ...page,
        text,
        prompt: undefined,
        conversation: turns
          .filter((turn) => turn.user)
          .map(({ user, assistant }) => ({ user, assistant })),
        writtenAt: Date.now(),
        updated: Date.now(),
        content: {
          type: "doc",
          content: text
            .split("\n")
            .map((line) =>
              line
                ? { type: "paragraph", content: [{ type: "text", text: line }] }
                : { type: "paragraph" },
            ),
        },
      });
      try {
        sessionStorage.setItem("studio.active", page.id);
      } catch {}
      if (log.current) onSaved();
    } catch {
      fail(true);
      setSaving(false);
    }
  }
  const starters = [
    [
      4,
      t("لحظة أسعدتني", "A good moment"),
      t("ابتسمت اليوم عندما ", "Today I smiled when "),
    ],
    [
      0,
      t("شيء يشغلني", "A worry"),
      t("لا أستطيع التوقف عن التفكير في ", "I keep thinking about "),
    ],
    [
      3,
      t("ترتيب أفكاري", "Sort out my thoughts"),
      t("أحاول ترتيب أفكاري حول ", "I’m trying to make sense of "),
    ],
  ] as const;
  const placeholder = t("اكتب ما يدور في بالك…", "Share what’s on your mind…");
  const dir = lang === "ar" ? "rtl" : "ltr";

  const greeting =
    hour >= 5 && hour < 12
      ? t("صباح الخير،", "Good morning,")
      : hour >= 12 && hour < 18
        ? t("طاب يومك،", "Good afternoon,")
        : t("مساء الخير،", "Good evening,");
  const providerName =
    provider === "personal"
      ? t("مفتاحك الشخصي", "Personal key")
      : provider === "backup"
        ? t("المحرك البديل", "Backup AI")
        : t("Gemini • مشترك", "Gemini • Shared");
  const temporaryHint = t(
    "لا تُحفظ في سجل المحادثات",
    "Not saved to chat history",
  );
  const hasText = !!draft.trim() || turns.some((turn) => turn.user);
  const quick = [
    t("أريد أن أفهم هذا الشعور", "Explore this feeling"),
    t("نتمهّل قليلًا", "Slow down a little"),
  ];
  const startersView = (
    <div
      className="chat-starters"
      role="group"
      aria-label={t("بدايات", "Starters")}
    >
      {starters.map(([mood, label, start]) => (
        <button
          key={mood}
          aria-pressed={starter?.mood === mood}
          onClick={() => {
            const original = starter?.original ?? draft;
            if (starter?.mood === mood) {
              edit(original);
              choose(null);
            } else {
              edit(original.trim() ? original.trimEnd() + "\n" + start : start);
              choose({ mood, original });
            }
            input.current?.focus();
          }}
        >
          <Friend i={mood} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
  const closeLabel = t("إنهاء المحادثة", "End chat");
  return (
    <main
      className="entry-chat"
      data-chatting={started}
      data-temporary={temporary}
      dir="ltr"
    >
      <div ref={veil} className="temporary-sky" aria-hidden="true">
        <svg viewBox="0 0 1200 400" preserveAspectRatio="none">
          <path d="M0 40 C360 70 580 500 1200 130 V400 H0Z" />
          <path d="M0 220 C420 440 850 -60 1200 110 V400 H0Z" />
          <path d="M0 160 C380 30 790 480 1200 210 V400 H0Z" />
        </svg>
        {temporary &&
          Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 98) + 1 + "%",
                top: ((i * 53) % 91) + 5 + "%",
                animationDelay: (i % 7) * 55 + "ms",
              }}
            />
          ))}
      </div>
      <section
        ref={space}
        className="talk-space"
        dir={dir}
        aria-label={t("فضفضة", "Talk it through")}
      >
        <div className="chat-top">
          <button
            className="engine-link"
            aria-label={providerName + " · " + settingsLabel}
            aria-haspopup="dialog"
            onClick={() => {
              setEditing(true);
              options.current?.showModal();
            }}
            title={settingsLabel}
          >
            <EngineIcon size={18} />
            <bdi>{providerName}</bdi>
            <Settings2 size={15} />
          </button>
          <div className="session-controls">
            {started && !temporary && (
              <button
                className="chat-save"
                onClick={save}
                disabled={!hasText || !!pending || saving || voice.busy}
                title={t("حفظ النصوص فقط", "Save text only")}
              >
                <BookPlus size={17} />
                {t("حفظ في يومياتي", "Save to My Journal")}
              </button>
            )}
            <div className="temp-control">
              <button
                type="button"
                className="temp-toggle"
                aria-label={t("محادثة مؤقتة", "Temporary Chat")}
                aria-pressed={temporary}
                aria-describedby="temp-hint"
                disabled={saving || !!pending || (temporary && started)}
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  veil.current?.style.setProperty(
                    "--origin",
                    `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`,
                  );
                  setTemporary(!temporary);
                }}
              >
                <Ghost size={17} />
                {t("محادثة مؤقتة", "Temporary Chat")}
                <span aria-hidden="true" />
              </button>
              <small id="temp-hint" role="tooltip">
                {temporaryHint}
              </small>
            </div>
            {started && (
              <button
                className="chat-end"
                aria-label={closeLabel}
                title={closeLabel}
                disabled={saving}
                onClick={() => confirm.current?.showModal()}
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        </div>
        <div className="chat-stage">
          <div className="chat-intro" inert={started} aria-hidden={started}>
            <h1>
              {temporary ? (
                t(
                  "خذ وقتك، من أين نبدأ؟",
                  "Take your time. Where shall we start?",
                )
              ) : (
                <>
                  {greeting} {t("كيف كان يومك؟", "what’s on your mind?")}
                </>
              )}
            </h1>
            <p>
              {temporary
                ? t(
                    "لن تظهر هذه المحادثة في سجلّك.",
                    "This conversation won’t appear in your chat history.",
                  )
                : t(
                    "احكِ ما يشغلك، ودع الذكاء الاصطناعي يساعدك على ترتيب أفكارك.",
                    "Start anywhere. AI can help you sort through your thoughts.",
                  )}
            </p>
            {startersView}
          </div>
          <div
            className="chat-log"
            ref={log}
            tabIndex={started ? 0 : -1}
            inert={!started}
          >
            <div role="log" aria-live="polite">
              {turns.map(({ user, assistant, audio, backup }, i) => (
                <div key={i}>
                  <div className="chat-mine">
                    {audio && (
                      <audio
                        controls
                        preload="metadata"
                        aria-label={t("رسالة صوتية", "Voice note")}
                        src={audio}
                      />
                    )}
                    <bdi dir="auto">{user}</bdi>
                  </div>
                  <div className="chat-response">
                    <span className="talk-spark-badge">
                      {backup ? <Zap size={18} /> : <Gemini size={18} />}
                    </span>
                    <bdi dir="auto">{assistant}</bdi>
                  </div>
                  {i === turns.length - 1 &&
                    !pending &&
                    !done &&
                    !exhausted && (
                      <div className="quick-replies">
                        {quick.map((text, index) => (
                          <button
                            key={text}
                            onClick={() => {
                              edit(
                                draft.trim()
                                  ? draft.trimEnd() + "\n" + text
                                  : text,
                              );
                              input.current?.focus();
                            }}
                          >
                            <Friend i={index + 1} />
                            {text}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}
              {pending && (
                <>
                  <div className="chat-mine">
                    <bdi dir="auto">{pending}</bdi>
                  </div>
                  <div className="chat-response">
                    <span className="talk-spark-badge">
                      <EngineIcon size={18} />
                    </span>
                    …
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        {error && (
          <div role="alert">
            {t(
              "تعذّرت العملية. حاول مجددًا.",
              "That didn’t work. Please try again.",
            )}
          </div>
        )}
        {done ? (
          <div>
            {t("انتهت المحادثة حسب إعداداتك.", "Single turn complete.")}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            {voice.busy || voice.clip ? (
              <div className="voice-review">
                {voice.clip ? (
                  <audio controls src={voice.clip} />
                ) : (
                  <span role="status">
                    {voice.phase === "asking"
                      ? t("بانتظار الإذن…", "Waiting for permission…")
                      : t("تسجيل", "Recording") +
                        " " +
                        voice.seconds +
                        " / 60 s"}
                  </span>
                )}
                {voice.phase === "recording" && (
                  <button
                    type="button"
                    className="voice-stop"
                    onClick={voice.stop}
                    aria-label={t("إيقاف التسجيل", "Stop recording")}
                  >
                    <Square size={15} fill="currentColor" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label={t("إلغاء التسجيل", "Discard recording")}
                  disabled={!!pending}
                  onClick={voice.discard}
                >
                  <X size={20} />
                </button>
              </div>
            ) : null}
            {voice.phase === "denied" || voice.phase === "failed" ? (
              <small role="alert">
                {voice.phase === "denied"
                  ? t(
                      "تعذّر الوصول للميكروفون. يمكنك الكتابة.",
                      "Microphone access denied. You can still type.",
                    )
                  : t(
                      "التسجيل غير متاح هنا.",
                      "Recording is unavailable here.",
                    )}
              </small>
            ) : null}
            <textarea
              autoComplete="off"
              spellCheck={!temporary}
              ref={input}
              rows={1}
              dir="auto"
              aria-label={placeholder}
              placeholder={placeholder}
              value={draft}
              readOnly={!!pending || saving}
              onChange={(e) => {
                choose(null);
                edit(e.target.value);
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <div className="chat-actions">
              <small>
                {exhausted
                  ? t("انتهت ردود اليوم", "No replies left today")
                  : limited
                    ? t(
                        `متبقي اليوم: ${prefs.left}/10`,
                        `${prefs.left}/10 left today`,
                      )
                    : t("مفتاح شخصي", "Personal key")}
              </small>
              {!voice.busy && !voice.clip && (
                <button
                  className="voice-start"
                  aria-label={t("سجّل رسالة صوتية", "Record voice note")}
                  title={t("سجّل رسالة صوتية", "Record voice note")}
                  disabled={!!pending || saving || exhausted}
                  type="button"
                  onClick={voice.record}
                >
                  <Mic size={21} />
                </button>
              )}
              <button
                type="submit"
                className="entry-send"
                aria-label={t("إرسال", "Send")}
                disabled={
                  (!draft.trim() && !voice.clip) ||
                  voice.busy ||
                  !!pending ||
                  saving ||
                  exhausted
                }
              >
                <ArrowUp size={22} />
              </button>
            </div>
          </form>
        )}
      </section>
      <dialog
        ref={options}
        className="chat-options"
        aria-labelledby="options-title"
        dir={dir}
        onCancel={(event) => {
          event.preventDefault();
          void closeOptions();
        }}
        onClose={() => setEditing(false)}
      >
        <div className="options-head">
          <h2 id="options-title">{settingsLabel}</h2>
          <button
            aria-label={t("إغلاق", "Close")}
            onClick={closeOptions}
          >
            <X size={20} />
          </button>
        </div>
        {editing && (
          <div className="settings-page">
            <div dir={dir}>
              <Providers prefs={prefs} change={change} />
              <Chat prefs={prefs} change={change} />
              <a href="/settings?section=ai" target="_blank" rel="noopener">
                {t("كل الإعدادات", "All settings")}
              </a>
            </div>
          </div>
        )}
      </dialog>
      <dialog ref={confirm} dir={dir} className="chat-confirm">
        <h2>{t("إنهاء المحادثة؟", "End this chat?")}</h2>
        <p>
          {t(
            "ستُحذف الرسائل والتسجيلات من هذه المحادثة.",
            "This clears your messages, draft and voice notes.",
          )}
        </p>
        <form method="dialog">
          <button>{t("رجوع", "Go back")}</button>
          <button type="button" onClick={end}>
            {closeLabel}
          </button>
        </form>
      </dialog>
    </main>
  );
}
