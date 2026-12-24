import { useId, useEffect, useState, type ReactNode } from "react";
import { body, ribbons, bodyWave, ribbonWave } from "./flamePaths";
import "./avatar-flame.css";

type Props = {
  size?: number;
  enabled?: boolean;
  title?: string;
} & (
  | { children: ReactNode; src?: never; alt?: never }
  | { src: string; alt?: string; children?: never }
);

export function FlameAvatarFrame({
  src,
  alt = "User Avatar",
  children,
  size = 40,
  enabled = true,
  title,
}: Props) {
  const cutout = useId();
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => setMoving(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, [enabled]);
  const avatar = children ?? <img src={src} alt={alt} />;
  if (!enabled)
    return (
      <span
        className="psycho-avatar-plain"
        style={{ width: size, height: size }}
      >
        {avatar}
      </span>
    );
  return (
    <span
      className="lit-avatar psycho-cel-flame-wrapper"
      title={title}
      style={{ width: size }}
    >
      <span className="psycho-cel-avatar-slot">{avatar}</span>
      <svg
        className="daily-fire psycho-cel-flame-svg"
        viewBox="0 0 120 128"
        fill="none"
        aria-hidden="true"
      >
        {/* Keep the 39-unit aperture stationary while the flames dance over the 40.5-unit photo. */}
        <defs>
          <clipPath id={cutout}>
            <path
              clipRule="evenodd"
              d="M0 0H120V128H0ZM60 29a39 39 0 1 0 0 78a39 39 0 1 0 0-78Z"
            />
          </clipPath>
          <clipPath id={cutout + "-body"}>
            <use href={"#" + cutout + "-outer"} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${cutout})`}>
          <path
            id={cutout + "-outer"}
            className="cel-flame-outer"
            fill="#FF6B1A"
            d={body}
          >
            {moving && (
              <animate
                attributeName="d"
                values={bodyWave}
                dur="1.4s"
                repeatCount="indefinite"
              />
            )}
          </path>
          <path
            clipPath={`url(#${cutout}-body)`}
            className="cel-flame-inner"
            fill="#FFF038"
            d={ribbons}
          >
            {moving && (
              <animate
                attributeName="d"
                values={ribbonWave}
                begin="-0.075s"
                dur="1.4s"
                repeatCount="indefinite"
              />
            )}
          </path>
        </g>
        <g fill="#FF6B1A">
          <path
            className="cel-shard shard-1"
            d="M44 15 Q39 12 41 7 Q42 11 44 15Z"
          />
          <path
            className="cel-shard shard-2"
            d="M101 21 L98 17 L100 13 L102 18Z"
            fill="#FFF038"
          />
          <path
            className="cel-shard shard-3"
            d="M8 54 C7 49 2 50 8 40 Q7 44 9 47Z"
          />
          <path
            className="cel-shard shard-4"
            d="M115 50 C114 44 119 45 117 39 Q122 44 115 50Z"
          />
          <path
            className="cel-shard shard-5"
            d="M24 14 L20 10 L22 7 L26 12Z"
            fill="#FFF038"
          />
        </g>
      </svg>
    </span>
  );
}
