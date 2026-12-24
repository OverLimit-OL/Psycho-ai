import { ChevronRight, type LucideIcon } from "lucide-react";
export function BurgerIcon() {
  return (
    <svg
      className="burger-lines"
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7 Q13 5.8 22 7" />
      <path d="M4 13 Q13 14 22 13" />
      <path d="M4 19 Q13 17.8 22 19" />
    </svg>
  );
}
export function DrawerLink({
  href,
  icon: Icon,
  label,
  dir,
  current,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  dir: string;
  current?: boolean;
}) {
  return (
    <a href={href} aria-current={current ? "page" : undefined}>
      <span aria-hidden="true">
        <Icon size={19} />
      </span>
      <bdi dir={dir}>{label}</bdi>
      <ChevronRight size={17} aria-hidden="true" />
    </a>
  );
}
