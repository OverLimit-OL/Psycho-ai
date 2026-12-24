import { createStore, clear, values, set } from "idb-keyval";
import type { JSONContent } from "@tiptap/react";
import type { Translator } from "../model";
import { dayPeriod, readPrompt } from "../moodPrompts";

export type PaperTheme = {
  source: "sunset" | "moonrise" | "journal" | "pen" | "cat" | Blob;
  strength: number;
};
export type Page = {
  conversation?: import("../preferences").Exchange[];
  background?: PaperTheme;
  id: string;
  title: string;
  content: JSONContent;
  text: string;
  folder: number; // Preserve previous local folder metadata.
  kind?: number;
  mood?: number;
  writtenAt?: number;
  priorWritingDays?: number[];
  created: number;
  updated: number;
  pinned: boolean;
  trash: boolean;
  prompt?: ReturnType<typeof readPrompt>;
};
function hasNonTextContent(node: JSONContent): boolean {
  return (
    node.type === "image" ||
    node.type === "horizontalRule" ||
    !!node.content?.some(hasNonTextContent)
  );
}
export function hasEntry(p: Page) {
  return (
    p.mood !== undefined ||
    !!p.title.trim() ||
    !!p.text.trim() ||
    hasNonTextContent(p.content) ||
    p.pinned
  );
}
const store = createStore("psychoai-studio-v1", "pages");
function writingChanged(time: number) {
  window.dispatchEvent(new CustomEvent("journal-writing", { detail: time }));
}
export async function clearPages() {
  await clear(store);
  writingChanged(0);
}
export const loadPages = () => values<Page>(store);
export async function savePage(page: Page) {
  await set(page.id, page, store);
  if (page.writtenAt) writingChanged(page.writtenAt);
}
export function categories(t: Translator) {
  return [
    t("تأمل", "Reflection"),
    t("امتنان", "Gratitude"),
    t("فضفضة", "Venting"),
  ];
}
export function entryTitle(page: Page, lang: string) {
  const date = new Date(page.created);
  return (
    page.title.trim() ||
    (lang === "ar" ? "لحظة من يومي · " : "A moment at ") +
      date.toLocaleTimeString(lang, { hour: "numeric", minute: "2-digit" })
  );
}
export function moods(t: Translator) {
  return [
    t("حزين", "Sad"),
    t("متوتر", "Stressed"),
    t("مرهق", "Tired"),
    t("هادئ", "Calm"),
    t("سعيد", "Happy"),
  ];
}
export function templates(t: Translator) {
  return [
    { name: t("تدوينة فارغة", "Blank entry"), blocks: [] },
    {
      name: t("يومياتي", "Daily journal"),
      blocks: [
        t("ما حدث اليوم", "What happened today"),
        t("كيف شعرت", "How I felt"),
        t("ما أريد أن أتذكّره", "What I want to remember"),
      ],
    },
    {
      name: t("امتنان", "Gratitude"),
      blocks: [
        t("لحظة صغيرة", "One small moment"),
        t("شخص أقدّره", "Someone I appreciate"),
        t("شيء أحبّه في نفسي", "Something I appreciate about myself"),
      ],
    },
    {
      name: t("رسالة إلى نفسي", "Letter to myself"),
      blocks: [
        t("إلى نفسي في المستقبل،", "Dear future me,"),
        t("أريدك أن تتذكّر…", "I want you to remember…"),
      ],
    },
    { name: t("قائمة مهام", "Checklist"), blocks: [] },
  ];
}
export function newPage(t: Translator, kind = 0, template = 0): Page {
  const { name, blocks } = templates(t)[template];
  const content: JSONContent[] = blocks.flatMap((text) => [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] },
    { type: "paragraph" },
  ]);
  if (template === 4)
    content.push({
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { checked: false },
          content: [{ type: "paragraph" }],
        },
      ],
    });
  if (!content.length) content.push({ type: "paragraph" });
  return {
    id: crypto.randomUUID(),
    title: template ? name : "",
    content: { type: "doc", content },
    text: blocks.join("\n"),
    writtenAt: 0,
    created: Date.now(),
    updated: Date.now(),
    folder: 0,
    kind: template === 2 ? 1 : kind,
    prompt: { period: dayPeriod(new Date().getHours()), mood: 5, variant: 0 },
    pinned: false,
    trash: false,
  };
}
