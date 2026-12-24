import { useEffect, useRef, useState } from "react";
import "./theme-motion.css";
import { Sun, Moon, Monitor, Check } from "lucide-react";

export const choices = [
  { id: "light", icon: Sun, ar: "فاتح", en: "Light" },
  { id: "dark", icon: Moon, ar: "داكن", en: "Dark" },
  { id: "system", icon: Monitor, ar: "حسب الجهاز", en: "System" },
] as const;
type Preference = (typeof choices)[number]["id"];

export function useThemeChoice() {
  const [choice, setChoice] = useState<Preference>(
    () =>
      choices.find(
        (item) => item.id === document.documentElement.dataset.preference,
      )?.id ?? "system",
  );
  return [
    choice,
    (id: Preference) => {
      try {
        localStorage.setItem("psychoai.theme", id);
      } catch {}
      setChoice(id);
    },
  ] as const;
}
export function ThemePicker({
  control,
  lang,
  onOpen,
}: {
  control?: ReturnType<typeof useThemeChoice>;
  lang: "ar" | "en";
  onOpen: () => void;
}) {
  const fallback = useThemeChoice();
  const [choice, choose] = control ?? fallback;
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const active = choices.find((item) => item.id === choice)!;
  const label = lang === "ar" ? "المظهر" : "Theme";
  useEffect(() => {
    const device = matchMedia("(prefers-color-scheme: dark)");
    const root = document.documentElement;
    root.dataset.preference = choice;
    let transition: ViewTransition | undefined;
    let disposed = false;
    const resolve = () =>
      choice === "system" ? (device.matches ? "dark" : "light") : choice;
    const update = () => {
      if (!disposed) root.dataset.theme = resolve();
    };
    const apply = () => {
      transition?.skipTransition();
      if (root.dataset.theme === resolve()) return;
      if (
        !document.startViewTransition ||
        document.hidden ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        update();
        return;
      }
      // Follow the actual control in either reading direction. If the header
      // has scrolled away, start the reveal at the center of the viewport.
      const box = button.current?.getBoundingClientRect();
      const visible = box && box.bottom > 0 && box.top < innerHeight;
      const x = visible ? box.left + box.width / 2 : innerWidth / 2;
      const y = visible ? box.top + box.height / 2 : innerHeight / 2;
      const radius = Math.ceil(
        Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
      );
      root.style.setProperty("--theme-origin", `${x}px ${y}px`);
      root.style.setProperty("--theme-radius", `${radius}px`);
      root.classList.add("switching-theme");
      transition = document.startViewTransition(update);
      const current = transition;
      // A skipped or timed-out animation must still leave the chosen theme applied.
      const fallback = () => {
        if (current === transition && !disposed) {
          update();
          cleanup();
        }
      };
      current.ready.catch(fallback);
      current.finished.then(() => {
        if (current === transition && !disposed) cleanup();
      }, fallback);
    };
    function cleanup() {
      root.classList.remove("switching-theme");
      root.style.removeProperty("--theme-origin");
      root.style.removeProperty("--theme-radius");
    }
    apply();
    if (choice === "system") device.addEventListener("change", apply);
    return () => {
      disposed = true;
      transition?.skipTransition();
      cleanup();
      device.removeEventListener("change", apply);
    };
  }, [choice]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  function close() {
    setOpen(false);
    button.current?.focus();
  }
  return (
    <div
      className="theme"
      ref={container}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) close();
      }}
    >
      <button
        className="theme-trigger"
        ref={button}
        title={label}
        aria-label={label + " · " + active[lang]}
        aria-expanded={open}
        aria-controls="theme-options"
        onClick={() => {
          onOpen();
          setOpen(!open);
        }}
      >
        <active.icon size={20} strokeWidth={1.7} />
      </button>
      <div id="theme-options" role="group" aria-label={label} hidden={!open}>
        {choices.map(({ icon: Icon, id, ...text }) => (
          <button
            key={id}
            aria-pressed={id === choice}
            onClick={() => {
              choose(id);
              close();
            }}
          >
            <Icon size={18} />
            {text[lang]}
            {choice === id && <Check size={17} />}
          </button>
        ))}
      </div>
    </div>
  );
}
