import type { Exchange, Options } from "../preferences";
import type { Translator } from "../model";

export type ConversationRequest = {
  entryId: string;
  text: string;
  mood?: number;
  provider: Options["provider"];
  tone: Options["tone"];
  locale: "ar" | "en";
  history: Exchange[];
  message: string;
};
// Replace this adapter with the conversation endpoint when available.
// Never infer emotions from journal content in the local preview.
export async function reply(request: ConversationRequest, signal: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    const id = setTimeout(resolve, 780);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(id);
        reject(signal.reason);
      },
      { once: true },
    );
  });
  const t: Translator = (ar, en) => (request.locale === "ar" ? ar : en);
  const responses = {
    listener: [
      t(
        "شكرًا لمشاركتي. أي جزء من هذا الشعور تود أن نتوقف عنده قليلًا؟",
        "Thank you for sharing that. Which part would you like to sit with for a moment?",
      ),
      t(
        "خذ وقتك. ما الذي كنت تتمنى أن يسمعه أحد منك وقتها؟",
        "Take your time. What do you wish someone had heard you say then?",
      ),
      t(
        "يمكنك ترك بعض التفاصيل لوقت لاحق. ما الذي تحتاجه الآن؟",
        "It’s okay to leave some details for later. What do you need right now?",
      ),
    ],
    questions: [
      t(
        "لو عدت إلى تلك اللحظة، ما أول تفصيل ستلاحظه؟",
        "If you revisited that moment, what detail would you notice first?",
      ),
      t(
        "هل تغيّر إحساسك وأنت تكتب عنه؟",
        "How has the feeling changed as you’ve written about it?",
      ),
      t(
        "أي سؤال تريد العودة إليه غدًا؟",
        "What question would you like to revisit tomorrow?",
      ),
    ],
    practical: [
      t(
        "لنبدأ بخطوة صغيرة. ما الذي تستطيع فعله في خمس دقائق؟",
        "Let’s start small. What could you do in five minutes?",
      ),
      t(
        "ما الوقت المناسب لهذه الخطوة، وما الذي قد يساعدك؟",
        "When would that step fit into your day, and what might help?",
      ),
      t(
        "كيف ستعرف أنك أحرزت تقدمًا؟",
        "How will you know you’ve made progress?",
      ),
    ],
  }[request.tone];
  return responses[request.history.length % responses.length];
}
