import { scoped } from "./accountScope";
import { clear, createStore, del, set, values } from "idb-keyval";
import type { Exchange } from "./preferences";
import { loadPages } from "./studio/pages";

export type ChatTurn = Exchange & { backup?: boolean };
export type Thread = { id: string; updated: number; turns: ChatTurn[] };
const name = scoped("psychoai-chats-v1");
const store = createStore(name, "threads");

async function exists() {
  return (
    !indexedDB.databases ||
    (await indexedDB.databases()).some((db) => db.name === name)
  );
}
export async function clearThreads() {
  if (await exists()) await clear(store);
}
export async function readThreads() {
  const [pages, records] = await Promise.all([
    loadPages(),
    (await exists()) ? values<Thread>(store) : [],
  ]);
  const byId = new Map(records.map((thread) => [thread.id, thread]));
  for (const page of pages) {
    if (page.trash || !page.conversation?.length) continue;
    const id = page.chatId ?? page.id;
    const saved = byId.get(id);
    // An empty record removes the chat from this list without deleting a journal copy.
    if (
      saved &&
      (!saved.turns.length || saved.turns.length >= page.conversation.length)
    )
      continue;
    byId.set(id, { id, turns: page.conversation, updated: page.updated });
  }
  return [...byId.values()]
    .filter((chat) => chat.turns.length)
    .sort((a, b) => b.updated - a.updated);
}
export async function saveThread(id: string, turns: ChatTurn[]) {
  // Whitelist fields so voice URLs, credentials and developer events never enter history.
  const text = turns
    .filter((turn) => turn.user.trim())
    .map(({ user, assistant, mermaid, backup }) => ({
      user,
      assistant,
      mermaid,
      backup,
    }));
  if (!text.length) return;
  const thread: Thread = { id, turns: text, updated: Date.now() };
  await set(id, thread, store);
  return thread;
}
export async function removeThread(id: string) {
  const pages = await loadPages();
  if (pages.some((p) => (p.chatId ?? p.id) === id && p.conversation?.length)) {
    await set(id, { id, updated: Date.now(), turns: [] }, store);
  } else await del(id, store);
}
