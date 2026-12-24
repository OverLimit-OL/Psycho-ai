import { type ReactNode, useState } from "react";
import {
  ArrowDown,
  BookLock,
  ChevronDown,
  FileDown,
  Leaf,
  Send,
  Sparkles,
  Sunrise,
  Quote,
} from "lucide-react";
import type { Translator } from "./model";
export const stress = [5, 3, 6, 4, 2, 3, 2];

export type Copy = {
  t: Translator;
  copy?: (ar: string, en: string) => ReactNode;
};

export function Insight({ t }: Copy) {
  return (
    <aside
      className="insight"
      aria-label={t("مثال توضيحي لتحليل Gemini", "Sample Gemini reflection")}
    >
      <div className="insight-title">
        <Sparkles size={17} />
        {t("تحليل Gemini الذكي", "Gemini reflection")}
        <small>{t("مثال", "Sample")}</small>
      </div>
      <p>
        {t(
          "يبدو أن المشي بصحبة صديق أعطاك استراحة من التفكير... ما رأيك أن تخصص عشر دقائق للمشي غداً؟",
          "A walk with a friend gave you a break from thinking about the meeting. Could you set aside ten minutes to walk tomorrow?",
        )}
      </p>
      <Moods t={t} />
    </aside>
  );
}

export function Moods({ t, reflect = false }: Copy & { reflect?: boolean }) {
  return (
    <div className="moods">
      {reflect && (
        <span className="warm">
          <Sunrise size={15} />
          {t("قلق صباحي", "Morning anxiety")}
        </span>
      )}
      <span className="calm">
        <Leaf size={14} />
        {t("هدوء", "Calm")}
      </span>
      {!reflect && (
        <span>
          <Sparkles size={14} />
          {t("تواصل", "Connection")}
        </span>
      )}
    </div>
  );
}

export function Review({ t }: Copy) {
  const [before, after] = stress.slice(2, 4);
  return (
    <>
      <div className="comparison">
        {[before, after].map((score, i) => (
          <div key={i}>
            <span>
              {i === 0
                ? t("الإثنين، قبل الاجتماع", "Monday, before")
                : t("الثلاثاء، بعد الاجتماع", "Tuesday, after")}
            </span>
            <bdi dir="ltr">{score}/10</bdi>
            <div className="track">
              <i style={{ width: score * 10 + "%" }} />
            </div>
          </div>
        ))}
      </div>
      <span className="delta">
        <ArrowDown size={16} />
        {t("تحسن بمقدار درجتين", "2-point improvement")}
      </span>
    </>
  );
}

// Little stationery illustrations for the Playful privacy section.
function PrivacyArt({ index }: { index: number }) {
  return (
    <svg
      className="privacy-art"
      viewBox="0 0 132 104"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ellipse
        cx="67"
        cy="94"
        rx="33"
        ry="4"
        fill="currentColor"
        opacity=".1"
        stroke="none"
      />
      {index === 0 ? (
        <>
          <path
            d="M9 79C42 97 43 59 24 67S27 96 50 79"
            strokeDasharray="4 7"
            strokeWidth="2.5"
          />
          <g transform="rotate(-9 68 50)">
            <path d="M56 55L55 74L72 64Z" fill="#6399dc" />
            <path
              d="M23 37Q18 34 27 32L110 17Q116 16 113 23L77 83Q74 89 70 82L63 58L55 74L56 55Z"
              fill="#fffaf0"
            />
            <path d="M56 55L112 18L63 58L55 74Z" fill="#93d1fa" />
            <path d="M77 55l-1 2m10 2-1 2M74 62q1 6 6 3" strokeWidth="3.4" />
          </g>
          <path d="M34 11l5 8M22 20l8 3" />
        </>
      ) : index === 1 ? (
        <>
          <g transform="rotate(-7 66 50)">
            <rect x="32" y="15" width="64" height="73" rx="11" fill="#fffaf0" />
            <path
              d="M32 78V23Q32 11 44 11H90Q96 11 96 17V66Q96 71 91 71H43Q33 71 32 81Z"
              fill="#9adfc5"
            />
            <path d="M45 12V70M47 79H85" />
            <path d="M60 35v3m19-3v3m-14 4q4 7 9 0" strokeWidth="4" />
            <path d="M86 62V55a10 10 0 0 1 20 0v7" strokeWidth="5" />
            <rect x="79" y="60" width="34" height="27" rx="7" fill="#ffe48b" />
            <path d="M96 71v6" strokeWidth="5" />
          </g>
          <path d="M107 18l5-7m0 16 9-2" />
        </>
      ) : (
        <>
          <g transform="rotate(7 66 55)">
            <path
              d="M23 43Q22 37 30 37H50L59 44H102Q108 44 108 52V78Q108 87 98 87H33Q23 87 23 77Z"
              fill="#ff997a"
            />
            <rect x="44" y="10" width="51" height="63" rx="8" fill="#fffaf0" />
            <path d="M70 20V41M61 33L70 42L79 33" strokeWidth="4" />
            <path
              d="M23 56Q20 50 30 50H104Q114 50 111 59L105 81Q103 88 96 88H36Q29 88 28 81Z"
              fill="#ffc2a5"
            />
            <path d="M54 65v3m24-3v3m-17 3q5 7 10 0" strokeWidth="4" />
          </g>
          <path d="M110 18l4-8m1 15 9-3" />
        </>
      )}
    </svg>
  );
}

export function Privacy({ t, copy = t, playful }: Copy & { playful: boolean }) {
  const pillars = [
    [
      Send,
      copy("تحليل عند الطلب فقط", "Analysis on request"),
      copy(
        "لا يُرسل أي نص إلى Gemini إلا عندما تطلب التحليل بنفسك. عندها تُرسل تدوينتك وتفاصيل يومك.",
        "Only when you request analysis does PsychoAI send your entry and check-in details to Gemini.",
      ),
    ],
    [
      BookLock,
      copy("محفوظة في حسابك", "Saved in your account"),
      copy(
        "تدويناتك ونتائجك تبقى في سجلّك الخاص. مسوّدة التجربة لا تُضاف إليه.",
        "Your entries and reflections stay in your journal history. The practice draft stays out of it.",
      ),
    ],
    [
      FileDown,
      copy("تحكّم كامل وحذف فوري", "Export or delete"),
      copy(
        "يمكنك تصدير بياناتك بصيغة CSV أو حذف حسابك وسجلّك بالكامل من الإعدادات في أي وقت.",
        "Download a CSV from History or delete your account and journal together in Settings at any time.",
      ),
    ],
  ] as const;
  return (
    <section id="data">
      <h2 dir={t("rtl", "ltr")}>
        {copy("أين تذهب كلماتي؟", "Where do my words go?")}
      </h2>
      <div className="pillars">
        {pillars.map(([Icon, title, body], i) => (
          <div key={i}>
            {playful ? (
              <PrivacyArt index={i} />
            ) : (
              <Icon size={29} strokeWidth={1.55} />
            )}
            <h3 dir={t("rtl", "ltr")}>{title}</h3>
            <p dir={t("rtl", "ltr")}>{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FaqEntry({
  question,
  answer,
  index,
}: {
  question: ReactNode;
  answer: ReactNode;
  index: number;
}) {
  const [open, setOpen] = useState(false);
  const id = "answer-" + index;
  return (
    <div className="question">
      <h3>
        <button
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {question}
          <ChevronDown size={21} />
        </button>
      </h3>
      <div className="answer" id={id} aria-hidden={!open}>
        <div>
          <p>{answer}</p>
        </div>
      </div>
    </div>
  );
}

export function Example({ index, t, copy = t }: Copy & { index: number }) {
  const examples = [
    [
      copy(
        "تمنّيت لو طال فطورنا اليوم. كنّا نضحك على قصص قديمة، ولم ينظر أحد إلى ساعته.",
        "I wish breakfast had lasted longer. We were laughing over old stories and nobody checked the time.",
      ),
      copy(
        "يبدو أن أكثر ما أحببته هو أنكم لم تكونوا على عجلة. هل تودّ أن تدعوهم لفطور آخر بلا موعد محدّد للمغادرة؟",
        "It sounds like having time together without rushing mattered to you. Would you like to plan another breakfast with no fixed end time?",
      ),
    ],
    [
      copy(
        "ظللت أفكر في اجتماع الغد حتى بعد وصولي إلى البيت.",
        "I kept thinking about tomorrow’s meeting after I got home.",
      ),
      copy(
        "يبدو أن الاجتماع أخذ مساحة من وقت راحتك. ما السؤال الوحيد الذي تودّ الاستعداد له قبل الغد؟",
        "The meeting seems to have followed you into your evening. What one question would you like to prepare for tomorrow?",
      ),
    ],
    [
      copy(
        "كنت منزعجًا حتى خرجت إلى الشرفة وسقيت النباتات.",
        "I felt tense until I stepped onto the balcony to water the plants.",
      ),
      copy(
        "تغيّر شعورك حين خرجت إلى الشرفة. ما الذي لاحظته أولًا، الهواء أم انشغالك بالنباتات؟",
        "Something shifted on the balcony. What did you notice first, the fresh air or the change in what you were doing?",
      ),
    ],
    [
      copy(
        "أتمنى أن أتذكر غدًا أنني أنهيت أصعب جزء اليوم.",
        "I hope tomorrow I remember I finished the hardest part today.",
      ),
      copy(
        "ما رأيك أن تترك لنفسك جملة تذكّرك بما أنجزته، بجوار أول مهمة للغد؟",
        "Would you like to leave a note about what you finished alongside tomorrow’s first task?",
      ),
    ],
    [
      copy(
        "مررت بمقهانا القديم وافتقدت صديقتي التي سافرت.",
        "I passed our old café and missed my friend who moved away.",
      ),
      copy(
        "يبدو أن المكان أعاد إليك ذكرياتكما. أيّ ذكرى تودّين مشاركتها معها؟",
        "The café seems to bring back memories of your time together. Which one would you like to share with her?",
      ),
    ],
  ];
  return (
    <div className="example-copy" key={index}>
      <strong>
        <Quote size={16} />
        {t("تدوينة افتراضية", "Example entry")}
      </strong>
      <p>{examples[index][0]}</p>
      <strong>
        <Sparkles size={16} />
        {copy(
          "مثال توضيحي فقط، لم تُحلّل مسوّدتك",
          "Illustration only. Your draft wasn’t analyzed.",
        )}
      </strong>
      <p>{examples[index][1]}</p>
    </div>
  );
}
