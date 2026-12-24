import { connected } from "./localAI";
import {
  BookOpen,
  ChevronDown,
  Download,
  Ghost,
  HardDrive,
  Mic,
  Settings2,
  ShieldCheck,
  MessagesSquare,
} from "lucide-react";
import { Friend } from "./Play";
import type { Translator } from "./model";

export function Information({
  privacy,
  title,
  t,
  dir,
}: {
  privacy: boolean;
  title: string;
  t: Translator;
  dir: "rtl" | "ltr";
}) {
  const topics = [
    [
      BookOpen,
      t("الكتابة واليوميات", "Writing and finding entries"),
      [
        [
          t("كيف أبدأ تدوينة؟", "How do I start an entry?"),
          t(
            "افتح يومياتي وابدأ الكتابة. تُحفظ تغييراتك تلقائيًا في هذا المتصفح. انتظر علامة الحفظ قبل إغلاق الصفحة.",
            "Open My journal and start writing. Changes save automatically in this browser. Wait for the saved indicator before closing the page.",
          ),
          "/write?new=1",
          t("تدوينة جديدة", "Start a new entry"),
        ],
        [
          t("كيف أقرأ تقويم اليوميات؟", "How do I read the calendar?"),
          t(
            "اختر يومًا لعرض التدوينات التي أنشأتها فيه. يشير الرقم الصغير إلى عددها وتعبّر الشخصيات عن المشاعر التي اخترتها.",
            "Pick a day to read entries created that day. The small badge counts entries, and the characters show the moods you chose.",
          ),
          "/calendar",
          t("فتح التقويم", "Open calendar"),
        ],
        [
          t("كيف تُحسب الإحصاءات؟", "What counts toward Insights?"),
          t(
            "نعتمد على تاريخ إنشاء التدوينة في هذا المتصفح. نحسب كلمات النص دون العنوان أو الردود الآلية. تعتمد نسب المشاعر على التدوينات التي حدّدت مزاجها فقط، وتُستبعد المحذوفات.",
            "Insights uses the local creation date. Word counts cover entry text, excluding titles and AI replies. Mood percentages use only entries with a selected mood. Trashed entries are excluded.",
          ),
          "/insights",
          t("عرض الإحصاءات", "Open Insights"),
        ],
        [
          t("أين أجد تدويناتي السابقة؟", "Where are my previous entries?"),
          t(
            "ابحث في سجل التدوينات بالعنوان أو النص، أو اعرض التدوينات المثبّتة فقط. إذا اختفت تدوينة، تأكد من استخدام المتصفح نفسه وتفقّد سلة المحذوفات في يومياتي.",
            "Search journal history by title or text, or filter by pinned entries. If an entry is missing, check the browser profile you used and the trash in My journal.",
          ),
          "/history",
          t("فتح السجل", "Open history"),
        ],
      ],
    ],
    [
      MessagesSquare,
      t("الفضفضة مع الذكاء الاصطناعي", "Talk it through"),
      [
        [
          t("كيف أحفظ محادثة؟", "How do I keep a conversation?"),
          t(
            "تُحفظ المحادثات النصية العادية في هذا المتصفح. افتح «المحادثات» لمتابعتها، أو اختر «حفظ في يومياتي» لإنشاء تدوينة مستقلة. لا تُحفظ المحادثات المؤقتة.",
            "Regular text chats are saved in this browser. Reopen one from Conversations to continue, or choose Save to My Journal to keep a separate journal copy. Temporary chats are excluded.",
          ),
          "/new-entry",
          t("ابدأ محادثة", "Start a chat"),
        ],
        [
          t("كيف أغيّر أسلوب الرد؟", "How do I change the replies?"),
          connected
            ? t(
                "اضغط اسم المحرك أعلى المحادثة لاختيار أسلوب الرد أو الاكتفاء برد واحد.",
                "Select the provider at the top of the chat to choose a response style or a single reply.",
              )
            : t(
                "اضغط اسم المحرك أعلى المحادثة لاختيار أسلوب الرد أو الاكتفاء برد واحد. الردود في هذه النسخة أمثلة محلية، ولا تتصل بخدمة ذكاء اصطناعي مباشرة.",
                "Select the provider at the top of the chat to choose a response style or a single reply. This preview uses local example replies. It does not contact a live AI service.",
              ),
          "/settings?section=chat",
          t("إعدادات المحادثة", "Chat settings"),
        ],
        [
          t("لماذا لا يعمل الميكروفون؟", "Why won’t my microphone work?"),
          t(
            "تحقق من إذن الميكروفون لهذا الموقع في متصفحك. يمكنك الاستماع إلى التسجيل قبل الإرسال. لا تتحول التسجيلات إلى نص في هذه النسخة.",
            "Check microphone permission for this site in your browser. You can listen before sending. This preview does not transcribe recordings.",
          ),
          "/new-entry",
          t("فتح المحادثة", "Open chat"),
        ],
      ],
    ],
    [
      Settings2,
      t("الإعدادات والبيانات", "Settings and data"),
      [
        [
          t("كيف أحتفظ بنسخة من يومياتي؟", "How do I back up my writing?"),
          t(
            "من الحساب والخصوصية، اختر تصدير جميع التدوينات. استخدم JSON للاحتفاظ بالصور والتنسيق أو CSV لقراءة النص في جدول.",
            "Under Account & Privacy, choose Export All Entries. Use JSON to retain images and formatting or CSV for a spreadsheet.",
          ),
          "/settings?section=account",
          t("الحساب والخصوصية", "Account & Privacy"),
        ],
        [
          t("هل أحتاج إلى مفتاح شخصي؟", "Do I need a personal key?"),
          connected
            ? t(
                "يمكنك استخدام الرصيد المشترك أو إضافة مفتاح Gemini خاص بك لهذا التبويب.",
                "Use the shared allowance or add your own Gemini key for this tab.",
              )
            : t(
                "يمكنك تجربة المحادثة دون مفتاح. لا تدخل مفتاحًا حقيقيًا هنا. تختبر هذه النسخة صيغة مفتاح وهمي فقط.",
                "You can try the chat without a key. Only use dummy keys here. This preview checks their format locally.",
              ),
          "/settings?section=ai",
          t("خيارات المحرك", "Provider options"),
        ],
      ],
    ],
  ] as const;
  const notes = [
    [
      MessagesSquare,
      t("حدود التحليل", "What the reflections mean"),
      t(
        "يعرض المخطط الأسبوعي متوسطات التحليلات المحفوظة لكل يوم. هذه المؤشرات ليست تشخيصًا.",
        "The weekly chart shows daily averages from saved reflections. These scores are not a diagnosis.",
      ),
    ],
    [
      HardDrive,
      t("ما يبقى في المتصفح", "What stays in your browser"),
      t(
        "تُحفظ تدويناتك وصورك ومحادثاتك المحفوظة في قاعدة بيانات المتصفح على هذا الجهاز. يحتفظ المتصفح أيضًا بتفضيلاتك مثل اللغة والمظهر والصوت. تبقى اختيارات المزاج على الصفحة الرئيسية خلال جلسة التبويب.",
        "This browser stores your entries, images and saved text conversations on this device. It also remembers preferences including language, theme and sound. Home mood selections last for the tab session.",
      ),
    ],
    [
      ShieldCheck,
      t("استخدام جهاز مشترك", "Using a shared device"),
      connected
        ? t(
            "يحفظ الخادم معلومات الحساب والجلسة. تبقى اليوميات الجديدة في هذا المتصفح منفصلة لكل حساب وللضيف، دون مزامنة أو تشفير إضافي. استخدم ملف متصفح خاصًا على الأجهزة المشتركة.",
            "The server stores your account and session. New journals stay in this browser, separated by account and guest profile, without cloud sync or additional encryption. Use a separate browser profile on shared devices.",
          )
        : t(
            "الحسابات في هذه النسخة تجريبية. لا توجد مزامنة سحابية أو حماية منفصلة لكل حساب أو تشفير إضافي داخل التطبيق. يمكن لمن يستخدم ملف المتصفح نفسه فتح يومياتك حتى بعد تسجيل الخروج.",
            "Accounts in this preview are simulated. There is no cloud sync, separate account storage or app-level encryption. Someone using the same browser profile can open your journal even after you sign out.",
          ),
    ],
    [
      Ghost,
      t("المحادثات المؤقتة", "Temporary chats"),
      t(
        "تبقى الرسائل في المحادثة المفتوحة فقط. تنتهي عند مغادرة الصفحة أو تحديثها أو إنهاء المحادثة. يظل عدّاد الاستخدام اليومي وتفضيلات المحادثة محفوظين.",
        "Messages stay in the open chat until you leave, reload or end it. The daily usage counter and chat preferences still persist.",
      ),
    ],
    [
      Mic,
      t("الميكروفون والذكاء الاصطناعي", "Microphone and AI"),
      connected
        ? t(
            "تبقى التسجيلات في المحادثة. عند طلب ردّ يمر النص والسياق ومفتاحك إن استخدمته عبر الخادم إلى المزوّد المختار. يُحتسب الرصيد المشترك حسب الشبكة.",
            "Recordings stay in the chat. AI requests send text, context and any personal key through the server to the selected provider. The daily allowance is shared by network.",
          )
        : t(
            "يبدأ التسجيل عند طلبك وبعد إذن المتصفح. يمكنك تشغيل الصوت داخل المحادثة فقط. لا تُرفَع التسجيلات ولا تُضاف إلى يومياتك. الردود محلية وتجريبية. يُحفظ اختيار المفتاح الشخصي دون قيمة المفتاح.",
            "Recording starts when you request it and grant browser permission. Audio plays within the chat and is neither uploaded nor saved to your journal. Replies are local examples. The app remembers your key preference without storing the key itself.",
          ),
    ],
    [
      Download,
      t("التصدير والحذف", "Export and deletion"),
      t(
        "يشمل التصدير المحادثات المحفوظة وسلة المحذوفات. احتفظ بالملفات في مكان خاص. يمسح خيار «مسح جميع التدوينات» اليوميات المحلية نهائيًا. يؤدي مسح بيانات الموقع أيضًا إلى فقدان اليوميات والتفضيلات في هذا المتصفح.",
        "Exports include saved conversations and trash. Keep downloaded files private. Delete All Entries permanently removes local journal entries. Clearing site data also removes this browser’s journal and preferences.",
      ),
    ],
  ] as const;
  return (
    <main dir={dir} className="info-page">
      <Friend i={privacy ? 3 : 4} />
      <h1>{title}</h1>
      <p>
        {privacy
          ? t(
              "كيف نتعامل مع ما تكتبه وتسجّله.",
              "How PsychoAI handles your writing and recordings.",
            )
          : t(
              "دليل سريع للكتابة والفضفضة وحفظ يومياتك.",
              "A guide to writing, chatting and keeping your journal.",
            )}
      </p>
      {privacy
        ? notes.map(([Icon, name, body]) => (
            <section key={name}>
              <h2>
                <Icon />
                {name}
              </h2>
              <p>{body}</p>
            </section>
          ))
        : topics.map(([Icon, name, items]) => (
            <section key={name}>
              <h2>
                <Icon />
                {name}
              </h2>
              {items.map(([question, answer, href, label]) => (
                <details key={question}>
                  <summary>
                    {question}
                    <ChevronDown size={18} />
                  </summary>
                  <p>{answer}</p>
                  <a href={href}>{label}</a>
                </details>
              ))}
            </section>
          ))}
      <div className="info-links">
        <a href="/settings?section=account">
          {t("الحساب والخصوصية", "Account & Privacy")}
        </a>
        <a href={privacy ? "/help" : "/privacy"}>
          {privacy ? t("المساعدة", "Help") : t("الخصوصية", "Privacy")}
        </a>
        <a href="/licenses">{t("التراخيص", "Licenses")}</a>
      </div>
    </main>
  );
}
