import { ProfileAvatar } from "./Avatar";
import type { Picture } from "./preferences";
import type { DayPeriod } from "./moodPrompts";
import { BurgerIcon, DrawerLink } from "./MobileMenu";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  BookHeart,
  ChartColumn,
  NotebookPen,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronDown,
  House,
  LogOut,
  LogIn,
  MessagesSquare,
  Settings2,
} from "lucide-react";
import { usePage } from "./model";

export function useJournalTools() {
  const { data, t } = usePage();
  if (!data.props.staticPreview) return [];
  return [
    {
      href: "/reports",
      icon: ChartColumn,
      label: t("التقارير", "Reports"),
      description: t("مراجعة أسبوعية وشهرية", "Weekly and monthly reviews"),
    },
    {
      href: "/memories",
      icon: BookHeart,
      label: t("الذكريات", "Memories"),
      description: t("استرجع لحظات من يومياتك", "Revisit past entries"),
    },
    {
      href: "/templates",
      icon: NotebookPen,
      label: t("قوالب الكتابة", "Writing templates"),
      description: t("ابدأ بتمرين موجّه", "Start a guided exercise"),
    },
  ].map((link) => ({ ...link, current: link.href === "/" + data.view }));
}

export function useJournalLinks() {
  const { t, data } = usePage();
  return [
    {
      href: "/dashboard",
      label: t("الرئيسية", "Home"),
      icon: House,
      current: data.view === "dashboard",
    },
    {
      href: data.props.staticPreview ? "/new-entry" : "/n/chat",
      label: t("فضفضة", "Talk it through"),
      icon: MessagesSquare,
      current: data.view === "new-entry",
    },
    {
      href: data.props.staticPreview ? "/write" : "/history",
      label: t("يومياتي", "My journal"),
      icon: BookOpen,
      current: [
        "write",
        "reader",
        "archive",
        "templates",
        "memories",
        "chat",
        "history",
      ].includes(data.view),
    },
    ...(data.props.staticPreview
      ? [
          {
            href: "/insights",
            label: t("الإحصاءات", "Insights"),
            icon: ChartNoAxesColumn,
            current: ["insights", "reports"].includes(data.view),
          },
          {
            href: "/calendar",
            label: t("التقويم", "Calendar"),
            icon: CalendarDays,
            current: data.view === "calendar",
          },
        ]
      : []),
  ];
}
export function JournalLinks() {
  return useJournalLinks().map(({ href, label, icon: Icon, current }) => (
    <a key={href} href={href} aria-current={current ? "page" : undefined}>
      <Icon size={18} />
      {label}
    </a>
  ));
}
const smallHeader = matchMedia("(max-width:980px)");
export function AccountMenu({ picture }: { picture: Picture }) {
  const { data, t, lang, showFlame, streak = 0 } = usePage();
  const dir = lang === "ar" ? "rtl" : "ltr";
  const tools = useJournalTools();
  const links = useJournalLinks().map((link) => ({
    ...link,
    current: link.current && !tools.some((tool) => tool.current),
  }));
  const days = streak.toLocaleString("ar-EG");
  const identity = (
    <span>
      <bdi>{data.name}</bdi>
      {streak > 0 && (
        <small className="writing-streak">
          🔥{" "}
          {t(
            streak === 1
              ? "يوم واحد"
              : streak === 2
                ? "يومان متتاليان"
                : streak <= 10
                  ? `${days} أيام متتالية`
                  : `${days} يومًا متتاليًا`,
            `${streak}-day streak`,
          )}
        </small>
      )}
    </span>
  );
  const signOut =
    data.props.liveAI && !data.props.account
      ? {
          href: "/login",
          label: t("تسجيل الدخول", "Sign in"),
          icon: LogIn,
        }
      : {
          href: "/logout",
          label: t("تسجيل الخروج", "Sign out"),
          icon: LogOut,
        };
  const settings = {
    href: "/settings",
    label: t("الإعدادات", "Settings"),
    icon: Settings2,
  };
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(smallHeader.matches);
  useEffect(() => {
    function resize() {
      setMobile(smallHeader.matches);
      setOpen(false);
    }
    smallHeader.addEventListener("change", resize);
    return () => smallHeader.removeEventListener("change", resize);
  }, []);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!panel.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <div
      ref={panel}
      className="desk-account"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className={mobile ? "menu profile-toggle" : "profile-toggle"}
        aria-label={
          mobile
            ? open
              ? t("إغلاق القائمة", "Close menu")
              : t("القائمة", "Menu")
            : t("قائمة الحساب والتنقل", "Account and navigation")
        }
        aria-expanded={open}
        aria-controls={open ? "desk-options" : undefined}
        onClick={() => setOpen(!open)}
      >
        {mobile ? (
          showFlame ? (
            <>
              <ProfileAvatar picture={picture} />
              <span className="fire-menu">
                <BurgerIcon />
              </span>
            </>
          ) : (
            <BurgerIcon />
          )
        ) : (
          <>
            <ProfileAvatar picture={picture} />
            <ChevronDown size={15} />
          </>
        )}
      </button>
      {open &&
        (mobile ? (
          <nav
            id="desk-options"
            className="drawer"
            aria-label={t("القائمة", "Menu")}
            onClick={() => setOpen(false)}
          >
            <strong dir={dir}>
              <ProfileAvatar picture={picture} />
              {identity}
            </strong>
            {[...links, ...tools, settings].map((link) => (
              <DrawerLink key={link.href} dir={dir} {...link} />
            ))}
            <a className="login" href={signOut.href} dir={dir}>
              {signOut.label}
            </a>
          </nav>
        ) : (
          <div id="desk-options" dir={dir} onClick={() => setOpen(false)}>
            <strong>
              <ProfileAvatar picture={picture} />
              {identity}
            </strong>
            {[...tools, settings, signOut].map(
              ({ href, icon: Icon, label }) => (
                <a
                  key={href}
                  href={href}
                  aria-current={href === "/" + data.view ? "page" : undefined}
                >
                  <Icon size={18} />
                  {label}
                </a>
              ),
            )}
          </div>
        ))}
    </div>
  );
}

export function Binding() {
  return (
    <div className="spiral" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <svg key={i} width="46" height="22" viewBox="0 0 46 22" fill="none">
          <g fill="var(--hole)" stroke="var(--rim)" strokeWidth="1.4">
            <circle cx="9" cy="14" r="5" />
            <circle cx="37" cy="14" r="5" />
          </g>
          <path
            d="M9 15C10 2 36 2 37 15"
            stroke="var(--hole)"
            opacity=".4"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M9 13C10 1 36 1 37 13"
            stroke="var(--wire)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M13 7Q23 1 33 7"
            stroke="var(--shine)"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}

export function DeskPencil() {
  return (
    <>
      <path d="M-16-145h32v115L0 0l-16-30Z" fill="#ffdf87" />
      <path d="M-16-32Q-8-41 0-32Q8-41 16-32L0 0Z" fill="#ffebcf" />
      <path d="M-6-11H6L0 0Z" fill="#332c54" />
      <path d="M0-33v-90" />
      <rect x="-16" y="-159" width="32" height="34" rx="10" fill="#ffac99" />
      <rect x="-17" y="-132" width="34" height="12" rx="3" fill="#c2beff" />
    </>
  );
}
export function JournalSky({ period }: { period: DayPeriod }) {
  return (
    <div className="journal-sky" data-period={period} aria-hidden="true">
      <svg
        className="horizon"
        viewBox="0 0 1600 500"
        preserveAspectRatio="none"
      >
        <path
          fill="var(--ridge)"
          d="M0 110C112 80 124 260 308 169S542 50 696 122S908 239 1060 140S1300 260 1430 145Q1534 54 1600 85V500H0Z"
        />
        <path
          fill="var(--valley)"
          d="M0 214C132 206 145 66 343 136S632 250 800 158S1223 56 1394 177Q1501 265 1600 164V500H0Z"
        />
        <path
          fill="var(--meadow)"
          d="M0 192C137 196 208 374 407 272S815 213 1004 298S1402 323 1600 250V500H0Z"
        />
        <path
          fill="var(--bg-canvas)"
          d="M0 392C126 359 160 303 294 304S626 407 825 367S1251 296 1399 358Q1521 404 1600 348V520H0Z"
        />
      </svg>
      <svg
        className="pocket-hills"
        viewBox="0 0 400 170"
        preserveAspectRatio="none"
      >
        <path
          fill="var(--cloud)"
          opacity=".75"
          d="M135 37Q137 31 150 31C155 11 184 12 190 29Q207 25 212 37Z"
        />
        <path
          fill="var(--ridge)"
          d="M0 78C55 42 72 102 141 75S224 28 289 68S371 62 400 54V180H0Z"
        />
        <path
          fill="var(--valley)"
          d="M0 60C62 49 110 132 193 92S312 74 400 98V180H0Z"
        />
        <path
          fill="var(--meadow)"
          d="M0 103C76 74 103 91 177 117S314 83 400 71V180H0Z"
        />
        <path
          fill="var(--bg-canvas)"
          d="M0 132Q88 105 217 139T400 125V180H0Z"
        />
      </svg>
      <svg className="morning" viewBox="0 0 240 240">
        <g className="daylight">
          <circle cx="105" cy="112" r="80" fill="#fff1be" opacity=".35" />
          <circle cx="105" cy="112" r="61" fill="#ffe2a1" />
          <circle cx="105" cy="112" r="50" fill="var(--sun)" />
        </g>
        <g className="moonlight">
          <circle cx="105" cy="112" r="80" fill="#b7adff" opacity=".07" />
          <path
            d="M122 57A57 57 0 1 0 160 133A51 51 0 0 1 122 57"
            fill="#ffedc1"
          />
        </g>
        <path
          fill="var(--cloud)"
          d="M-16 169Q-2 145 21 151C26 109 82 103 96 144Q119 133 133 158Q161 156 161 170Z"
        />
        <path
          fill="var(--cloud)"
          opacity=".72"
          d="M124 193Q129 181 144 183C146 162 180 161 183 182Q198 179 205 193Z"
        />
        <path
          className="sky-birds"
          d="M146 78q10-3 17 7q2-11 14-14m1-17q7-1 12 5q2-8 10-10"
          fill="none"
          stroke="var(--bird)"
          strokeLinecap="round"
          strokeWidth="4"
        />
      </svg>
      <svg className="voyage" viewBox="0 0 240 280">
        <path
          fill="var(--cloud)"
          d="M76 162Q76 145 97 143Q110 101 146 121C163 71 221 81 225 132Q238 138 240 162Z"
        />
        <SkyDetail period={period} />
      </svg>
    </div>
  );
}

function SkyDetail({ period }: { period: DayPeriod }) {
  switch (period) {
    case "morning":
      return (
        <>
          <g className="far-balloon" transform="translate(190 68) scale(.82)">
            <path
              d="M16 45C14 38 1 31 1 18A18 18 0 0 1 37 18C37 31 24 38 22 45Z"
              fill="#6faac2"
            />
            <path
              d="M17 45C15 34 6 18 19 0C32 18 23 34 21 45Z"
              fill="#fff6ce"
            />
            <rect x="15" y="48" width="8" height="6" rx="2" fill="#936352" />
          </g>
          <g className="balloon">
            <path
              d="M85 178l9 37m34-37-9 37m-13-31v28"
              stroke="#685078"
              strokeWidth="3"
              fill="none"
            />
            <path
              className="burner"
              d="M100 192Q107 184 113 192Q114 200 106 204Q99 201 100 192"
              fill="#ffad40"
            />
            <path fill="#bb785b" d="M90 211h33l-3 20q-1 6-7 6H99q-6 0-6-6Z" />
            <path
              d="M94 222H119M95 229H118M101 216L103 236M111 216L110 236"
              stroke="#854c45"
              strokeWidth="2"
              opacity=".62"
            />
            <rect x="87" y="208" width="39" height="8" rx="4" fill="#edab72" />
            <path
              d="M83 185C79 161 33 141 33 92A73 73 0 0 1 179 92C179 141 133 161 129 185Z"
              fill="#9385db"
            />
            <path
              d="M90 185C82 154 56 135 56 92Q56 26 106 19Q156 26 156 92C156 135 130 154 122 185Z"
              fill="#ffe7bb"
            />
            <path
              d="M100 185C97 151 86 136 86 92Q86 34 106 19Q126 34 126 92C126 136 115 151 112 185Z"
              fill="#f38f78"
            />
            <path
              d="M106 19A73 73 0 0 1 179 92C179 141 133 161 129 185H83C80 168 56 155 44 131C104 159 165 93 106 19Z"
              fill="#462875"
              opacity=".12"
            />
            <path
              d="M34 101Q52 137 76 109Q106 150 136 109Q158 137 178 101"
              fill="none"
              stroke="#ffe6a9"
              strokeWidth="3"
            />
            <path d="M76 110l-6 18h12ZM136 110l-6 18h12Z" fill="#ffb559" />

            <path
              d="M63 52Q54 62 52 75"
              stroke="#fffbef"
              strokeWidth="6"
              strokeLinecap="round"
              opacity=".68"
            />
            <rect x="81" y="181" width="50" height="9" rx="4" fill="#69579d" />
          </g>
        </>
      );
    case "dawn":
      return (
        <>
          <path
            d="M-148 385L66 103Q71 97 76 103L282 390V650H-148Z"
            fill="var(--ridge)"
          />
          <path
            d="M44 133L66 103Q71 97 76 103L100 134L77 124L67 133L58 125Z"
            fill="#fff1dd"
          />
          <path
            d="M-120 435L154 74Q160 66 166 74L380 390V650H-120Z"
            fill="var(--valley)"
          />
          <path
            d="M116 123L154 74Q160 66 166 74L197 117L173 110L161 127L144 111Z"
            fill="#fff6e9"
          />
          <path
            d="M160 71L155 131L185 169L180 207L292 284Z"
            fill="#443979"
            opacity=".21"
          />
          <path d="M159 73L155 121L173 110L197 117L166 74Z" fill="#d2c5e8" />
          <g
            className="mist"
            stroke="var(--cloud)"
            fill="none"
            strokeLinecap="round"
          >
            <path d="M18 184H122M94 213H217" strokeWidth="15" />
            <path d="M54 232H133M152 166H206" strokeWidth="8" />
          </g>
          <path
            d="M-80 321Q33 202 115 207Q193 210 326 292V470H-80Z"
            fill="#71629c"
          />
          {[
            [67, 217, 0.86],
            [167, 221, 0.69],
            [189, 230, 1.1],
            [215, 245, 0.67],
          ].map(([x, y, k]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
              <path
                d="M0-80L-18-46H-11L-24-21H-14L-28 0H28L14-21H24L11-46H18Z"
                fill="#514878"
              />
              <path d="M0-80L-12-57L0-63L12-57Z" fill="#ffefe6" />
            </g>
          ))}
          <g
            className="chimney-smoke"
            fill="none"
            stroke="#fff6ed"
            strokeWidth="5"
            strokeLinecap="round"
            opacity=".76"
          >
            <path d="M141 153Q148 144 138 140T135 128" />
          </g>
          <path d="M84 214V177L115 149L149 177V214Z" fill="#ffc289" />
          <path d="M136 174V154H146V183Z" fill="#984c64" />
          <path
            d="M75 182L115 142L158 182H144L115 155L88 182Z"
            fill="#a35065"
          />
          <path
            d="M78 177L115 142L154 177"
            stroke="#ffece2"
            strokeWidth="5"
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M108 214V193Q115 186 122 193V214Z" fill="#744362" />
          <path
            d="M91 189H102V202H91ZM129 189H140V202H129Z"
            fill="#fff1ab"
            stroke="#995260"
            strokeWidth="3"
          />
          <circle
            cx="115"
            cy="176"
            r="8"
            fill="#fff1ab"
            stroke="#995260"
            strokeWidth="3"
          />
          <path d="M108 176h14m-7-7v14" stroke="#995260" strokeWidth="2" />
          <path
            d="M45 224Q113 204 169 220"
            stroke="#eed6e9"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <g fill="var(--bird)" className="flight">
            {[
              [14, 64, 1],
              [98, 40, 0.68],
              [114, 97, 0.46],
            ].map(([x, y, size]) => (
              <path
                key={x}
                transform={`translate(${x} ${y}) scale(${size})`}
                d="M0 0Q25-5 41 9Q56-14 85-12Q57-2 43 23Q26 6 0 0"
              />
            ))}
          </g>
        </>
      );
    case "midday":
      return <JournalSailboat />;
    case "afternoon":
      return (
        <>
          <g
            className="breeze"
            stroke="var(--cloud)"
            opacity=".85"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
          >
            <path d="M10 72H50C78 72 65 44 53 56M137 192H208Q232 189 225 176Q219 168 210 175M162 207H201" />
          </g>
          <g className="kite">
            <g transform="translate(87.46 165.08)" strokeLinecap="round">
              <g className="kite-tail">
                <path
                  d="M0 0Q-12 26 -38 33"
                  stroke="var(--bird)"
                  strokeWidth="3"
                  fill="none"
                />
                <g transform="translate(-38 33)">
                  <path
                    d="M0 0L-16 -8L-11 13ZM0 0L12 -12L17 8Z"
                    fill="#e37376"
                  />
                  <g className="kite-tip">
                    <path
                      d="M0 0C-43 12 5 48 52 44"
                      stroke="var(--bird)"
                      strokeWidth="3"
                      fill="none"
                    />
                    <path
                      transform="translate(8 38)"
                      d="M0 0L-12 -14L-18 6ZM0 0L16 -5L10 14Z"
                      fill="#9679cc"
                    />
                  </g>
                </g>
              </g>
            </g>
            <g transform="translate(120 92) rotate(24)">
              <path d="M0-78L70-15L0 80L-70-15Z" fill="#ffbe5e" />
              <path d="M0-78V-15H70Z" fill="#fe826f" />
              <path d="M0-15L-70-15L0 80Z" fill="#8e84db" />
              <path d="M0-15L70-15L0 80Z" fill="#5bbba9" />
              <path d="M0-15L50-15L0 53L-50-15Z" fill="#fff5cb" opacity=".25" />
              <path d="M0-78V80M-70-15H70" stroke="#fff1d9" strokeWidth="4" />
              <path
                d="M0-68L61-14L0 68L-61-14Z"
                stroke="#fff5d8"
                strokeWidth="2.5"
                strokeDasharray="6 5"
                fill="none"
              />
            </g>
          </g>
        </>
      );
    case "evening":
      return (
        <>
          <path d="M78 229L97 102H143L162 229Z" fill="#ffebc5" />
          <path d="M131 102H143L162 229H139Z" fill="#efaa88" />
          <path d="M73 113L120 62L167 113Z" fill="#894564" />
          <path d="M107 225V192A13 13 0 0 1 133 192V225Z" fill="#684466" />
          <path
            d="M82 120H158M86 167H154"
            stroke="#98536b"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M89 163H151M101 122h12m19 52h13m-51 19h8"
            stroke="#d8947d"
            strokeWidth="3"
          />
          <circle
            cx="120"
            cy="144"
            r="11"
            fill="#ffcf6b"
            stroke="#844865"
            strokeWidth="4"
          />
          <path
            d="M120 134V154M110 144H130"
            stroke="#884c67"
            strokeWidth="2.5"
          />
          <circle cx="126" cy="200" r="2" fill="#ffcd7c" />
          <path
            d="M-180 420C-45 309 30 215 82 215H158C214 215 302 246 360 275V650H-180Z"
            fill="var(--valley)"
          />
          <path
            d="M114 215C58 238 177 227 65 278C193 238 93 232 128 215Z"
            fill="#efad89"
            opacity=".76"
          />
          <path
            d="M19 237L71 220M168 219L230 232M28 248V220M50 239V213M71 229V203M170 229V206M195 232V209M220 240V213"
            stroke="#73496c"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <g className="windmill">
            {[20, 110, 200, 290].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 120 111)`}>
                <path d="M120 111V22" stroke="#674466" strokeWidth="6" />
                <path
                  d="M123 22H145L138 76H123Z"
                  fill="#ffe3a4"
                  stroke="#bc7864"
                  strokeWidth="2"
                />
                <path
                  d="M123 35H143M123 48H141M123 61H139M133 22L130 76"
                  stroke="#d18f69"
                  strokeWidth="2"
                />
              </g>
            ))}
          </g>
          <circle cx="120" cy="111" r="12" fill="#613859" />
          <circle cx="120" cy="111" r="7" fill="#e7a451" />
          <path
            d="M116 110Q117 107 120 107"
            fill="none"
            stroke="#ffedbd"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      );
    case "night":
      return (
        <>
          <defs>
            <linearGradient id="lighthouse-beam">
              <stop stopColor="#ffe19f" stopOpacity="0" />
              <stop offset="1" stopColor="#ffe19f" />
            </linearGradient>
          </defs>
          <path
            className="beacon"
            d="M143 73L-42 108V12Z"
            fill="url(#lighthouse-beam)"
            opacity=".26"
          />
          <path d="M104 233L123 95H164L184 233Z" fill="#f5e1d0" />
          <path
            d="M117 139L167 119L172 149L113 172ZM110 196L175 172L180 201L106 228Z"
            fill="#d86e73"
          />
          <path d="M151 97L163 96L181 219H156Z" fill="#4f3774" opacity=".24" />
          <path d="M134 215V195A9 9 0 0 1 152 195V215Z" fill="#373154" />
          <rect x="137" y="141" width="12" height="21" rx="6" fill="#383352" />
          <path
            d="M143 147v9"
            stroke="#ffda8d"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M143 45V14M103 93V75H183V93M114 75V93M172 75V93"
            stroke="#887ea8"
            strokeLinecap="round"
            strokeWidth="4"
            fill="none"
          />
          <circle cx="143" cy="13" r="5" fill="#ffcf7d" />
          <path
            d="M123 92V54H164V92Z"
            stroke="#39365d"
            strokeWidth="7"
            fill="#ffdf8c"
          />
          <path d="M105 54L143 23L182 54ZM104 88H183V103H104Z" fill="#645880" />
          <circle
            className="lamp-halo"
            cx="143"
            cy="72"
            r="31"
            fill="#ffe59d"
            opacity=".2"
          />
          <circle cx="143" cy="72" r="10" fill="#fff9d4" />
          <path
            d="M18 235L48 219L77 222L102 205L172 205L194 215L218 216L232 232Q138 241 18 235Z"
            fill="#282647"
          />
          <path
            className="tide"
            d="M28 240H85M69 262H115M149 241H205M124 252H158"
            stroke="#a79bd7"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </>
      );
  }
}

// Keep the waterline at y=202 so the hull and its reflection meet the sea.
function JournalSailboat() {
  return (
    <>
      <defs>
        <linearGradient id="linen" x2="1" y2=".3">
          <stop stopColor="#ffedc8" />
          <stop offset=".44" stopColor="#fffef7" />
          <stop offset="1" stopColor="#fff5de" />
        </linearGradient>
        <linearGradient id="jib" x2=".8" y2="1">
          <stop stopColor="#ffcc76" />
          <stop offset="1" stopColor="#ff7666" />
        </linearGradient>
        <clipPath id="wake">
          <path d="M39 211Q91 206 204 212L189 217H43ZM59 224Q124 220 188 226L183 231H66ZM71 239L156 237L168 242L72 245ZM99 252H150L144 256H98Z" />
        </clipPath>
      </defs>
      <g className="sailboat" id="journal-yacht">
        <path
          d="M24 171L125 46L213 170"
          stroke="#564974"
          strokeWidth="1.8"
          fill="none"
        />
        <path
          d="M126 16V171"
          stroke="#433960"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path d="M124 19C110 12 99 29 77 20Q91 40 124 34Z" fill="#ed6059" />
        <path
          d="M121 52Q42 89 21 159Q64 139 121 148Q93 114 121 52Z"
          fill="url(#jib)"
        />
        <path d="M121 52Q58 105 49 149L21 159Q41 92 121 52Z" fill="#e95f63" />
        <path d="M121 52Q76 111 86 146L121 148Q94 115 121 52Z" fill="#ffde8d" />
        <path d="M129 29C178 65 208 102 213 151L129 146Z" fill="url(#linen)" />
        <path d="M129 33Q153 95 142 147H129Z" fill="#f0dac5" />
        <path
          d="M129 133Q168 121 209 132L211 140Q175 130 129 141Z"
          fill="#a6a1e9"
        />
        <image
          href="/static/identity/symbol-ink.svg"
          x="147"
          y="85"
          width="34"
          height="34"
          opacity=".84"
        />
        <path
          d="M126 146L215 151"
          fill="none"
          stroke="#655073"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M55 173L75 153H136L155 173" fill="#fffcf1" />
        <path
          d="M70 165L78 157H93V165ZM99 157H115V165H99ZM121 157H133L141 165H121Z"
          fill="#655fa2"
        />
        <path
          d="M13 160Q120 178 227 162L213 195Q210 203 194 205H70Q42 203 13 160"
          fill="#343062"
        />
        <path
          d="M13 160Q120 178 227 162L224 170Q124 184 20 169Z"
          fill="#ffbf60"
        />
        <path
          d="M43 191Q118 205 215 190L212 197Q132 210 58 201Z"
          fill="#8680d5"
        />
        {[80, 102, 124].map((x) => (
          <circle key={x} cx={x} cy="185" r="4.5" fill="#fff4c9" />
        ))}
        <circle
          cx="183"
          cy="181"
          r="11"
          fill="#373262"
          stroke="#fff8df"
          strokeWidth="6"
        />
        <circle
          cx="183"
          cy="181"
          r="11"
          fill="none"
          stroke="#fa7560"
          strokeDasharray="8.64 8.64"
          strokeWidth="6"
        />
      </g>
      <g className="wake" clipPath="url(#wake)" opacity=".38">
        <use href="#journal-yacht" transform="translate(0 408) scale(1 -1)" />
      </g>
      <path
        fill="var(--sea)"
        d="M0 206Q44 192 94 201T197 201Q216 198 240 203V208H0Z"
      />
      <g
        className="foam"
        stroke="#f5ffff"
        opacity=".9"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M12 202Q53 194 90 201M148 203Q201 196 228 201M38 221H64M167 235H206M80 249H99" />
      </g>
    </>
  );
}
