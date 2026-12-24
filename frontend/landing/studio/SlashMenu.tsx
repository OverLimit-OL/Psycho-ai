import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Transaction } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import {
  ImagePlus,
  Link2,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Type,
  Minus,
  type LucideIcon,
} from "lucide-react";
import { usePage } from "../model";

type Props = { editor: Editor; photo: () => void; link: () => void };
type Command = {
  name: string;
  label: string;
  icon: LucideIcon;
  aliases?: string[];
  run: () => void;
};
type Match = { from: number; to: number; items: Command[]; index: number };

export function SlashMenu({ editor, photo, link }: Props) {
  const { t, lang } = usePage();
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<Match | null>(null);
  const active = useRef<Match | null>(null);
  const actions = useRef({ photo, link });
  actions.current = { photo, link };

  function show(next: Match | null) {
    active.current = next;
    setMenu(next);
  }
  function choose(index: number) {
    const match = active.current;
    if (!match || editor.isDestroyed) return;
    show(null);
    const { from, to } = match;
    editor.chain().deleteRange({ from, to }).run();
    match.items[index].run();
  }

  useEffect(() => {
    const chain = () => editor.chain().focus();
    const commands: Command[] = [
      {
        name: "pic",
        label: t("إضافة صورة", "Add photo"),
        icon: ImagePlus,
        aliases: ["photo", "image", "img", "صورة"],
        run: () => actions.current.photo(),
      },
      {
        name: "todo",
        label: t("قائمة مهام", "Checklist"),
        icon: ListChecks,
        aliases: ["check", "task", "مهام"],
        run: () => chain().toggleTaskList().run(),
      },
      {
        name: "list",
        label: t("قائمة نقطية", "Bulleted list"),
        icon: List,
        aliases: ["bullet", "ul", "قائمة"],
        run: () => chain().toggleBulletList().run(),
      },
      {
        name: "number",
        label: t("قائمة مرقمة", "Numbered list"),
        icon: ListOrdered,
        aliases: ["ol", "ordered", "أرقام"],
        run: () => chain().toggleOrderedList().run(),
      },
      {
        name: "quote",
        label: t("اقتباس", "Quote"),
        icon: Quote,
        aliases: ["اقتباس"],
        run: () => chain().toggleBlockquote().run(),
      },
      {
        name: "link",
        label: t("إضافة رابط", "Add link"),
        icon: Link2,
        aliases: ["رابط"],
        run: () => actions.current.link(),
      },
      ...([1, 2, 3] as const).map((level) => ({
        name: "h" + level,
        label: t("عنوان", "Heading") + " " + level,
        icon: [Heading1, Heading2, Heading3][level - 1],
        aliases: ["heading" + level, "عنوان" + level],
        run: () => chain().setHeading({ level }).run(),
      })),
      {
        name: "text",
        label: t("نص عادي", "Normal text"),
        icon: Type,
        aliases: ["paragraph", "نص"],
        run: () => chain().setParagraph().run(),
      },
      {
        name: "line",
        label: t("فاصل", "Divider"),
        icon: Minus,
        aliases: ["divider", "hr", "فاصل"],
        run: () => chain().setHorizontalRule().run(),
      },
    ];
    const dom = editor.view.dom;
    const close = () => show(null);
    function update({ transaction }: { transaction: Transaction }) {
      if (!transaction.docChanged) {
        if (transaction.selectionSet) close();
        return;
      }
      const { empty, $from, from } = editor.state.selection;
      if (
        !empty ||
        !editor.isFocused ||
        transaction.getMeta("paste") ||
        transaction.getMeta("uiEvent") === "drop" ||
        editor.isActive("codeBlock") ||
        editor.isActive("code") ||
        editor.isActive("link")
      )
        return close();
      const prefix = $from.parent.textBetween(
        Math.max(0, $from.parentOffset - 32),
        $from.parentOffset,
        "",
        "\uFFFC",
      );
      const match = /(?:^|\s)\/([\p{L}\p{N}]*)$/u.exec(prefix);
      if (!match) return close();
      const query = match[1].toLowerCase();
      const items = commands.filter((c) =>
        [c.name, c.label.toLowerCase(), ...(c.aliases ?? [])].some((word) =>
          word.startsWith(query),
        ),
      );
      if (!items.length) return close();
      show({ from: from - query.length - 1, to: from, items, index: 0 });
    }
    function key(event: KeyboardEvent) {
      const current = active.current;
      if (
        !current ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const { items, index } = current;
      if (!["ArrowDown", "ArrowUp", "Escape", "Enter"].includes(event.key))
        return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") close();
      else if (event.key === "Enter") choose(index);
      else
        show({
          ...current,
          index:
            (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
            items.length,
        });
    }
    function outside(e: Event) {
      if (!list.current?.contains(e.target as Node)) close();
    }
    dom.addEventListener("keydown", key, true);
    document.addEventListener("pointerdown", outside, true);
    editor.on("transaction", update);
    editor.on("blur", close);
    return () => {
      dom.removeEventListener("keydown", key, true);
      document.removeEventListener("pointerdown", outside, true);
      editor.off("transaction", update);
      editor.off("blur", close);
    };
  }, [editor, lang]);

  useLayoutEffect(() => {
    const panel = list.current;
    if (!menu || !panel) return;
    const dom = editor.view.dom;
    const selected = panel.children[menu.index] as HTMLElement;
    dom.setAttribute("aria-controls", id);
    dom.setAttribute("aria-activedescendant", selected.id);
    const position = () => {
      if (editor.isDestroyed || !active.current) return;
      const caret = editor.view.coordsAtPos(active.current.to);
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const above = caret.top - top - 16,
        below = bottom - caret.bottom - 16;
      const up = below < Math.min(panel.scrollHeight, 252) && above > below;
      panel.style.maxHeight =
        Math.max(48, Math.min(252, up ? above : below)) + "px";
      panel.style.top =
        (up ? caret.top - panel.offsetHeight - 8 : caret.bottom + 8) + "px";
      const left = lang === "ar" ? caret.right - panel.offsetWidth : caret.left;
      panel.style.left =
        Math.max(
          10,
          Math.min(left, window.innerWidth - panel.offsetWidth - 10),
        ) + "px";
    };
    position();
    if (menu.index === 0) panel.scrollTop = 0;
    else if (selected.offsetTop < panel.scrollTop)
      panel.scrollTop = selected.offsetTop;
    else if (
      selected.offsetTop + selected.offsetHeight >
      panel.scrollTop + panel.clientHeight
    )
      panel.scrollTop =
        selected.offsetTop + selected.offsetHeight - panel.clientHeight;
    const scroll = (e: Event) => {
      if (e.target !== panel) position();
    };
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", position);
    window.visualViewport?.addEventListener("resize", position);
    window.visualViewport?.addEventListener("scroll", position);
    return () => {
      dom.removeAttribute("aria-controls");
      dom.removeAttribute("aria-activedescendant");
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("scroll", position);
    };
  }, [menu, editor, id, lang]);
  if (!menu) return null;
  return createPortal(
    <div
      ref={list}
      id={id}
      className="slash-menu"
      role="listbox"
      aria-label={t("اختصارات الكتابة", "Writing shortcuts")}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {menu.items.map(({ name, icon: Icon, label }, i) => (
        <button
          key={name}
          id={id + "-" + name}
          role="option"
          aria-selected={menu.index === i}
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => choose(i)}
        >
          <Icon size={18} />
          <span>{label}</span>
          <bdi dir="ltr">/{name}</bdi>
        </button>
      ))}
    </div>,
    editor.view.dom.closest(".studio")!,
  );
}
