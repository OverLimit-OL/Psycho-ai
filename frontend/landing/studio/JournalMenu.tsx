import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Heading1,
  Heading2,
  Heading3,
  Type,
  Feather,
  Heart,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { usePage } from "../model";

import { categories } from "./pages";

export function ParagraphStyle({
  level,
  apply,
}: {
  level: number;
  apply: (n: 0 | 1 | 2 | 3) => void;
}) {
  const { t } = usePage();
  const label = t("نمط الفقرة", "Paragraph style");
  const names = [
    t("نص عادي", "Normal text"),
    ...[1, 2, 3].map((n) => t("عنوان", "Heading") + " " + n),
  ];
  return (
    <JournalMenu
      className="paragraph-style"
      label={label}
      names={names}
      icons={[Type, Heading1, Heading2, Heading3]}
      level={level}
      apply={(n) => apply(n as 0 | 1 | 2 | 3)}
    />
  );
}
export function EntryType({
  value,
  apply,
}: {
  value: number;
  apply: (n: number) => void;
}) {
  const { t } = usePage();
  return (
    <JournalMenu
      className="entry-type"
      label={t("نوع التدوينة", "Entry type")}
      names={categories(t)}
      icons={[Feather, Heart, Wind]}
      level={value}
      apply={apply}
    />
  );
}
function JournalMenu({
  className,
  label,
  names,
  icons,
  level,
  apply,
}: {
  className: string;
  label: string;
  names: string[];
  icons: LucideIcon[];
  level: number;
  apply: (n: number) => void;
}) {
  const { lang } = usePage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const open = cursor !== null;
  const Icon = icons[level];
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setCursor(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  useLayoutEffect(() => {
    const panel = menu.current;
    const boundary = panel?.closest<HTMLElement>(".page-body, .journal-canvas");
    if (!panel || !boundary) return;
    function fit(list: HTMLElement, container: HTMLElement) {
      const box = container.getBoundingClientRect();
      const top = list.getBoundingClientRect().top;
      const paper = container.classList.contains("page-body");
      list.style.maxHeight =
        Math.max(0, box.bottom - (paper ? box.top : top) - 8) + "px";
      // Only the entry menu can scroll its parent to make room.
      if (paper)
        container.scrollTop += Math.max(
          0,
          top + list.offsetHeight + 4 - box.bottom,
        );
      if (list.contains(document.activeElement))
        document.activeElement?.scrollIntoView({ block: "nearest" });
    }
    const observer = new ResizeObserver(() => fit(panel, boundary));
    observer.observe(boundary);
    fit(panel, boundary);
    return () => observer.disconnect();
  }, [open]);
  useLayoutEffect(() => {
    if (cursor === null) return;
    const item = menu.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitemradio"]',
    )[cursor];
    item?.focus({ preventScroll: true });
    item?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  return (
    <div
      className={className}
      ref={root}
      dir={lang === "ar" ? "rtl" : "ltr"}
      onKeyDown={(event) => {
        const key = event.key;
        if (key === "Escape" && open) {
          event.stopPropagation();
          setCursor(null);
          trigger.current?.focus();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
        event.preventDefault();
        setCursor(
          key === "Home"
            ? 0
            : key === "End"
              ? names.length - 1
              : cursor === null
                ? level
                : (cursor + names.length + (key === "ArrowDown" ? 1 : -1)) %
                  names.length,
        );
      }}
    >
      <button
        ref={trigger}
        className="style-trigger"
        aria-label={label + " · " + names[level]}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setCursor(open ? null : level)}
      >
        <Icon size={17} />
        <span>{names[level]}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div
          ref={menu}
          id={id}
          className="style-options"
          role="menu"
          aria-label={label}
        >
          {icons.map((Mark, n) => {
            return (
              <button
                key={n}
                type="button"
                role="menuitemradio"
                aria-checked={level === n}
                tabIndex={-1}
                onClick={() => {
                  setCursor(null);
                  trigger.current?.focus({ preventScroll: true });
                  apply(n);
                }}
              >
                <Mark size={19} />
                <span>{names[n]}</span>
                {level === n && <Check size={16} strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
