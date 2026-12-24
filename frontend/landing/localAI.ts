import { scoped } from "./accountScope";
import { readReflection, type Preview } from "./reflectStream";
import type { Options, Exchange } from "./preferences";

export const connected = document.documentElement.dataset.service === "flask";
const keySlot = scoped("psychoai.personal.gemini");
export function personalKey() {
  try {
    return sessionStorage.getItem(keySlot) || "";
  } catch {
    return "";
  }
}
export function savePersonalKey(key: string) {
  if (key) sessionStorage.setItem(keySlot, key);
  else sessionStorage.removeItem(keySlot);
}

type Verification = {
  hashed: string;
  remaining: number;
  providers: string[];
  day: string;
};
function sync(remaining: number) {
  window.dispatchEvent(
    new CustomEvent("guest-remaining", { detail: remaining }),
  );
}
export async function verifyGuest(signal?: AbortSignal) {
  const res = await fetch("/guest_verification", {
    cache: "no-store",
    credentials: "omit",
    signal,
  });
  if (!res.ok) throw Error("verification");
  const info: Verification = await res.json();
  sync(info.remaining);
  return info;
}
type RequestData = {
  text: string;
  message?: string;
  history?: Exchange[];
  mood?: number;
  tone?: Options["tone"];
  locale: "ar" | "en";
  provider: Options["provider"];
  symptoms?: FormDataEntryValue[];
  sleep_hours?: number;
  energy_level?: number;
  appetite?: FormDataEntryValue | null;
};
export async function reflect(
  input: RequestData,
  signal: AbortSignal,
  update: (draft: Preview) => void,
  inspect?: (line: string) => void,
) {
  const personal = input.provider === "personal";
  const key = personal ? personalKey() : "";
  if (personal && !key) throw Error("key");
  const info = await verifyGuest(signal);
  if (!personal && !info.remaining) throw Error("quota");
  const names = personal
    ? ["Gemini"]
    : info.providers.filter(
        (name) => input.provider !== "backup" || name !== "Gemini",
      );
  if (!names.length) throw Error("unavailable");
  const list = names.join(" → ");
  const arabic = input.locale === "ar";
  const notice = personal
    ? arabic
      ? "يمرّ مفتاحك ونصّك عبر PsychoAI إلى Gemini دون حفظهما على الخادم."
      : "Your key and text pass through PsychoAI to Gemini without being saved on our server."
    : arabic
      ? "نعالج النص والسياق مؤقتًا ونجرّب الخدمات بالترتيب عند تعذّر الرد."
      : "Your text and context are processed temporarily. If a service fails, the next one receives the same data.";
  const warning = arabic
    ? "استخدم نصوصًا تجريبية غير حسّاسة فقط مع الخدمات المجانية. هل تود المتابعة؟"
    : "Use only non-sensitive sample text on free services. Continue?";
  const consent = input.provider + ":" + list;
  if (sessionStorage.getItem(scoped("psychoai.consent")) !== consent) {
    if (!window.confirm([list, notice, warning].join("\n\n")))
      throw Error("declined");
    sessionStorage.setItem(scoped("psychoai.consent"), consent);
  }
  const { history, ...fields } = input;
  const response = await fetch("/analyze", {
    method: "POST",
    signal,
    credentials: "omit",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/x-ndjson",
      "X-Guest-Token": info.hashed,
    },
    body: JSON.stringify({
      ...fields,
      api_key: key || undefined,
      history: history?.slice(-6).map(({ user, assistant }) => ({
        user: user.slice(0, 2000),
        assistant: assistant.slice(0, 2000),
      })),
    }),
  });
  if (response.status === 429) {
    sync(0);
    throw Error("quota");
  }
  if (!response.ok) throw Error("unavailable");
  if (!input.message) return readReflection(response, update, sync, inspect);
  // Keep reading the network independently of painting. Coalesce bursts,
  // but clear the previous attempt immediately when a provider changes.
  let target: Preview | undefined;
  let visible = 0;
  let timer: number | undefined;
  function paint() {
    timer = undefined;
    if (!target || signal.aborted) return;
    const chars = Array.from(target.advice);
    visible = Math.min(
      chars.length,
      visible + Math.max(3, Math.ceil((chars.length - visible) / 4)),
    );
    update({ ...target, advice: chars.slice(0, visible).join("") });
    if (visible < chars.length) timer = window.setTimeout(paint, 24);
  }
  function receive(next: Preview) {
    if (!next.advice || !next.advice.startsWith(target?.advice ?? "")) {
      clearTimeout(timer);
      timer = undefined;
      visible = 0;
    }
    target = next;
    if (timer === undefined) paint();
  }
  try {
    const result = await readReflection(response, receive, sync, inspect);
    if (target && result.advice !== target.advice)
      receive({ ...target, advice: result.advice });
    while (timer !== undefined && !signal.aborted) {
      await new Promise((resolve) => setTimeout(resolve, 24));
    }
    return result;
  } finally {
    clearTimeout(timer);
  }
}
