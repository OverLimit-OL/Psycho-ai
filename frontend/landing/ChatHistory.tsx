import { useEffect, useRef, useState } from "react";
import {
  History,
  MessageCircle,
  Plus,
  Search,
  X,
  PanelLeftClose,
  LockKeyhole,
} from "lucide-react";
import { usePage } from "./model";
import { readThreads, type Thread } from "./chatHistory";
import "./chat-history.css";

type Props = {
  active: string;
  latest?: Thread;
  busy: boolean;
  temporary: boolean;
  switchTo: (thread?: Thread) => boolean;
};
const desktop = matchMedia("(min-width: 1100px)");
export function ChatHistory({
  active,
  latest,
  busy,
  temporary,
  switchTo,
}: Props) {
  const { lang, t } = usePage();
  const [wide, resize] = useState(desktop.matches);
  const [collapsed, collapse] = useState(false);
  const [query, search] = useState("");
  const [rows, load] = useState<Thread[]>();
  const [failed, fail] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const title = t("المحادثات", "Conversations");
  useEffect(() => {
    function layout() {
      drawer.current?.close();
      resize(desktop.matches);
    }
    desktop.addEventListener("change", layout);
    return () => desktop.removeEventListener("change", layout);
  }, []);
  useEffect(() => {
    if (temporary) return;
    let current = true;
    function refresh() {
      readThreads()
        .then((list) => {
          if (current) {
            load(list);
            fail(false);
          }
        })
        .catch(() => {
          if (current) fail(true);
        });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      current = false;
      window.removeEventListener("focus", refresh);
    };
  }, [temporary, latest]);
  const needle = query.trim().toLocaleLowerCase();
  const matching = rows?.filter(
    (chat) =>
      !needle ||
      chat.turns.some((turn) =>
        [turn.user, turn.assistant].some((text) =>
          text.toLocaleLowerCase().includes(needle),
        ),
      ),
  );
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const group = (time: number) => {
    const date = new Date(time).toDateString();
    return date === today.toDateString()
      ? t("اليوم", "Today")
      : date === yesterday.toDateString()
        ? t("أمس", "Yesterday")
        : t("أقدم", "Earlier");
  };
  const format = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
  });
  const choose = (thread?: Thread) => {
    if (switchTo(thread)) drawer.current?.close();
  };
  const content = (
    <div className="thread-list" dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="thread-heading">
        <h2>{title}</h2>
        <button
          aria-label={t("إخفاء المحادثات", "Hide conversations")}
          onClick={() => (wide ? collapse(true) : drawer.current?.close())}
        >
          {wide ? <PanelLeftClose size={18} /> : <X size={19} />}
        </button>
      </div>
      <button className="thread-new" disabled={busy} onClick={() => choose()}>
        <Plus size={18} />
        {t("محادثة جديدة", "New chat")}
      </button>
      {!!rows?.length && (
        <label className="thread-search">
          <Search size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder={t("ابحث في المحادثات", "Search chats")}
            aria-label={t("ابحث في المحادثات", "Search chats")}
          />
        </label>
      )}
      <div className="thread-scroll">
        {failed ? (
          <p role="alert">
            {t("تعذّر فتح سجل المحادثات.", "Couldn’t open chat history.")}
          </p>
        ) : matching?.length === 0 ? (
          <div className="thread-empty">
            {needle && rows?.length ? (
              <Search size={24} />
            ) : (
              <svg
                aria-hidden="true"
                width="124"
                height="78"
                viewBox="0 0 124 78"
              >
                <circle cx="79" cy="26" r="17" fill="#ffda99" />
                <path
                  d="M21 25h15m-8 5h15m54 9h11"
                  stroke="currentColor"
                  opacity=".32"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path fill="#8383ee" d="M29 45 64 14l5 36Z" />
                <path fill="#faf9ff" d="m64 14 31 31-39 3Z" />
                <path fill="#b8b7ff" d="M64 14 56 48l9-6Z" />
                <path fill="#545099" d="m22 39 40 10 39-10-17 21H40Z" />
                <path fill="#7874d3" d="m22 39 40 10 22 11H40Z" />
                <path
                  d="M16 61h92M32 67h24m9 0h16m-33 6h20"
                  stroke="#9294ee"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            )}
            <p>
              {needle && rows?.length
                ? t("لا توجد نتائج.", "No matches found.")
                : t(
                    "ستظهر محادثاتك هنا بعد أول رد.",
                    "Your chats will appear here after the first reply.",
                  )}
            </p>
          </div>
        ) : (
          matching?.map((thread, i) => {
            const label = thread.turns[0].user.trim().replace(/\s+/g, " ");
            const date = group(thread.updated);
            return (
              <div key={thread.id}>
                {(!i || group(matching[i - 1].updated) !== date) && (
                  <h3>{date}</h3>
                )}
                <button
                  className="thread-row"
                  disabled={busy}
                  aria-current={thread.id === active ? "true" : undefined}
                  onClick={() => choose(thread)}
                >
                  <MessageCircle size={16} />
                  <span>
                    <strong dir="auto">{label}</strong>
                    <small dir="auto">
                      {thread.turns[thread.turns.length - 1]?.assistant}
                    </small>
                  </span>
                  <time dateTime={new Date(thread.updated).toISOString()}>
                    {format.format(thread.updated)}
                  </time>
                </button>
              </div>
            );
          })
        )}
      </div>
      <div className="thread-note">
        <LockKeyhole size={15} />
        {t(
          "تُحفظ المحادثات النصية هنا فقط، عدا المؤقتة.",
          "Text chats stay in this browser. Temporary chats are excluded.",
        )}
      </div>
    </div>
  );
  if (temporary) return null;
  if (wide && !collapsed)
    return (
      <aside aria-label={title} className="thread-panel">
        {content}
      </aside>
    );
  return (
    <>
      <button
        className="thread-open"
        title={title}
        aria-label={title}
        onClick={() => (wide ? collapse(false) : drawer.current?.showModal())}
      >
        <History size={19} />
      </button>
      {!wide && (
        <dialog className="thread-drawer" aria-label={title} ref={drawer}>
          {content}
        </dialog>
      )}
    </>
  );
}
