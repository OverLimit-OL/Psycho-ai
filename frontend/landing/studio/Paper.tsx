import { SlashMenu } from "./SlashMenu";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import TextAlign from "@tiptap/extension-text-align";
import {
  Ellipsis,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  Highlighter,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Link2,
  ImagePlus,
  Undo2,
  Redo2,
  Download,
  CalendarDays,
  Sparkles,
  X,
  MessageCircleQuestion,
  type LucideIcon,
} from "lucide-react";
import type { Translator } from "../model";
import { dayPeriod } from "../moodPrompts";
import { ParagraphStyle, EntryType } from "./JournalMenu";
import { MoodStrip, Prompt, InsightPanel } from "./Rituals";
import { PaperImage, PaperBackground } from "./PaperBackground";
import { type Page } from "./pages";

type Props = {
  page: Page;
  t: Translator;
  en: boolean;
  patch: (update: Partial<Page>) => void;
  focus: boolean;
  toolbarHost: HTMLDivElement | null;
};
function Toolbar({
  editor: e,
  t,
  focus,
}: {
  editor: Editor;
  t: Translator;
  focus: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    if (!expanded || focus) return;
    function collapse(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.isComposing) expand(false);
    }
    const dom = e.view.dom;
    dom.addEventListener("keydown", collapse);
    return () => dom.removeEventListener("keydown", collapse);
  }, [expanded, focus, e]);
  const [url, setURL] = useState("");
  const [warning, warn] = useState(false);
  const state = useEditorState({
    editor: e,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      highlight: editor.isActive("highlight"),
      link: editor.isActive("link"),
      blockquote: editor.isActive("blockquote"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      taskList: editor.isActive("taskList"),
      level: editor.getAttributes("heading").level ?? 0,
      align:
        editor.getAttributes("paragraph").textAlign ??
        editor.getAttributes("heading").textAlign,
      undo: editor.can().undo(),
      redo: editor.can().redo(),
    }),
  });
  function tool(
    Icon: LucideIcon,
    label: string,
    run: () => void,
    pressed?: boolean,
    disabled = false,
  ) {
    return (
      <button
        type="button"
        title={label}
        data-history={Icon === Undo2 || Icon === Redo2 || undefined}
        data-secondary={
          Icon === List || Icon === Quote || Icon === ImagePlus || undefined
        }
        data-quick={
          Icon === Bold ||
          Icon === Italic ||
          Icon === List ||
          Icon === Quote ||
          Icon === ImagePlus ||
          undefined
        }
        aria-label={label}
        disabled={disabled}
        aria-pressed={pressed}
        onMouseDown={(event) => event.preventDefault()}
        onClick={run}
      >
        <Icon size={18} />
      </button>
    );
  }
  const chain = () => e.chain().focus();
  function openLink() {
    setURL(e.getAttributes("link").href || "");
    dialog.current?.showModal();
  }
  const marks = (
    <>
      {tool(
        Bold,
        t("عريض", "Bold"),
        () => chain().toggleBold().run(),
        state.bold,
      )}
      {tool(
        Italic,
        t("مائل", "Italic"),
        () => chain().toggleItalic().run(),
        state.italic,
      )}
      {tool(
        Underline,
        t("تسطير", "Underline"),
        () => chain().toggleUnderline().run(),
        state.underline,
      )}
      {tool(
        Highlighter,
        t("تمييز", "Highlight"),
        () => chain().toggleHighlight().run(),
        state.highlight,
      )}
      {tool(Link2, t("رابط", "Link"), openLink, state.link)}
    </>
  );
  return (
    <>
      <SlashMenu
        editor={e}
        photo={() => input.current?.click()}
        link={openLink}
      />
      {!focus && (
        <>
          <div
            className="paper-tools"
            data-expanded={expanded}
            onKeyDown={(ev) => {
              if (ev.key === "Escape") expand(false);
            }}
            role="group"
            aria-label={t("تنسيق النص", "Formatting")}
          >
            {tool(
              Undo2,
              t("تراجع", "Undo"),
              () => chain().undo().run(),
              undefined,
              !state.undo,
            )}
            {tool(
              Redo2,
              t("إعادة", "Redo"),
              () => chain().redo().run(),
              undefined,
              !state.redo,
            )}
            <i />
            <button
              className="more-tools"
              aria-label={t("المزيد من أدوات التنسيق", "More formatting")}
              aria-expanded={expanded}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => expand(!expanded)}
            >
              <Ellipsis size={20} />
            </button>
            <ParagraphStyle
              level={state.level}
              apply={(level) => {
                if (level) chain().setHeading({ level }).run();
                else chain().setParagraph().run();
              }}
            />
            <div className="format-options">
              <i />
              {marks}
              <i />
              {tool(
                List,
                t("قائمة نقطية", "Bulleted list"),
                () => chain().toggleBulletList().run(),
                state.bulletList,
              )}
              {tool(
                ListOrdered,
                t("قائمة مرقمة", "Numbered list"),
                () => chain().toggleOrderedList().run(),
                state.orderedList,
              )}
              {tool(
                ListChecks,
                t("مهام", "Checklist"),
                () => chain().toggleTaskList().run(),
                state.taskList,
              )}
              {tool(
                Quote,
                t("اقتباس", "Quote"),
                () => chain().toggleBlockquote().run(),
                state.blockquote,
              )}
              <i />
              {(["left", "center", "right"] as const).map((alignment, i) => (
                <span key={alignment}>
                  {tool(
                    [AlignLeft, AlignCenter, AlignRight][i],
                    [
                      t("يسار", "Left"),
                      t("توسيط", "Center"),
                      t("يمين", "Right"),
                    ][i],
                    () =>
                      state.align === alignment
                        ? chain().unsetTextAlign().run()
                        : chain().setTextAlign(alignment).run(),
                    state.align === alignment,
                  )}
                </span>
              ))}
              <i />
              {tool(ImagePlus, t("إضافة صورة", "Add photo"), () =>
                input.current?.click(),
              )}
            </div>
          </div>
          <BubbleMenu
            editor={e}
            className="paper-bubble"
            options={{ placement: "top", offset: 9 }}
          >
            {marks}
          </BubbleMenu>
        </>
      )}
      <input
        ref={input}
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(ev) => {
          const file = ev.target.files?.[0];
          ev.target.value = "";
          if (!file) return;
          if (
            file.size > 3 * 1024 * 1024 ||
            !["image/jpeg", "image/png", "image/webp"].includes(file.type)
          ) {
            warn(true);
            return;
          }
          warn(false);
          const reader = new FileReader();
          reader.onerror = () => warn(true);
          reader.onload = async () => {
            const preview = new window.Image();
            preview.src = String(reader.result);
            try {
              await preview.decode();
            } catch {
              if (!e.isDestroyed) warn(true);
              return;
            }
            if (!e.isDestroyed)
              chain()
                .setImage({ src: preview.src, alt: file.name })
                .run();
          };
          reader.readAsDataURL(file);
        }}
      />
      {warning && (
        <button role="alert" onClick={() => warn(false)}>
          {t(
            "اختر صورة PNG أو JPG أو WebP حتى ٣ ميجابايت.",
            "Choose a PNG, JPG or WebP under 3 MB.",
          )}
          <X size={14} />
        </button>
      )}
      <dialog className="studio-dialog" ref={dialog} dir="auto">
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            dialog.current?.close();
            if (!url) {
              chain().extendMarkRange("link").unsetLink().run();
              return;
            }
            if (e.state.selection.empty && !state.link)
              chain()
                .insertContent({
                  type: "text",
                  text: url,
                  marks: [{ type: "link", attrs: { href: url } }],
                })
                .run();
            else chain().extendMarkRange("link").setLink({ href: url }).run();
          }}
        >
          <label>
            {t("عنوان الرابط", "Link address")}
            <input
              dir="ltr"
              type="url"
              pattern="https?://.+"
              placeholder="https://"
              value={url}
              onChange={(ev) => setURL(ev.target.value)}
            />
          </label>
          <div>
            <button type="button" onClick={() => dialog.current?.close()}>
              {t("إلغاء", "Cancel")}
            </button>
            <button className="studio-primary" disabled={!url && !state.link}>
              {!url && state.link ? t("إزالة", "Remove") : t("تطبيق", "Apply")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
export default function Paper({
  page,
  t,
  en,
  patch,
  focus,
  toolbarHost,
}: Props) {
  const [reflect, setReflect] = useState(false);
  const reflectButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLTextAreaElement>(null);
  const language = en ? "en" : "ar";
  const dir = en ? "ltr" : "rtl";
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: false,
          linkOnPaste: false,
          protocols: ["https"],
        },
      }),
      Highlight,
      TaskList,
      TaskItem,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Image.extend({ parseHTML: () => [] }).configure({ allowBase64: true }),
    ],
    content: page.content,
    textDirection: "auto",
    editorProps: {
      attributes: {
        class: "studio-text",
        dir: "auto",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) =>
      patch({ content: editor.getJSON(), text: editor.getText() }),
  });
  useEffect(() => {
    editor?.view.dom.setAttribute(
      "aria-label",
      t("محتوى التدوينة", "Entry content"),
    );
  }, [en, editor]);
  useEffect(() => {
    const el = title.current;
    if (!el) return;
    function resizeTitle() {
      if (!el) return;
      el.style.height = "auto";
      el.style.height = el.scrollHeight + "px";
    }
    resizeTitle();
    const observer = new ResizeObserver(resizeTitle);
    observer.observe(el.parentElement!);
    return () => observer.disconnect();
  }, [page.title, en, focus, editor]);
  useEffect(() => {
    if (!page.text.trim()) setReflect(false);
  }, [page.text]);
  if (!editor) return null;
  function download() {
    const a = document.createElement("a");
    const safe = document.createElement("h1");
    safe.textContent = page.title;
    const html =
      '<!doctype html><meta charset="utf-8"><style>body{max-width:720px;margin:5% auto;font:18px/1.7 sans-serif}img{max-width:100%}</style><body dir="auto">' +
      safe.outerHTML +
      editor!.getHTML() +
      "</body>";
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.href = url;
    a.download = (page.title || "PsychoAI") + ".html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const count = page.text.trim().split(/\s+/u).filter(Boolean).length;
  function close() {
    setReflect(false);
    reflectButton.current?.focus({ preventScroll: true });
  }
  return (
    <section
      className="paper"
      data-reflect={reflect}
      aria-label={t("مساحة الكتابة", "Writing canvas")}
    >
      <div className="journal-sheet">
        {toolbarHost &&
          createPortal(
            <Toolbar editor={editor} t={t} focus={focus} />,
            toolbarHost,
          )}
        <div className="paper-writing">
          {!focus && <PaperImage value={page.background} />}
          <div className="page-body" dir={dir}>
            <div className="paper-meta">
              <CalendarDays size={16} />
              {new Date(page.created).toLocaleDateString(language, {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}
              <span>·</span>
              <EntryType
                value={page.kind ?? 0}
                apply={(kind) => patch({ kind })}
              />
              {!focus && (
                <PaperBackground
                  value={page.background}
                  apply={(background) => patch({ background })}
                />
              )}
            </div>
            {!focus && <MoodStrip page={page} patch={patch} />}
            <textarea
              ref={title}
              rows={1}
              maxLength={180}
              className="paper-title"
              aria-label={t("عنوان التدوينة", "Entry title")}
              dir={page.title ? "auto" : dir}
              placeholder={t("عنوان يومك…", "Give today a title…")}
              value={page.title}
              onChange={(ev) =>
                patch({ title: ev.target.value.replace(/\n/g, " ") })
              }
              onKeyDown={(ev) => {
                if (ev.key === "Enter") {
                  ev.preventDefault();
                  editor.commands.setTextSelection(1);
                  editor.view.focus();
                }
              }}
            />
            <Prompt page={page} patch={patch} />
            <div
              className="writing-field"
              data-placeholder={t(
                "اكتب ما يدور في بالك… أو اضغط / للاختصارات",
                "Start writing… or type / for shortcuts",
              )}
              onClick={(ev) => {
                if (ev.target === ev.currentTarget)
                  editor.commands.focus("end");
              }}
            >
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>
        <div className="page-bottom">
          <div className="entry-count" dir={dir}>
            <span>
              {count} {t("كلمة", count === 1 ? "word" : "words")}
            </span>
            {count > 0 ? (
              <span className="reading-time">
                · {Math.ceil(count / 200)} {t("د قراءة", "min read")}
              </span>
            ) : (
              <span id="reflection-hint">
                {t(
                  "اكتب بضعة أسطر لتفعيل تحليل Gemini",
                  "Write a few lines to unlock Gemini reflection",
                )}
              </span>
            )}
          </div>
          <div className="entry-actions-bar">
            {!page.prompt && (
              <button
                title={t("سؤال للتأمل", "Show prompt")}
                aria-label={t("سؤال للتأمل", "Show prompt")}
                onClick={() => {
                  patch({
                    prompt: {
                      period: dayPeriod(new Date().getHours()),
                      mood: page.mood ?? 5,
                      variant: 0,
                    },
                  });
                  title.current?.parentElement?.scrollTo({ top: 0 });
                }}
              >
                <MessageCircleQuestion size={18} />
              </button>
            )}
            <button
              className="entry-export"
              aria-label={t("تصدير التدوينة", "Export entry")}
              title={t("تصدير التدوينة", "Export entry")}
              onClick={download}
            >
              <Download size={18} />
            </button>
            <button
              disabled={!count}
              aria-describedby={!count ? "reflection-hint" : undefined}
              ref={reflectButton}
              className="reflect-toggle"
              aria-expanded={reflect}
              onClick={() => setReflect(!reflect)}
            >
              <Sparkles size={18} />
              {t("تحليل Gemini", "Reflect with Gemini")}
            </button>
          </div>
        </div>
      </div>
      <InsightPanel
        patch={patch}
        page={page}
        open={reflect}
        close={close}
        append={(question) => {
          editor
            .chain()
            .insertContentAt(editor.state.doc.content.size, [
              {
                type: "paragraph",
                content: [{ type: "text", text: question }],
              },
              { type: "paragraph" },
            ])
            .focus("end", { scrollIntoView: false })
            .run();
          setReflect(false);
          requestAnimationFrame(() => {
            const body = title.current?.parentElement;
            body?.scrollTo({
              top: body.scrollHeight,
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          });
        }}
      />
    </section>
  );
}
