import { scoped } from "./accountScope";
import { connected, personalKey, verifyGuest } from "./localAI";
import { useEffect, useSyncExternalStore } from "react";
export type Exchange = { user: string; assistant: string; mermaid?: string };
export type Hex = `#${string}`;
export type Picture = number | string | null;
export type Options = {
  flameFrame: boolean;
  fallingLeaves: boolean;
  picture: Picture;
  customColors: Hex[];
  color: "periwinkle" | "ocean" | "sage" | "rose" | "apricot" | "device" | Hex;
  name: string;
  provider: "shared" | "backup" | "personal";
  keySaved: boolean;
  continuous: boolean;
  tone: "listener" | "questions" | "practical";
  day: string;
  left: number;
};
export type Change = (update: Partial<Options>) => boolean;
const key = scoped("psychoai.preview.preferences.v1");
const today = () => new Date().toDateString();
const defaults: Options = {
  flameFrame: true,
  fallingLeaves: true,
  picture: null,
  color: "periwinkle",
  customColors: [],
  name: "",
  provider: "shared",
  keySaved: false,
  continuous: true,
  tone: "listener",
  day: today(),
  left: 10,
};
function read(): Options {
  try {
    const saved = {
      ...defaults,
      ...JSON.parse(localStorage.getItem(key) || "{}"),
    };
    if (connected) {
      saved.keySaved = !!personalKey();
      if (!saved.keySaved && saved.provider === "personal")
        saved.provider = "shared";
    }
    return saved;
  } catch {
    return defaults;
  }
}
export function parseColor(text: string): Hex | null {
  const hex = text.trim().replace(/^#/, "").toUpperCase();
  if (!/^(?:[0-9A-F]{3}|[0-9A-F]{6})$/.test(hex)) return null;
  return `#${hex.length === 3 ? hex.replace(/./g, "$&$&") : hex}`;
}

let state = read();
export function applyColor(color: Options["color"] = state.color) {
  const root = document.documentElement;
  const hex = parseColor(color);
  if (!hex) {
    root.dataset.color = color;
    return;
  }
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  // Preserve the hue while keeping controls readable against light and dark surfaces.
  const pale = rgb.map((v) => Math.round(159 + v * 0.375));
  const deep = rgb.map((v) => Math.round(17 + v * 0.31));
  const night = rgb.map((v) => Math.round(20 + v * 0.115));
  root.style.setProperty("--custom-pale", pale.join(", "));
  root.style.setProperty("--custom-deep", `rgb(${deep})`);
  root.style.setProperty("--custom-night", `rgb(${night})`);
  root.style.setProperty("--custom-source", hex);
  root.dataset.color = "custom";
}
applyColor();
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function publish(next: Options) {
  state = next;
  applyColor();
  listeners.forEach((fn) => fn());
}
function change(update: Partial<Options>) {
  const next = { ...state, ...update };
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    if ("picture" in update) return false;
  }
  publish(next);
  return true;
}
let available: string[] | undefined;
export function useAvailability(provider: Options["provider"]) {
  const names = useSyncExternalStore(subscribe, () => available);
  if (!connected || provider === "personal" || !names) return true;
  return names.some((name) => provider !== "backup" || name !== "Gemini");
}
if (connected && document.querySelector("#view-data[data-guest]")) {
  let day = "";
  window.addEventListener("guest-remaining", (e) => {
    const left = (e as CustomEvent<number>).detail;
    if (state.left !== left) publish({ ...state, left });
  });
  const refresh = () =>
    verifyGuest()
      .then((info) => {
        day = info.day;
        available = info.providers;
        publish({ ...state });
      })
      .catch(() => {});
  void refresh();
  window.addEventListener("focus", refresh);
  setInterval(() => {
    if (day !== new Date().toISOString().slice(0, 10)) void refresh();
  }, 60000);
}
function reset() {
  if (connected) return;
  if (state.day !== today()) change({ day: today(), left: 10 });
}
export function usePreferences() {
  const prefs = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    function sync(e: StorageEvent) {
      if (e.key === key) {
        publish(read());
        reset();
      }
    }
    reset();
    const timer = setInterval(reset, 15000);
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [prefs, change] as const;
}
export function engine(p: Options) {
  return p.provider === "personal" && !p.keySaved ? "shared" : p.provider;
}
// Local preview boundary. A connected service must own quota and key validation.
export function spend(provider = engine(state)) {
  if (connected) return true;
  reset();
  if (provider === "personal") return true;
  if (state.left <= 0) return false;
  change({ left: state.left - 1 });
  return true;
}
export function hasGeminiKeyFormat(value: string) {
  return (
    value.length <= 256 &&
    /^(?:AIza[\w-]{20,}|AQ\.[A-Za-z0-9._~-]{20,}={0,2})$/.test(value)
  );
}
