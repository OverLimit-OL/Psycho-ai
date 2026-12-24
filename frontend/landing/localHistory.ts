import { workspace } from "./accountScope";
import { createStore, delMany, set, values } from "idb-keyval";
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
    owner: workspace ?? owner,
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
    .filter((e) =>
      workspace
        ? e.owner === workspace ||
          (!!document.documentElement.dataset.legacyOwner &&
            e.owner === document.documentElement.dataset.legacyOwner)
        : e.owner === owner,
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}
export async function clearLocalReflections() {
  if (!workspace) return;
  const entries = await localEntries("");
  await delMany(
    entries.map((entry) => entry.token),
    store,
  );
}
export function entryLink(token: string) {
  return token.startsWith("local-")
    ? "/account/history#" + token
    : "/p/chat?chpaV1=" + encodeURIComponent(token);
}
