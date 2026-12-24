import { createStore, set, values } from "idb-keyval";
import type { Entry, Reflection } from "./model";

type LocalRecord = Entry & Reflection & { owner: string };
const store = createStore("psychoai-local-reflections-v1", "records");
export async function saveLocal(
  owner: string,
  text: string,
  result: Reflection,
) {
  const token = "local-" + crypto.randomUUID();
  const now = new Date();
  const date = new Date(+now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const record: LocalRecord = {
    ...result,
    owner,
    date,
    token,
    text: text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;"),
  };
  await set(token, record, store);
}
export async function localEntries(owner: string) {
  return (await values<LocalRecord>(store))
    .filter((e) => e.owner === owner)
    .sort((a, b) => b.date.localeCompare(a.date));
}
export function entryLink(token: string) {
  return token.startsWith("local-")
    ? "/history#" + token
    : "/p/chat?chpaV1=" + encodeURIComponent(token);
}
