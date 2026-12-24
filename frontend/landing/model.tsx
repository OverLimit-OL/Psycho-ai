import { createContext, useContext } from "react";
export type Scores = {
  anxiety: number;
  stress: number;
  depression: number;
  risk_level: string;
};
export type Entry = Scores & { text: string; date: string; token: string };
export type Reflection = Scores & {
  advice: string;
  mermaid?: string;
  need_doctor: boolean;
  doctor_recommendation: string;
  trigger_words: string[];
  actionable_tasks: string[];
};
export type SharedUsage = {
  canSave: boolean;
  days: string[];
  providers: {
    name: string;
    enabled: boolean;
    configured: boolean;
    locked: boolean;
    managed: boolean;
    paused: boolean;
  }[];
  usage: {
    day: string;
    provider: string;
    completed: number;
    failed: number;
    interrupted: number;
  }[];
};
export type Data = {
  view: string;
  name: string;
  email: string;
  csrf: string;
  messages: [string, string][];
  props: {
    liveAI?: boolean;
    account?: boolean;
    passwordLogin?: boolean;
    recovery?: boolean;
    reset?: boolean;
    client?: string;
    staticPreview?: boolean;
    fallbacks?: string[];
    entries?: Entry[];
    saved?: Reflection & Pick<Entry, "date" | "text">;
    failed?: boolean;
    adminEnabled?: boolean;
    ai?: SharedUsage;
    passwords?: number;
    method?: string;
    page?: number;
    pages?: number;
    people?: { id: number; name: string; email: string; method: string }[];
    total?: number;
    count?: number;
    query?: string;
  };
};
export type Translator = (ar: string, en: string) => string;
export const Context = createContext<{
  data: Data;
  startTour: () => void;
  showFlame?: boolean;
  streak?: number;
  t: Translator;
  lang: "ar" | "en";
} | null>(null);
export function usePage() {
  return useContext(Context)!;
}
export function Token() {
  return <input type="hidden" name="csrf_token" value={usePage().data.csrf} />;
}
// Flask escapes the diary before saving. Decode just that layer, then render as text.
export function original(text: string) {
  const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&#34;": '"',
    "&#39;": "'",
  };
  return text.replace(/&(?:amp|lt|gt|#34|#39);/g, (k) => entities[k]);
}
export function dateLabel(lang: string, day?: string) {
  const value = day ? new Date(day + "T12:00:00") : new Date();
  return Number.isNaN(value.getTime())
    ? day
    : new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(value);
}
