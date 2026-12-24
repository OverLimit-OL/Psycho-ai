import {
  useId,
  type ReactNode,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { MotionScene } from "./Cover";
import { PencilLine, Check } from "lucide-react";
import type { Translator } from "./model";
import "./play.css";

// One closed curve per character, with separate expressions and gestures.
const cast = [
  {
    light: "#b4dcff",
    shade: "#79aeef",
    body: "M96 33C86 53 39 78 40 118C42 184 163 180 160 113C159 85 135 63 111 33Q103 20 96 33Z",
    eyes: { y: 115, rx: 4.6, ry: 6 },
    face: "M70 103q7 1 12-5m36 0q5 6 12 5M92 136q8-8 16 0",
    extra: "M51 42q-11 9-14 18m-2-29-12 14",
    arms: "M49 117q-19 9-16 26m117-26q19 9 16 26",
  },
  {
    light: "#ffb8a1",
    shade: "#fc8279",
    body: "M72 50C76 20 111 14 119 48C144 24 169 51 151 77C186 72 192 109 162 118C188 142 154 171 134 156Q104 175 72 158C44 173 19 149 37 124C7 112 21 78 47 81C23 55 50 30 72 50Z",
    eyes: { y: 108, rx: 4.6, ry: 7.5 },
    face: "M69 92l12 4m38 0 12-4M88 128q4-7 9 0t9 0 8 0",
    extra: "M149 23c32-25 37 15 15 8s5-32 26-20",
    arms: "M37 114q-18-4-20-24m148 26q17-6 18-26",
  },
  {
    light: "#d8ccff",
    shade: "#aba0fa",
    body: "M46 161C-4 145 11 86 48 86C49 33 119 23 135 66C169 54 186 84 173 105C209 131 169 172 137 162Q94 173 46 161Z",
    eyes: { y: 113, rx: 6, ry: 3.6 },
    extra: "M148 35h11l-10 12h12m5-36h17l-16 20h18",
    arms: "M34 135q-5 15 10 20m123-20q5 15-10 20",
  },
  {
    light: "#bce8cb",
    shade: "#73c7a6",
    body: "M101 52C143 50 169 87 171 122C173 156 145 167 98 166S25 157 29 119C33 81 61 54 101 52Z",
    eyes: { y: 103, rx: 4.6, ry: 6 },
    face: "M91 119q9 10 18 0",
    extra: "",
    arms: "M44 124q9 17 30 12m82-12q-9 17-30 12",
  },
  {
    light: "#ffe98b",
    shade: "#ffbc46",
    body: "M79 48C77 13 124 12 123 48C146 18 178 50 153 74C191 68 196 114 159 115C191 134 162 171 136 147C142 173 112 181 100 158C87 182 58 172 64 147C36 170 10 134 41 115C4 114 9 68 47 74C22 49 55 19 79 48Z",
    eyes: { y: 90, rx: 4.6, ry: 7.5 },
    extra: "M162 31l8-14m5 25 14-5M41 30l-8-12",
    arms: "M34 113Q12 109 9 84m157 29q22-4 25-29",
  },
];
function MoodEyes({ i, account }: { i: number; account: boolean }) {
  const { y, rx, ry } = cast[i].eyes;
  return (
    <g transform={`translate(0 ${y})`}>
      <g className="eyes-open">
        <g className="pupil" fill="#302641" stroke="none">
          {[76, 124].map((x) => (
            <ellipse key={x} cx={x} rx={rx} ry={ry} />
          ))}
        </g>
      </g>
      {account && (
        <path
          className="eyes-shut"
          d={
            i === 4
              ? "M67 4q9-14 18 0m30 0q9-14 18 0"
              : "M68 0q8 9 16 0m32 0q8 9 16 0"
          }
        />
      )}
    </g>
  );
}
export function Friend({
  i,
  account = false,
}: {
  i: number;
  account?: boolean;
}) {
  const m = cast[i],
    id = "mood-" + useId();
  return (
    <svg
      className="friend"
      aria-hidden="true"
      viewBox="0 0 200 200"
      fill="none"
      stroke="#302641"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <radialGradient id={id} cx=".37" cy=".21" r=".85">
          <stop stopColor={m.light} />
          <stop offset="1" stopColor={m.shade} />
        </radialGradient>
      </defs>
      <ellipse
        cx="100"
        cy="186"
        rx="54"
        ry="6"
        stroke="none"
        fill="currentColor"
        opacity=".08"
      />
      <g className="buddy">
        <path
          d={
            i === 4
              ? "M77 143q-8 38-31 22m76-21 9 38 11-1"
              : "M80 143l-4 39h-9m52-39 5 39h9"
          }
          strokeWidth="6"
          className="feet"
        />
        <path d={m.extra} stroke={m.shade} strokeWidth="5" />
        {i === 3 && (
          <path
            fill="#64ba85"
            stroke="none"
            d="M99 66Q95 61 97 48C63 49 57 31 57 18Q96 14 100 41Q105 7 143 8Q146 41 104 47L105 66Z"
          />
        )}
        <path d={m.body} fill={"url(#" + id + ")"} stroke="none" />
        <path d={m.body} fill="url(#grain)" opacity=".13" stroke="none" />
        <g className="expression">
          {[66, 134].map((x) => (
            <ellipse
              key={x}
              cx={x}
              cy={[127, 120, 127, 117, 108][i]}
              rx="10"
              ry="5.8"
              fill="#f46f6f"
              opacity=".43"
              stroke="none"
            />
          ))}
          <MoodEyes i={i} account={account} />
          {m.face && <path d={m.face} />}
          {i === 2 && (
            <ellipse
              cx="100"
              cy="130"
              rx="5"
              ry="7"
              fill="#302641"
              stroke="none"
            />
          )}
          {i === 4 && (
            <>
              <path
                fill="#39243d"
                d="M86 105Q100 108 114 105C111 130 89 130 86 105Z"
              />
              <path
                d="M92 119q9-7 16 0-8 8-16 0"
                fill="#ff8c87"
                stroke="none"
              />
            </>
          )}
        </g>
        <path d={m.arms} strokeWidth="5" />
      </g>
    </svg>
  );
}

const mobile = matchMedia("(max-width: 720px)");
function subscribeToWidth(update: () => void) {
  mobile.addEventListener("change", update);
  return () => mobile.removeEventListener("change", update);
}

export function Play({
  t,
  choose,
  selected,
  english,
  prompt,
}: {
  t: Translator;
  choose: (n: number) => void;
  english: boolean;
  prompt: string;
  selected: number | null;
}) {
  const dir = english ? "ltr" : "rtl";
  const isMobile = useSyncExternalStore(subscribeToWidth, () => mobile.matches);
  const names = [
    t("حزين", "Sad"),
    t("متوتّر", "Anxious"),
    t("مرهق", "Tired"),
    t("هادئ", "Calm"),
    t("سعيد", "Happy"),
  ];
  return (
    <section className="checkin">
      {!isMobile && <MotionScene english={english} garden />}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <defs>
          <filter id="noise">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".8"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <pattern
            id="grain"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <rect width="100" height="100" filter="url(#noise)" />
          </pattern>
        </defs>
      </svg>
      <h1 dir={dir}>{t("كيف تشعر اليوم؟", "How do you feel today?")}</h1>
      <p dir={dir} aria-live="polite">
        {selected !== null
          ? prompt
          : t(
              "اختر شعورًا، وسنقترح عليك سؤالًا لتبدأ يومياتك.",
              "Pick a feeling for a writing prompt to start your journal.",
            )}
      </p>
      <div
        className="friends"
        role="group"
        aria-label={t("شعوري الآن", "My mood right now")}
      >
        {names.map((name, i) => (
          <button
            key={i}
            aria-pressed={selected === i}
            onClick={() => choose(i)}
          >
            <Friend i={i} />
            <span
              dir={dir}
              style={selected === i ? { background: cast[i].light } : undefined}
            >
              {selected === i && <Check size={15} />}
              {name}
            </span>
          </button>
        ))}
      </div>
      <div className="play-actions">
        <a className="start" href="#practice">
          <PencilLine size={20} />
          {selected === null
            ? t("جرّب الكتابة", "Try writing")
            : t("اكتب عن شعورك", "Write about it")}
        </a>
        <a dir={dir} href={document.documentElement.dataset.service==="flask"?"/guest":"/dashboard"}>
          {t("الدخول كضيف", "Continue as guest")}
        </a>
      </div>
      <small dir={dir}>
        {t(
          "١٠ استخدامات مجانية يوميًا للضيف أو استخدم مفتاحك.",
          "10 free guest uses a day, or use your own key.",
        )}
      </small>
      <svg
        className="swell"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 39Q163 -11 356 32T735 40T1104 33T1440 24V80H0Z" />
      </svg>
    </section>
  );
}

// Keep one stroke alive across the gaps between desktop links.
export function PlayNav({ children }: { children: ReactNode }) {
  const [hover, setHover] = useState<HTMLAnchorElement | null>(null);
  const [focus, setFocus] = useState<HTMLAnchorElement | null>(null);
  const [stroke, setStroke] = useState({
    transform: "",
    visible: false,
    glide: false,
  });
  const active = hover ?? focus;
  useLayoutEffect(() => {
    if (!active) {
      setStroke((previous) =>
        previous.visible
          ? { ...previous, visible: false, glide: false }
          : previous,
      );
      return;
    }
    const nav = active.parentElement!;
    function measure() {
      if (!active || !active.offsetWidth) {
        setHover(null);
        setFocus(null);
        return;
      }
      const box = active.getBoundingClientRect();
      const x = box.x - nav.getBoundingClientRect().x;
      const transform = `translateX(${x}px) scaleX(${box.width / 100})`;
      // On entry, draw directly under the target. Only travel between links.
      setStroke((previous) =>
        previous.visible && previous.transform === transform
          ? previous
          : { transform, visible: true, glide: previous.visible },
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    observer.observe(active);
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav
      className="play-nav"
      onPointerOver={(e) => {
        if (e.pointerType !== "touch" && e.target instanceof HTMLAnchorElement)
          setHover(e.target);
      }}
      onPointerLeave={() => setHover(null)}
      onFocus={(e) => {
        if (
          e.target instanceof HTMLAnchorElement &&
          e.target.matches(":focus-visible")
        ) {
          setHover(null);
          setFocus(e.target);
        }
      }}
      onBlur={() => setFocus(null)}
    >
      {children}
      <span
        aria-hidden="true"
        className="nav-stroke"
        data-visible={stroke.visible}
        data-glide={stroke.glide}
        style={{ transform: stroke.transform }}
      >
        <svg width="100" height="10" viewBox="0 0 100 10">
          <path d="M2 6 Q40 -1 93 3 Q103 4 97 6 Q49 4 6 9 Q0 9 2 6Z" />
        </svg>
      </span>
    </nav>
  );
}
