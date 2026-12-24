import { useState, useRef, useEffect } from "react";
import { engine, spend, usePreferences } from "../preferences";
import { reply } from "./conversation";
import { Send, RefreshCw, X, Sparkles, Plus } from "lucide-react";
import { Friend } from "../Play";
import { usePage } from "../model";
import { moodPrompt, promptCount, dayPeriod } from "../moodPrompts";
import { moods, type Page } from "./pages";
type Change = { page: Page; patch: (p: Partial<Page>) => void };
export function MoodStrip({ page, patch }: Change) {
  const { t } = usePage();
  const names = moods(t);
  return (
    <div
      className="journal-moods"
      role="group"
      aria-label={t("كيف تشعر؟", "How do you feel?")}
      dir="ltr"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <button
          key={i}
          aria-pressed={page.mood === i}
          onClick={() => {
            const mood = page.mood === i ? undefined : i;
            patch({
              mood,
              prompt: page.prompt
                ? { ...page.prompt, mood: mood ?? 5 }
                : undefined,
            });
          }}
        >
          <span style={{ animationDelay: -i * 0.64 + "s" }}>
            <Friend i={i} />
          </span>
          <span className="mood-label">{names[i]}</span>
        </button>
      ))}
    </div>
  );
}
export function Prompt({ page, patch }: Change) {
  const { t } = usePage();
  const [phase, setPhase] = useState("idle");
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const prompt = page.prompt;
  if (!prompt) return null;
  const question = moodPrompt(t, prompt.period, prompt.mood, prompt.variant);
  return (
    <div className="question-wrap" data-phase={phase}>
      <div>
        <div className="paper-question">
          <span aria-live="polite">{question}</span>
          <button
            className="shuffle"
            disabled={phase !== "idle"}
            onClick={() => {
              setPhase("out");
              timer.current = window.setTimeout(() => {
                patch({
                  prompt: {
                    ...prompt,
                    mood: page.mood ?? 5,
                    variant: (prompt.variant + 1) % promptCount,
                  },
                });
                setPhase("in");
                timer.current = window.setTimeout(() => setPhase("idle"), 240);
              }, 130);
            }}
          >
            {t("سؤال آخر", "Shuffle prompt")}
            <RefreshCw size={14} />
          </button>
          <button
            aria-label={t("إخفاء السؤال", "Dismiss question")}
            onClick={() => {
              clearTimeout(timer.current);
              setPhase("dismiss");
              timer.current = window.setTimeout(() => {
                patch({ prompt: undefined });
                setPhase("idle");
              }, 260);
            }}
          >
            <X size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
export function InsightPanel({
  patch,
  page,
  open,
  close,
  append,
}: Change & {
  page: Page;
  open: boolean;
  close: () => void;
  append: (question: string) => void;
}) {
  const { t, lang } = usePage();
  const [prefs] = usePreferences();
  const [ready, show] = useState(false);
  const [draft, edit] = useState("");
  const [pending, send] = useState("");
  const [error, fail] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const unlimited = engine(prefs) === "personal";
  const empty = !unlimited && prefs.left === 0;
  const turns = page.conversation ?? [];
  const canChat = ready && prefs.continuous;
  async function submit() {
    const message = draft.trim();
    if (!message || request.current || empty) return;
    const controller = new AbortController();
    request.current = controller;
    send(message);
    edit("");
    fail(false);
    try {
      const assistant = await reply(
        {
          entryId: page.id,
          text: page.text,
          mood: page.mood,
          history: turns,
          message,
          provider: engine(prefs),
          tone: prefs.tone,
          locale: lang,
        },
        controller.signal,
      );
      if (!controller.signal.aborted && spend())
        patch({ conversation: [...turns, { user: message, assistant }] });
      else edit(message);
    } catch {
      edit(message);
      if (!controller.signal.aborted) fail(true);
    } finally {
      send("");
      request.current = null;
    }
  }
  useEffect(() => {
    const el = scroll.current;
    if (!canChat || !el) return;
    if (turns.length || pending || error) el.scrollTop = el.scrollHeight;
  }, [canChat, turns.length, pending, error]);

  const ref = useRef<HTMLButtonElement>(null);
  const blocked = empty && !page.conversation;
  useEffect(() => {
    if (!open) {
      show(false);
      return;
    }
    ref.current?.focus({ preventScroll: true });
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", escape);
    return () => {
      request.current?.abort();
      window.removeEventListener("keydown", escape);
    };
  }, [open]);
  useEffect(() => {
    if (!open || blocked || ready) return;
    const id = setTimeout(
      () => {
        if (page.conversation !== undefined) show(true);
        else if (spend()) {
          patch({ conversation: [] });
          show(true);
        }
      },
      page.conversation !== undefined ? 0 : 1100,
    );
    return () => clearTimeout(id);
  }, [open, blocked, ready]);
  const question = moodPrompt(
    t,
    dayPeriod(new Date().getHours()),
    page.mood ?? 5,
    ((page.prompt?.variant ?? 0) + 1) % promptCount,
  );
  return (
    <aside
      className="insights"
      dir={lang === "ar" ? "rtl" : "ltr"}
      data-open={open}
      inert={!open}
      aria-label={t("معاينة تحليل Gemini", "Gemini preview")}
    >
      <div>
        <strong>
          <Sparkles size={18} /> {t("معاينة تحليل Gemini", "Gemini preview")}
        </strong>
        <button ref={ref} aria-label={t("إغلاق", "Close")} onClick={close}>
          <X size={18} />
        </button>
      </div>
      <small>
        {t(
          "ردود تجريبية فقط. تبقى التدوينة والمحادثة على هذا الجهاز.",
          "Sample replies only. Your entry and chat stay on this device.",
        )}
      </small>
      <div ref={scroll} className="reflection-scroll">
        {!ready && blocked ? (
          <div role="status">
            {t(
              "انتهى رصيد اليوم. يتجدد عند منتصف الليل.",
              "No reflections left today. Your allowance resets at midnight.",
            )}
          </div>
        ) : !ready ? (
          <div className="thinking" role="status">
            <i />
            {t("نحضّر لك مثالًا للتأمل…", "Preparing a sample reflection…")}
          </div>
        ) : (
          <section className="insight-content">
            <p>
              {prefs.tone === "practical"
                ? t(
                    "اختر لحظة من اليوم. اكتب ما حدث، ثم حدّد خطوة صغيرة للغد.",
                    "Pick a moment from today. Describe what happened, then name one small step for tomorrow.",
                  )
                : prefs.tone === "questions"
                  ? t(
                      "أي لحظة بقيت معك اليوم؟ ما الذي جعلها مختلفة؟",
                      "Which moment stayed with you today? What made it stand out?",
                    )
                  : t(
                      "وسط زحام اليوم، منحتك محادثة قصيرة مع صديق لحظة هدوء. ما الذي جعل الحديث معه مريحًا؟",
                      "A short conversation with a friend brought a little quiet to a busy day. What made it easy to talk to them?",
                    )}
            </p>
            <div className="meters">
              {[
                t("التوتر", "Stress"),
                t("القلق", "Anxiety"),
                t("الهدوء", "Calm"),
              ].map((label, i) => {
                const value = [4, 3, 7][i];
                return (
                  <div key={i}>
                    <span>
                      {label}
                      <bdi dir="ltr">{value} / 10</bdi>
                    </span>
                    <div
                      role="meter"
                      aria-label={label}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={10}
                    >
                      <i style={{ width: value * 10 + "%" }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="insight-tags">
              <span>🌿 {t("هدوء", "Calm")}</span>
              <span>✨ {t("تواصل", "Connection")}</span>
            </div>
            <p>{question}</p>
            <button className="studio-primary" onClick={() => append(question)}>
              <Plus size={16} />
              {t("أضف السؤال للتدوينة", "Add question to entry")}
            </button>
          </section>
        )}

        {canChat && (
          <div
            className="conversation"
            role="log"
            aria-label={t("المحادثة", "Conversation")}
          >
            {turns.map(({ user, assistant }, i) => (
              <div key={i}>
                <div className="bubble mine">
                  <div dir="auto">{user}</div>
                </div>
                <div className="bubble">
                  <div dir="auto">{assistant}</div>
                </div>
              </div>
            ))}
            {pending && (
              <>
                <div className="bubble mine">
                  <div dir="auto">{pending}</div>
                </div>
                <small>
                  {t("نحضّر ردًا تجريبيًا…", "Preparing a sample reply…")}
                </small>
              </>
            )}
            {error && (
              <small role="alert">
                {t(
                  "تعذّر الرد. حاول مجددًا.",
                  "Couldn’t reply. Try sending again.",
                )}
              </small>
            )}
          </div>
        )}
      </div>
      {canChat && (
        <form
          className="reply-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>
            <span>
              {empty
                ? t("يتجدد عند منتصف الليل", "Resets at midnight")
                : t("متابعة الحديث", "Continue the conversation")}
            </span>
            <bdi dir="ltr">
              {unlimited ? t("بلا حدود", "Unlimited") : prefs.left + "/10"}
            </bdi>
          </div>
          <div>
            <textarea
              rows={2}
              dir={draft ? "auto" : lang === "ar" ? "rtl" : "ltr"}
              aria-label={t("أكمل الحديث مع Gemini", "Reply to Gemini")}
              placeholder={t("أكمل الحديث مع Gemini...", "Reply to Gemini...")}
              value={draft}
              readOnly={!!pending}
              disabled={empty}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            <button
              aria-label={t("إرسال", "Send")}
              disabled={!draft.trim() || !!pending || empty}
            >
              <Send size={17} />
            </button>
          </div>
        </form>
      )}
    </aside>
  );
}
