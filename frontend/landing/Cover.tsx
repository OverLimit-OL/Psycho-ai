import { useState, useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import twig from "./false-olive.jpg";
import cover from "./journal.webp";

// Each shoot bends around its own attachment point on the branch.
function Shoot({
  x,
  y,
  angle,
  scale,
}: {
  x: number;
  y: number;
  angle: number;
  scale: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <g className="shoot">
        <path
          d="M0 0 Q145 -5 295 49"
          stroke="currentColor"
          fill="none"
          strokeWidth="5"
        />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path
            key={i}
            transform={`translate(${i * 36} ${i * i * 0.83}) rotate(${i % 2 ? 56 - i * 2 : -53 + i * 5}) scale(${1.16 - i * 0.068})`}
            d="M0 0Q48 -41 127 -12Q64 22 0 0Z"
          />
        ))}
      </g>
    </g>
  );
}
export function Cover({ english }: { english: boolean }) {
  return <MotionScene english={english} garden={false} />;
}

export function MotionScene({
  english,
  garden,
}: {
  english: boolean;
  garden: boolean;
}) {
  const [paused, setPaused] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!garden || paused || !scene.current) return;
    const area = scene.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const shoots = Array.from(
      area.querySelectorAll<SVGGElement>(".canopy .shoot"),
    );
    let frame = 0;
    let pointer: DOMPoint | null = null;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
      for (const shoot of shoots) shoot.style.removeProperty("--bend");
    }
    function bend() {
      frame = 0;
      const point = pointer;
      if (!point || area.getBoundingClientRect().bottom <= 0) return reset();
      // Measure against the swaying stem before deflection. This also accounts
      // for the mirrored scene and avoids feedback from the cursor movement.
      const angles = shoots.map((shoot) => {
        const matrix = shoot.getScreenCTM();
        if (!matrix) return 0;
        const { x, y } = point.matrixTransform(matrix.inverse());
        const distance = Math.hypot(x, Math.max(100 - y, y - 370, 0));
        const proximity = Math.max(0, 1 - distance / 220);
        return (
          18 * Math.tanh(x / 35) * proximity * Math.min(1, Math.max(0, y / 220))
        );
      });
      shoots.forEach((shoot, i) => {
        if (angles[i])
          shoot.style.setProperty("--bend", angles[i].toFixed(2) + "deg");
        else shoot.style.removeProperty("--bend");
      });
    }
    function move(event: PointerEvent) {
      if (motion.matches || event.pointerType === "touch") return;
      pointer = new DOMPoint(event.clientX, event.clientY);
      if (!frame) frame = requestAnimationFrame(bend);
    }
    // Listen through the transparent foliage and floating navigation.
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", reset);
    window.addEventListener("scroll", reset, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    motion.addEventListener("change", reset);
    return () => {
      reset();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", reset);
      window.removeEventListener("scroll", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
      motion.removeEventListener("change", reset);
    };
  }, [garden, paused, english]);
  return (
    <div
      ref={scene}
      className={(garden ? "garden" : "cover") + (paused ? " paused" : "")}
    >
      {garden ? (
        <PhotoBranches />
      ) : (
        <>
          <img src={cover} alt="" fetchPriority="high" />
          <svg
            className="shade"
            viewBox="0 0 720 720"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <Shoot x={-80} y={142} angle={12} scale={1.36} />
            <Shoot x={-60} y={154} angle={53} scale={1.12} />
            <Shoot x={38} y={-42} angle={12} scale={1.5} />
            <Shoot x={510} y={-80} angle={53} scale={1.08} />
          </svg>
        </>
      )}
      <div className="sunlight" />
      <button
        className="pause"
        aria-label={
          paused
            ? english
              ? "Resume motion"
              : "استئناف الحركة"
            : english
              ? "Pause motion"
              : "إيقاف الحركة مؤقتًا"
        }
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={16} /> : <Pause size={16} />}
      </button>
    </div>
  );
}

// JMK, False olive, CC BY-SA 3.0. See /licenses.
function PhotoBranches() {
  return (
    <>
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        style={{ position: "absolute" }}
      >
        <defs>
          {/* Key out the white specimen sheet, leaving the photograph intact. */}
          <filter id="olive-paper" colorInterpolationFilters="sRGB">
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1.7 -1.7 -1.7 4.7 0" />
          </filter>
          <clipPath id="olive-trim">
            <rect x="-102" y="6" width="207" height="385" />
          </clipPath>
          <g id="olive-twig" clipPath="url(#olive-trim)">
            <image
              href={twig}
              x="-120"
              width="240"
              height="400"
              filter="url(#olive-paper)"
            />
          </g>
        </defs>
      </svg>
      <div className="canopy" aria-hidden="true">
        <svg className="shade branch" viewBox="0 0 480 440">
          <PhotoShoot pose="translate(-65 -48) rotate(-24) scale(1.05)" />
          <PhotoShoot pose="translate(-60 -84) rotate(-54) scale(1.07)" />
          <PhotoShoot pose="translate(45 -94) rotate(-72) scale(.94)" />
        </svg>
      </div>
      <svg className="shade" viewBox="0 0 480 440" aria-hidden="true">
        <PhotoShoot pose="translate(-65 -42) rotate(-21) scale(1.1)" />
        <PhotoShoot pose="translate(-40 -65) rotate(-56) scale(1.24)" />
      </svg>
    </>
  );
}
function PhotoShoot({ pose }: { pose: string }) {
  return (
    <g transform={pose}>
      <g className="shoot">
        <g className="flex-stem">
          <use href="#olive-twig" />
        </g>
      </g>
    </g>
  );
}
