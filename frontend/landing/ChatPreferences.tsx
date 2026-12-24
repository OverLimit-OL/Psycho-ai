import { useState } from "react";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  LoaderCircle,
  MessageCircle,
  Sparkles,
  Zap,
} from "lucide-react";
import { Gemini } from "./Gemini";
import { usePage } from "./model";
import { testKey, type Change, type Options } from "./preferences";
import "./preferences.css";

type Common = { prefs: Options; change: Change };

export function Providers({ prefs, change }: Common) {
  const { t } = usePage();
  const providers = [
    [
      "shared",
      Gemini,
      t("سيرفر Gemini العام", "PsychoAI Shared Gemini Pool"),
      t(
        "نعتمد على ثلاثة مفاتيح مشتركة ضمن حدّ 10 استخدامات يوميًا.",
        "Powered by our three shared keys. Counts toward your 10/day limit.",
      ),
      t("متاح (ضغط متوسط)", "Available (Moderate load)"),
    ],
    [
      "backup",
      Zap,
      t("الذكاء الاصطناعي المجاني البديل", "PsychoAI Free Backup AI"),
      t(
        "نموذج خفيف عند انشغال Gemini ضمن حدّ 10 استخدامات يوميًا.",
        "A lightweight fallback when Gemini is busy. Shares the 10/day limit.",
      ),
      t("سريع", "Fast"),
    ],
    [
      "personal",
      Gemini,
      t("مفتاحك الشخصي", "Personal Gemini API Key"),
      t(
        "اتصال مباشر دون انتظار أو حدّ يومي من PsychoAI.",
        "Connect directly with your own key. Skip the queue and PsychoAI’s daily limit.",
      ),
      t("بلا حدود", "Unlimited"),
    ],
  ] as const;
  return (
    <section className="pref-card">
      <h2>{t("محرك الذكاء الاصطناعي", "AI provider")}</h2>
      <p>
        {t(
          "اختر محرك الذكاء الاصطناعي الذي يفضّل أن يرافق تأملاتك ومحادثاتك.",
          "Choose which AI engine powers your reflections and chat.",
        )}
      </p>
      {providers.map(([id, Icon, title, description, status]) => (
        <div key={id} className="provider" data-active={prefs.provider === id}>
          <label>
            <span className={"pref-symbol " + id}>
              <Icon size={21} />
            </span>
            <span className="pref-copy">
              <b>{title}</b>
              <small>{description}</small>
            </span>
            <span className={"pref-tag " + id}>
              {id === "personal" ? <Gemini size={13} /> : <i />}
              {status}
            </span>
            <input
              type="radio"
              name="provider"
              aria-controls={id === "personal" ? "personal-key" : undefined}
              value={id}
              checked={prefs.provider === id}
              onChange={() => change({ provider: id })}
            />
          </label>
          {id === "personal" && (
            <div
              id="personal-key"
              className="key-expansion"
              inert={prefs.provider !== id}
            >
              <div>
                <KeyDrawer key={prefs.provider} prefs={prefs} change={change} />
              </div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
function KeyDrawer({ prefs, change }: Common) {
  const { t } = usePage();
  const [key, input] = useState("");
  const [visible, reveal] = useState(false);
  const [test, set] = useState<"idle" | "pending" | "valid" | "invalid">(
    "idle",
  );
  const pending = test === "pending";
  return (
    <div className="key-drawer">
      <small>
        {t(
          "استخدم مفتاحًا وهميًا فقط. نتحقق من الصيغة دون إرسال المفتاح أو تخزينه.",
          "Use a dummy key. We check the format locally without sending or storing the key.",
        )}{" "}
        {!prefs.keySaved &&
          t(
            "يظل السيرفر العام نشطًا حتى الحفظ.",
            "The shared pool stays active until you save.",
          )}
      </small>
      <div className="pref-row">
        <div className="secret">
          <input
            dir="ltr"
            aria-label={t("مفتاح Gemini", "Gemini key")}
            autoComplete="off"
            spellCheck={false}
            type={visible ? "text" : "password"}
            placeholder={prefs.keySaved ? "••••••••••••" : "AIzaSy..."}
            value={key}
            disabled={pending}
            onChange={(e) => {
              input(e.target.value.trim());
              set("idle");
            }}
          />
          <button
            aria-label={
              visible ? t("إخفاء", "Hide key") : t("إظهار", "Show key")
            }
            onClick={() => reveal(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <button
          disabled={pending || !key}
          onClick={async () => {
            set("pending");
            set((await testKey(key)) ? "valid" : "invalid");
          }}
        >
          {pending && <LoaderCircle className="testing" />}
          {t("اختبار المفتاح", "Test Key")}
        </button>
      </div>
      <div role="status">
        {test === "invalid" ? (
          <span className="pref-tag invalid">
            {t("صيغة غير صحيحة", "Invalid format")}
          </span>
        ) : test === "valid" ? (
          <span className="pref-tag shared">
            {t("صيغة صحيحة", "Valid format")}
          </span>
        ) : (
          prefs.keySaved &&
          t(
            "حُفظ اختيارك فقط دون المفتاح.",
            "Preference saved. The key was not stored.",
          )
        )}
      </div>
      <div className="pref-row">
        <button
          className="primary"
          disabled={test !== "valid"}
          onClick={() => {
            change({ keySaved: true });
            input("");
            reveal(false);
            set("idle");
          }}
        >
          {t("حفظ المفتاح", "Save Key")}
        </button>
        <button
          disabled={pending}
          onClick={() => change({ provider: "shared", keySaved: false })}
        >
          {t("إزالة", "Remove")}
        </button>
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t(
            "احصل على مفتاح مجاني من Google AI Studio",
            "Get a free key from Google AI Studio",
          )}{" "}
          <ArrowUpRight size={14} />
        </a>
      </div>
    </div>
  );
}
export function Chat({ prefs, change }: Common) {
  const { t } = usePage();
  return (
    <>
      <section className="pref-card">
        <h2>
          <MessageCircle />
          {t("أسلوب المحادثة", "Conversation mode")}
        </h2>
        <p>
          {t(
            "كيف تفضّل أن يستمر الحديث؟",
            "Choose what happens after your first reflection.",
          )}
        </p>
        {[true, false].map((value) => (
          <div
            key={String(value)}
            className="provider"
            data-active={prefs.continuous === value}
          >
            <label>
              <span className="pref-copy">
                <b>
                  {value
                    ? t("محادثة تفاعلية مستمرة", "Continuous conversation")
                    : t("تحليل لمرة واحدة", "Single-turn summary")}
                </b>
                <small>
                  {value
                    ? t(
                        "يمكنك الرد وطرح أسئلة أخرى في المحادثة نفسها.",
                        "Keep talking and ask follow-up questions.",
                      )
                    : t(
                        "اكتفِ بالملخص دون متابعة الحديث.",
                        "Show the reflection without a reply box.",
                      )}
                </small>
              </span>
              {value && (
                <span className="pref-tag">{t("موصى به", "Recommended")}</span>
              )}
              <input
                type="radio"
                name="mode"
                checked={prefs.continuous === value}
                onChange={() => change({ continuous: value })}
              />
            </label>
          </div>
        ))}
      </section>
      <section className="pref-card">
        <h2>
          <Sparkles />
          {t("أسلوب التحليل", "Reflection style")}
        </h2>
        <p>
          {t(
            "اختر أسلوب الرد المفضل لديك.",
            "How would you like the AI to respond?",
          )}
        </p>
        <div className="pref-row tones">
          {(
            [
              ["listener", "🌿 " + t("مستمع متعاطف", "Empathetic Listener")],
              ["questions", "🪞 " + t("أسئلة تأملية", "Reflective Questions")],
              ["practical", "🧭 " + t("عملي ومنظم", "Practical & Grounded")],
            ] as const
          ).map(([tone, label]) => (
            <button
              key={tone}
              aria-pressed={prefs.tone === tone}
              onClick={() => change({ tone })}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
