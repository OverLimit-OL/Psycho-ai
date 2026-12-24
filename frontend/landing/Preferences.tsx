import { useLayoutEffect, useState, useRef, useEffect } from "react";
import {
  Smartphone,
  Palette,
  X,
  KeyRound,
  MessageCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  ArrowUpRight,
  Sparkles,
  Zap,
  Check,
  Info,
  ChevronDown,
  Download,
  Trash2,
  LockKeyhole,
  UserRound,
  SlidersHorizontal,
  CloudSun,
} from "lucide-react";
import { usePage } from "./model";
import { Friend } from "./Play";
import { choices, type useThemeChoice } from "./ThemePicker";
import { LanguagePill } from "./LanguagePill";
import {
  applyColor,
  parseColor,
  testKey,
  type Options,
  type Change,
} from "./preferences";
import { clearPages } from "./studio/pages";
import { exportEntries } from "./exportEntries";
import { settingsLeaves } from "./settingsLeaves";
import { NatureControls } from "./NatureSounds";
import { PictureSetting } from "./PictureSetting";
import "./preferences.css";
type Common = { prefs: Options; change: Change };
type Props = Common & {
  section: string;
  navigate: (search: string) => void;
  theme: ReturnType<typeof useThemeChoice>;
  setEnglish: (value: boolean) => void;
};

function SettingsBackdrop({ provider }: Pick<Options, "provider">) {
  return (
    <div
      className="settings-backdrop"
      data-provider={provider}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      >
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <path
              vectorEffect="non-scaling-stroke"
              transform={`translate(${i * 20} ${-i * 12})`}
              d="M-200 484 C-16 489 -120 701 55 755 S194 934 340 1020"
            />
            <path
              vectorEffect="non-scaling-stroke"
              transform={`translate(${-i * 19} ${i * 10})`}
              d="M1160 -126 C1230 65 1458 6 1408 224 S1588 469 1650 478"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function Preferences(props: Props) {
  const leaves = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (props.prefs.fallingLeaves && leaves.current)
      return settingsLeaves(leaves.current);
  }, [props.prefs.fallingLeaves]);
  const { t, lang } = usePage();
  const dir = lang === "ar" ? "rtl" : "ltr";
  const paths = ["?section=ai", "?section=chat", "?section=account"];
  const tab = Math.max(0, paths.indexOf(props.section));
  const sections = [
    t("محرك الذكاء الاصطناعي", "AI & API Keys"),
    t("المحادثة والتحليل", "Reflection & Chat"),
    t("الحساب والخصوصية", "Account & Privacy"),
  ];
  return (
    <main className="settings-page" dir="ltr">
      <SettingsBackdrop provider={props.prefs.provider} />
      <div ref={leaves} className="settings-leaves" aria-hidden="true" />
      <div className="pref-rail" dir={dir}>
        <h1>{t("الإعدادات", "Settings")}</h1>
        <div
          role="group"
          aria-label={t("أقسام الإعدادات", "Settings sections")}
        >
          {[KeyRound, MessageCircle, ShieldCheck].map((Icon, i) => (
            <button
              key={i}
              aria-pressed={i === tab}
              onClick={() => {
                props.navigate(paths[i]);
                window.scrollTo(0, 0);
              }}
            >
              <Icon size={19} />
              {sections[i]}
            </button>
          ))}
        </div>
      </div>
      <div className="pref-stack" dir={dir} key={tab}>
        {tab === 0 ? (
          <Engine {...props} />
        ) : tab === 1 ? (
          <Chat {...props} />
        ) : (
          <Account {...props} />
        )}
      </div>
    </main>
  );
}

function Engine({ prefs, change }: Common) {
  const { t } = usePage();
  const providers = [
    [
      "shared",
      Sparkles,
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
      KeyRound,
      t("مفتاحك الشخصي", "Personal Gemini API Key"),
      t(
        "اتصال مباشر دون انتظار أو حدّ يومي من PsychoAI.",
        "Connect directly with your own key. Skip the queue and PsychoAI’s daily limit.",
      ),
      t("بلا حدود", "Unlimited"),
    ],
  ] as const;
  return (
    <>
      <section className="pref-card quota">
        <h2>
          <CloudSun />
          {t("رصيدك اليومي", "Daily allowance")}
        </h2>
        <div className="allowance">
          <div>
            <bdi dir="ltr">{prefs.left} / 10</bdi>{" "}
            {t("استخدامات متبقية اليوم", "daily reflections left")}
          </div>
          <div
            role="progressbar"
            aria-label={t("الرصيد العام", "Shared allowance")}
            aria-valuenow={prefs.left}
            aria-valuemin={0}
            aria-valuemax={10}
          >
            <div style={{ width: prefs.left * 10 + "%" }} />
          </div>
          <small>
            {t("يتجدد يوميًا الساعة 12:00 ص", "Resets daily at 00:00")}
          </small>
          <div className="pref-art">
            <Friend i={prefs.left > 0 ? 3 : 2} />
          </div>
        </div>
        <div className="traffic">
          <Info size={18} />
          {t(
            "الـ API العام مشترك بين الجميع وقد يبطؤ في أوقات الذروة. أضف مفتاح Gemini الخاص بك لتجاوز الانتظار وحدّ الاستخدام اليومي.",
            "The shared API can slow down at peak times. Use your own Gemini key to skip the queue and PsychoAI’s daily limit.",
          )}
        </div>
      </section>
      <section className="pref-card">
        <h2>{t("محرك الذكاء الاصطناعي", "AI provider")}</h2>
        <p>
          {t(
            "اختر محرك الذكاء الاصطناعي الذي يفضّل أن يرافق تأملاتك ومحادثاتك.",
            "Choose which AI engine powers your reflections and chat.",
          )}
        </p>
        {providers.map(([id, Icon, title, description, status]) => (
          <div
            key={id}
            className="provider"
            data-active={prefs.provider === id}
          >
            <label>
              <span className={"pref-symbol " + id}>
                <Icon size={21} />
              </span>
              <span className="pref-copy">
                <b>{title}</b>
                <small>{description}</small>
              </span>
              <span className={"pref-tag " + id}>
                {id === "personal" ? <Sparkles size={13} /> : <i />}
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
                  <KeyDrawer
                    key={prefs.provider}
                    prefs={prefs}
                    change={change}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </section>
    </>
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
function Chat({ prefs, change }: Common) {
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
            "اختر كيف تود متابعة التأمل في كل تدوينة.",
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
                        "تابع الحديث مع Gemini في نفس التدوينة.",
                        "Reply to Gemini and return to the same thread in each entry.",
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
            "How would you like Gemini to respond?",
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
function AppColor({
  prefs,
  change,
  followDevice,
}: Common & { followDevice: () => void }) {
  const { t } = usePage();
  const colors = [
    ["periwinkle", t("بنفسجي", "Periwinkle")],
    ["ocean", t("محيطي", "Ocean")],
    ["sage", t("مريمي", "Sage")],
    ["rose", t("وردي", "Rose")],
    ["apricot", t("مشمشي", "Apricot")],
    ["device", t("الجهاز", "Device")],
  ] as const;
  return (
    <fieldset className="color-choices">
      <legend>{t("لون التطبيق", "App color")}</legend>
      <div dir="ltr">
        {colors.map(([color, label]) => (
          <label key={color} data-color={color}>
            <input
              type="radio"
              name="app-color"
              value={color}
              checked={prefs.color === color}
              onChange={() => {
                if (color === "device") followDevice();
                change({ color });
              }}
            />
            <span>
              {prefs.color === color ? (
                <Check size={17} strokeWidth={2.7} />
              ) : color === "device" ? (
                <Smartphone size={17} />
              ) : null}
            </span>
            {label}
          </label>
        ))}
      </div>
      {prefs.color === "device" && (
        <small className="device-note">
          {CSS.supports("color", "AccentColor")
            ? t(
                "نستخدم اللون الذي يتيحه المتصفح. قد يختلف عن ألوان خلفية جهازك.",
                "Uses the accent your browser shares. It may differ from your wallpaper colors.",
              )
            : t(
                "لا يتيح هذا المتصفح لون الجهاز، لذا نستخدم البنفسجي مع مظهر الجهاز.",
                "This browser doesn’t share a device accent. Periwinkle is used instead.",
              )}
        </small>
      )}
    </fieldset>
  );
}

function CustomColors({ prefs, change }: Common) {
  const { t } = usePage();
  const [draft, edit] = useState<string | null>(null);
  const hex = draft === null ? null : parseColor(draft);
  const duplicate = hex && prefs.customColors.includes(hex);
  useLayoutEffect(() => {
    if (!hex) return;
    applyColor(hex);
    return () => applyColor();
  }, [hex, prefs]);
  function save() {
    if (!hex) return;
    change({
      color: hex,
      customColors: duplicate
        ? prefs.customColors
        : [...prefs.customColors, hex],
    });
    edit(null);
  }
  return (
    <div className="custom-colors">
      {prefs.customColors.length > 0 && (
        <div className="saved-colors">
          {prefs.customColors.map((color) => (
            <div key={color} dir="ltr">
              <button
                aria-pressed={prefs.color === color}
                onClick={() => {
                  edit(null);
                  change({ color });
                }}
              >
                <i style={{ backgroundColor: color }} />
                {color}
                {prefs.color === color && <Check size={15} />}
              </button>
              <button
                aria-label={t("إزالة اللون ", "Remove color ") + color}
                onClick={() => {
                  edit(null);
                  change({
                    customColors: prefs.customColors.filter((c) => c !== color),
                    color: prefs.color === color ? "periwinkle" : prefs.color,
                  });
                }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
      {draft === null ? (
        <button onClick={() => edit(parseColor(prefs.color) ?? "#897EDE")}>
          <Palette size={17} />
          {t("إضافة لون مخصص", "Add custom color")}
        </button>
      ) : (
        <div
          className="color-editor"
          onKeyDown={(e) => {
            if (e.key === "Escape") edit(null);
          }}
        >
          <div className="color-fields" dir="ltr">
            <input
              type="color"
              aria-label={t("اختر لونًا", "Choose color")}
              value={hex ?? "#897EDE"}
              onChange={(e) => edit(e.target.value.toUpperCase())}
            />
            <input
              type="text"
              autoFocus
              aria-label={t("رمز اللون السداسي", "Hex color")}
              value={draft}
              placeholder="#897EDE"
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!hex}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
              }}
            />
          </div>
          <small>
            {hex
              ? t(
                  "نضبط درجات اللون لتظل الكتابة واضحة في المظهرين.",
                  "Shades adjust for readability in light and dark modes.",
                )
              : t(
                  "أدخل رمزًا سداسيًا مثل ‎#897EDE",
                  "Enter a hex color such as #897EDE.",
                )}
          </small>
          <div className="pref-row">
            <button className="primary" disabled={!hex} onClick={save}>
              {duplicate
                ? t("استخدام اللون", "Use color")
                : t("حفظ اللون", "Save color")}
            </button>
            <button onClick={() => edit(null)}>{t("إلغاء", "Cancel")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Account({
  theme: [choice, choose],
  setEnglish,
  change,
  prefs,
}: Props) {
  const { data, t, lang } = usePage();
  const [name, edit] = useState(data.name);
  const [password, toggle] = useState(false);
  const [notice, setNotice] = useState("");
  const [danger, confirm] = useState<"entries" | "account" | null>(null);
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  async function download(format: "json" | "csv") {
    wait(true);
    fail(false);
    try {
      await exportEntries(format);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="pref-card">
        <h2>
          <UserRound />
          {t("الملف الشخصي والأمان", "Profile & security")}
        </h2>
        <PictureSetting picture={prefs.picture} change={change} />
        <div className="pref-row">
          <label className="pref-copy">
            {t("اسم العرض", "Display name")}
            <input
              maxLength={60}
              dir="auto"
              value={name}
              onChange={(ev) => edit(ev.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!name.trim() || data.name === name.trim()}
            onClick={() => {
              change({ name: name.trim() });
              edit(name.trim());
            }}
          >
            {data.name === name.trim() ? <Check size={16} /> : null}
            {data.name === name.trim() ? t("محفوظ", "Saved") : t("حفظ", "Save")}
          </button>
        </div>
        <div className="pref-row">
          {t("البريد التجريبي", "Demo email")}
          <span className="pref-tag" dir="ltr">
            {data.email || "nour@example.com"}
          </span>
        </div>
        <button aria-expanded={password} onClick={() => toggle(!password)}>
          <LockKeyhole size={16} />
          {t("تغيير كلمة المرور", "Change Password")}
          <ChevronDown size={15} />
        </button>
        {password && (
          <form
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              const fields = e.currentTarget.querySelectorAll("input");
              if (fields[1].value !== fields[2].value) {
                setNotice(
                  t("كلمتا المرور غير متطابقتين", "Passwords don’t match"),
                );
                return;
              }
              e.currentTarget.reset();
              toggle(false);
              setNotice(
                t(
                  "تم التحقق من النموذج فقط. لم تتغير كلمة المرور.",
                  "Preview validated. Your password is unchanged.",
                ),
              );
            }}
          >
            <p>
              {t(
                "معاينة فقط. استخدم بيانات وهمية.",
                "Preview only. Use dummy passwords.",
              )}
            </p>
            {[
              t("كلمة المرور الحالية", "Current password"),
              t("كلمة المرور الجديدة", "New password"),
              t("تأكيد كلمة المرور", "Confirm new password"),
            ].map((label, i) => (
              <label key={i}>
                {label}
                <input
                  type="password"
                  required
                  autoComplete="off"
                  minLength={i ? 8 : 1}
                />
              </label>
            ))}
            <button className="primary">
              {t("تحقق من النموذج", "Validate preview")}
            </button>
          </form>
        )}
        <div role="status">{notice}</div>
      </section>
      <section className="pref-card">
        <h2>
          <SlidersHorizontal />
          {t("تفضيلات التطبيق", "App preferences")}
        </h2>
        <div className="pref-row">
          {t("اللغة", "Language")}
          <LanguagePill english={lang === "en"} setLanguage={setEnglish} />
        </div>
        <div className="pref-row">
          {t("المظهر", "Theme")}
          <div className="theme-choices" dir="ltr">
            {choices.map(({ id, icon: Icon, ...text }) => (
              <button
                key={id}
                aria-pressed={id === choice}
                onClick={() => choose(id)}
              >
                <Icon size={16} />
                {text[lang]}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="leaf-switch"
          role="switch"
          aria-checked={prefs.fallingLeaves}
          onClick={() => change({ fallingLeaves: !prefs.fallingLeaves })}
        >
          {t("تساقط الأوراق", "Falling leaves")}
          <span aria-hidden="true" />
        </button>
        <NatureControls />
        <AppColor
          prefs={prefs}
          change={change}
          followDevice={() => choose("system")}
        />
        <CustomColors key={prefs.color} prefs={prefs} change={change} />
        <a className="licenses-link" href="/licenses" target="_blank" rel="noopener noreferrer">
          {t("التراخيص والمساهمون", "Licenses & credits")} <ArrowUpRight size={16} />
        </a>
      </section>
      <section className="pref-card">
        <h2>
          <Download />
          {t("تصدير جميع تدويناتي", "Export All Entries")}
        </h2>
        <p>
          {t(
            "يشمل التدوينات والمحادثات وسلة المحذوفات في هذا المتصفح. اختر JSON لحفظ الصور والتنسيق.",
            "Includes this browser’s entries, conversations and trash. Choose JSON to include images and formatting.",
          )}
        </p>
        <div className="pref-row">
          {(["json", "csv"] as const).map((format) => (
            <button
              key={format}
              disabled={busy}
              onClick={() => download(format)}
            >
              <Download size={16} />
              {format.toUpperCase()}
            </button>
          ))}
        </div>
        {error && <div role="alert">{t("تعذّر التصدير", "Export failed")}</div>}
      </section>
      <section className="pref-card danger">
        <h2>
          <Trash2 />
          {t("منطقة الخطر", "Danger zone")}
        </h2>
        <p>
          {t(
            "مسح التدوينات دائم في هذا المتصفح. حذف الحساب تجريبي فقط.",
            "Deleting entries permanently clears this browser’s journal. Account deletion is a preview only.",
          )}
        </p>
        <div className="pref-row">
          <button onClick={() => confirm("entries")}>
            {t("مسح جميع التدوينات", "Delete All Entries")}
          </button>
          <button onClick={() => confirm("account")}>
            {t("حذف الحساب نهائيًا", "Delete Account")}
          </button>
        </div>
        {danger && (
          <Confirmation
            entries={danger === "entries"}
            close={() => confirm(null)}
            done={() => {
              setNotice(
                danger === "entries"
                  ? t(
                      "تم مسح تدوينات هذا المتصفح.",
                      "This browser’s journal has been cleared.",
                    )
                  : t(
                      "معاينة فقط. حسابك لم يُحذف.",
                      "Preview complete. Your account is unchanged.",
                    ),
              );
              confirm(null);
              window.scrollTo(0, 0);
            }}
          />
        )}
      </section>
    </>
  );
}
function Confirmation({
  entries,
  close,
  done,
}: {
  entries: boolean;
  close: () => void;
  done: () => void;
}) {
  const { t } = usePage();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [typed, set] = useState("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const word = t("حذف", "DELETE");
  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirmation-title"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else close();
      }}
    >
      <h2 id="confirmation-title">
        {entries
          ? t("مسح جميع التدوينات؟", "Delete all entries?")
          : t("حذف الحساب نهائيًا؟", "Delete account?")}
      </h2>
      <p>
        {entries
          ? t(
              "ستفقد كل التدوينات والصور والمحادثات وسلة المحذوفات في هذا المتصفح نهائيًا.",
              "This permanently removes all entries, photos, conversations and trash in this browser. You can’t undo this.",
            )
          : t(
              "معاينة فقط. لن يتم حذف الحساب أو البيانات.",
              "Preview only. Your account and data will stay intact.",
            )}
      </p>
      <label>
        {t("اكتب حذف للتأكيد", "Type DELETE to confirm")}
        <input
          value={typed}
          onChange={(e) => set(e.target.value)}
          autoComplete="off"
        />
      </label>
      <div className="pref-row">
        <button disabled={busy} onClick={close}>
          {t("إلغاء", "Cancel")}
        </button>
        <button
          className="primary"
          disabled={busy || typed !== word}
          onClick={async () => {
            wait(true);
            try {
              if (entries) await clearPages();
              done();
            } catch {
              wait(false);
              fail(true);
            }
          }}
        >
          {entries
            ? t("مسح نهائي", "Delete permanently")
            : t("تأكيد المعاينة", "Confirm preview")}
        </button>
      </div>
      {error && (
        <div role="alert">
          {t(
            "تعذر المسح. حاول مجددًا.",
            "Couldn’t clear the journal. Try again.",
          )}
        </div>
      )}
    </dialog>
  );
}
