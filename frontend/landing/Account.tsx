import { DeskPencil } from "./DeskDetails";
import { useState, useLayoutEffect, useRef } from "react";
import { usePage } from "./model";

// Login and registration share one entrance, including redirects after a POST.
function beginEntrance() {
  const key = "psychoai.accountIntro";
  const navigation = performance.getEntriesByType("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  const reload = navigation?.type === "reload";
  try {
    if (!reload && sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
    return true;
  } catch {
    if (reload) return true;
    // A same-origin form switch can still be recognized with storage disabled.
    const previous = document.referrer && new URL(document.referrer);
    return !(
      previous &&
      previous.origin === location.origin &&
      ["/login", "/register"].includes(previous.pathname)
    );
  }
}

// Join the two visible loops under the opaque card so the pencil never jumps.
const desktopTrail =
  "M18 378c71 65 162-3 123-40-34-32-78 62 35 61 52 0 89-14 146-70 C425 228 600 399 698 330 c91-64 176 1 240-89 33-47-35-76-40-28-4 40 55 41 77-37";

// Time (ms), distance along the trail, and speed (trail lengths per second).
// Linger around each loop, then sweep quickly through the hidden middle.
const strokes = [
  [0, 0, 0],
  [240, 0.095, 0.5],
  [565, 0.2, 0.43],
  [1190, 0.81, 0.52],
  [1550, 0.94, 0.46],
  [1750, 1, 0],
];

function inkProgress(ms: number) {
  // Cubic Hermite interpolation keeps the speed continuous between strokes.
  const end = strokes.findIndex(([time]) => time > ms);
  if (end < 0) return 1;
  const [start, from, v0] = strokes[end - 1];
  const [stop, to, v1] = strokes[end];
  const duration = stop - start;
  const t = (ms - start) / duration;
  const eased = t * t * (3 - 2 * t);
  return (
    from +
    (to - from) * eased +
    (duration / 1000) * t * (1 - t) * ((1 - t) * v0 - t * v1)
  );
}

// On phones both ends sit above the card, with a single arch over the faces.
const phoneTrail =
  "M95 273 C150 255 250 244 244 181 C239 122 152 166 213 211 C302 276 465 78 877 242";
const compactScreen = matchMedia("(max-width: 760px)");

// The stars sit above the mascots on phones and below them on desktop.
// Measure before the stars scale in, while their layout is still at rest.
function aimEyesAtStars(art: SVGSVGElement) {
  const stars = art.querySelector(".desk-stars")!.getBoundingClientRect();
  const eyes = art.parentElement!.querySelectorAll<SVGGElement>(
    ".welcome-friends .pupil",
  );
  const positions = Array.from(eyes, (eye) => eye.getBoundingClientRect());
  eyes.forEach((eye, i) => {
    const box = positions[i];
    const dx = stars.x + stars.width / 2 - (box.x + box.width / 2);
    const dy = stars.y + stars.height / 2 - (box.y + box.height / 2);
    const scale = 7 / Math.max(1, Math.hypot(dx, dy));
    eye.style.setProperty("--look-x", dx * scale + "px");
    eye.style.setProperty("--look-y", dy * scale + "px");
  });
}

export function DeskArt() {
  const [compact, setCompact] = useState(compactScreen.matches);
  const trail = compact ? phoneTrail : desktopTrail;
  const restingPencil = compact
    ? "translate(882 232) rotate(32)"
    : "translate(980 166) rotate(32)";
  useLayoutEffect(() => {
    const resize = () => setCompact(compactScreen.matches);
    compactScreen.addEventListener("change", resize);
    return () => compactScreen.removeEventListener("change", resize);
  }, []);
  const reveal = useRef<SVGPathElement>(null);
  const pencil = useRef<SVGGElement>(null);
  const entered = useRef(false);

  useLayoutEffect(() => {
    const mask = reveal.current!;
    const pen = pencil.current!;
    const art = pen.ownerSVGElement!;
    // Switching breakpoints should settle the drawing without starting another visit.
    const animate = !entered.current && beginEntrance();
    entered.current = true;
    if (!animate) {
      art.dataset.phase = "complete";
      return;
    }
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    if (!motion.matches) return;

    art.dataset.phase = "drawing";
    // One distance drives both the ink mask and the nib, even through the loops.
    const length = mask.getTotalLength();
    let frame = 0;
    const start = performance.now() + 90;
    const finish = strokes[strokes.length - 1][0];
    function draw(now: number) {
      const elapsed = motion.matches ? Math.max(0, now - start) : finish + 240;
      const progress = inkProgress(elapsed);
      const distance = length * progress;
      const point = mask.getPointAtLength(distance);
      // Tilt from the local stroke direction, smoothed over a nib-length on either side.
      const before = mask.getPointAtLength(Math.max(0, distance - 18));
      const after = mask.getPointAtLength(Math.min(length, distance + 18));
      const slope =
        (after.y - before.y) /
        Math.hypot(after.x - before.x, after.y - before.y);
      const t = Math.max(0, Math.min(1, (elapsed - finish) / 240));
      const lift = t * t * (3 - 2 * t);
      const tilt = 32 + 5 * slope * (1 - lift);
      mask.setAttribute("stroke-dashoffset", String(1 - progress));
      pen.setAttribute(
        "transform",
        `translate(${point.x + 5 * lift} ${point.y - 10 * lift}) rotate(${tilt})`,
      );
      if (t < 1) frame = requestAnimationFrame(draw);
      else if (motion.matches) {
        aimEyesAtStars(art);
        art.dataset.phase = "sparkle";
      } else delete art.dataset.phase;
    }
    // Back/Forward can restore this exact DOM halfway through a drawing.
    function settle() {
      cancelAnimationFrame(frame);
      mask.removeAttribute("stroke-dashoffset");
      pen.setAttribute("transform", restingPencil);
      art.dataset.phase = "complete";
    }
    draw(start);
    window.addEventListener("pagehide", settle);
    return () => {
      window.removeEventListener("pagehide", settle);
      cancelAnimationFrame(frame);
      mask.removeAttribute("stroke-dashoffset");
      delete art.dataset.phase;
    };
  }, [restingPencil]);
  return (
    <svg
      aria-hidden="true"
      className="desk-art"
      viewBox="-40 0 1120 520"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <mask id="desk-ink">
          <path
            ref={reveal}
            d={trail}
            pathLength="1"
            strokeDasharray="1"
            strokeWidth="5"
            stroke="white"
          />
        </mask>
      </defs>
      <path
        d={trail}
        opacity={compact ? ".60" : ".45"}
        strokeWidth={compact ? 4.5 : 3}
        strokeDasharray={compact ? "8 14" : "7 10"}
        mask="url(#desk-ink)"
      />
      <g ref={pencil} transform={restingPencil} stroke="#332c54">
        <DeskPencil />
      </g>
      <g
        className="desk-stars"
        transform={
          compact
            ? "translate(71 139) rotate(-16) scale(1.12)"
            : "translate(92 222) rotate(-16)"
        }
        stroke="#332c54"
      >
        <g className="desk-star">
          <path
            d="M0 0Q4 35 31 38Q4 41 0 76Q-4 41-31 38Q-4 35 0 0Z"
            fill="#ffda72"
          />
          <path
            className="star-glint"
            d="M-10 37Q-4 35-2 28"
            stroke="white"
            strokeWidth="4"
          />
        </g>
        <g className="desk-star">
          <path
            d="M42-8q2 16 14 19-12 3-14 19-2-16-14-19Q40 8 42-8Z"
            fill="#c2beff"
          />
          <path
            className="star-glint"
            d="M38 11L41 8"
            stroke="white"
            strokeWidth="2.5"
          />
        </g>
      </g>
    </svg>
  );
}

export function PasswordHelp() {
  const { data, t } = usePage();
  const [open, set] = useState(false);
  return (
    <>
      <div className="login-options">
        <label className="inline">
          <input name="remember" type="checkbox" />
          {t("تذكّرني على هذا الجهاز", "Remember me")}
        </label>
        {data.props.recovery ? (
          <button
            className="under"
            type="submit"
            formAction="/forgot-password"
            formNoValidate
            onClick={(event) => {
              event.preventDefault();
              const form = event.currentTarget.form!;
              const email = form.elements.namedItem(
                "email",
              ) as HTMLInputElement;
              if (!email.reportValidity()) return;
              const recovery = document.createElement("form");
              recovery.method = "post";
              recovery.action = "/forgot-password";
              for (const [name, value] of [
                ["email", email.value],
                ["csrf_token", data.csrf],
              ]) {
                const field = document.createElement("input");
                field.type = "hidden";
                field.name = name;
                field.value = value;
                recovery.append(field);
              }
              document.body.append(recovery);
              recovery.submit();
            }}
          >
            {t("نسيت كلمة المرور؟", "Forgot password?")}
          </button>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-controls="password-help"
            className="under"
            onClick={() => set(!open)}
          >
            {t("نسيت كلمة المرور؟", "Forgot password?")}
          </button>
        )}
      </div>
      <small className="password-help" id="password-help" hidden={!open}>
        {t(
          "لا تتوفر إعادة تعيين كلمة المرور حاليًا. ابحث عن PsychoAI في كلمات المرور المحفوظة على جهازك.",
          "Password reset isn’t available yet. Look for PsychoAI in your device’s saved passwords.",
        )}
        {data.props.client &&
          t(
            " إذا سجّلت عبر Google، استخدم زر Google أدناه.",
            " If you joined with Google, use the Google button below.",
          )}
      </small>
    </>
  );
}
