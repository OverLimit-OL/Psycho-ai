import { KeyRound, ShieldCheck, ChevronDown, Sun } from "lucide-react";
import { usePage } from "./model";
import { connected } from "./localAI";
import { useAvailability, usePreferences } from "./preferences";
import "./guest-access.css";

export function GuestAccess() {
  const { lang, t, data } = usePage();
  const [prefs] = usePreferences();
  const personal = prefs.provider === "personal" && prefs.keySaved;
  const available = useAvailability(
    personal ? "personal" : prefs.provider === "backup" ? "backup" : "shared",
  );
  return (
    <section className="guest-access" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="access-main">
        <span className="access-sun">
          <Sun size={23} />
        </span>
        <div className="access-summary">
          <strong>
            {personal
              ? t("مفتاح شخصي", "Personal key")
              : data.props.account
                ? t("الرصيد المشترك", "Shared allowance")
                : t("رصيد الضيف", "Guest allowance")}
            {!connected && t(" · معاينة", " · Preview")}
          </strong>
          <small>
            {personal
              ? t("استخدامك الآن من رصيد Gemini", "Using your own Gemini quota")
              : !available
                ? t(
                    "الخدمة المشتركة غير متاحة. استخدم مفتاحك.",
                    "Shared AI is unavailable. Use your own key.",
                  )
                : connected
                  ? t(
                      "يتجدّد عند منتصف الليل بتوقيت UTC",
                      "Resets at midnight UTC",
                    )
                  : t(
                      "ردود تجريبية على هذا الجهاز",
                      "Sample replies on this device",
                    )}
          </small>
        </div>
        <div className="access-count">
          <span>
            <bdi dir="ltr">{prefs.left} / 10</bdi>{" "}
            {t("متبقية اليوم", "uses left today")}
          </span>
          <div aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} data-filled={i < prefs.left} />
            ))}
          </div>
        </div>
        <a href="/settings?section=ai&key=1">
          <KeyRound size={17} />
          {personal
            ? t("إدارة المفتاح", "Manage key")
            : t("استخدم مفتاحك", "Use your own key")}
        </a>
      </div>
      <details>
        <summary>
          <ShieldCheck size={17} />
          {t(
            "كيف نحمي خصوصيتك ونحسب الاستخدام؟",
            "How privacy and daily limits work",
          )}
          <ChevronDown size={16} />
        </summary>
        <p>
          {connected
            ? t(
                "نحتفظ مؤقتًا في الذاكرة بعدّاد مرتبط برمز يومي مشتق من عنوان الشبكة لمنع إساءة الاستخدام. تتشارك الأجهزة على الشبكة نفسها الرصيد. كل طلب ناجح يُحسب مرة واحدة حتى عند تبديل الخدمة.",
                "To prevent abuse, a counter in memory uses a daily code derived from your network address. Devices on this network share the allowance. A successful request counts once, even if another provider takes over.",
              )
            : t(
                "هذه معاينة محلية. لا ترسل مفتاحًا حقيقيًا هنا.",
                "This preview runs locally. Use a dummy key here.",
              )}
        </p>
        <p>
          {t(
            "تُحفظ يومياتك في هذا المتصفح. عند طلب رد حقيقي، يمرّ النص والسياق وأي مفتاح شخصي عبر الخادم إلى مزوّد الذكاء الاصطناعي دون أن نحفظها. قد يحتفظ المزوّد بالبيانات. استخدم أمثلة غير حسّاسة فقط.",
            "Your journal is saved in this browser. For live replies, text, context and any personal key pass through our server to the AI provider. We don’t save them. Providers may retain data. Use non-sensitive examples only.",
          )}
        </p>
      </details>
    </section>
  );
}
